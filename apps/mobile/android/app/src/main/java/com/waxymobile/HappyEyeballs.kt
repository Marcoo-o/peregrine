package com.waxymobile

import java.io.IOException
import java.net.Inet6Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/**
 * Opens a TCP connection to a host that has more than one address, the way a browser does (RFC 8305): the addresses of both
 * families are tried one after the other, a new one every [ATTEMPT_DELAY_MS] while the earlier ones have not answered, and the first
 * that does is the connection. A host with an IPv6 address the network cannot reach is then a quarter of a second slower and not
 * twenty seconds, which is how long a single attempt waits, and not a host that cannot be reached at all.
 *
 * The addresses are tried in the order the system gave them, with the two families taking turns, so that what the system knows of
 * the network (it puts the family that works first) is not overruled. The connections that were opened and not needed are closed.
 */
object HappyEyeballs {
  /** How long an attempt is given before the next address is tried beside it. */
  const val ATTEMPT_DELAY_MS = 250L

  /** The addresses in the order they are tried: the family of the first one first, then the two families by turns, each in its own order. */
  fun interleave(addresses: List<InetAddress>): List<InetAddress> {
    if (addresses.isEmpty()) return addresses
    val first = addresses.first() is Inet6Address
    val same = addresses.filter { (it is Inet6Address) == first }
    val other = addresses.filter { (it is Inet6Address) != first }
    val result = ArrayList<InetAddress>(addresses.size)
    for (index in 0 until maxOf(same.size, other.size)) {
      same.getOrNull(index)?.let(result::add)
      other.getOrNull(index)?.let(result::add)
    }
    return result
  }

  private class Attempt(val socket: Socket?, val error: IOException?)

  /** One connection to one address, with Nagle's algorithm off as the transport wants it; it is closed again when it does not come to be. */
  private fun openSocket(address: InetAddress, port: Int, timeoutMs: Int): Socket {
    val socket = Socket()
    try {
      socket.tcpNoDelay = true
      socket.connect(InetSocketAddress(address, port), timeoutMs)
      return socket
    } catch (error: Throwable) {
      try {
        socket.close()
      } catch (ignored: IOException) {
        // A socket that cannot be closed is as closed as it gets.
      }
      throw error
    }
  }

  /**
   * A connection to `host`, within `timeoutMs` altogether. Fails with the error of the last address when every one failed, and with a
   * timeout when time ran out first. `resolve` and `open` are the system's, and are given only so that a test can say what the network is like.
   */
  fun connect(
    host: String,
    port: Int,
    timeoutMs: Int,
    attemptDelayMs: Long = ATTEMPT_DELAY_MS,
    resolve: (String) -> Array<InetAddress> = { InetAddress.getAllByName(it) },
    open: (InetAddress, Int, Int) -> Socket = ::openSocket
  ): Socket {
    val addresses = interleave(resolve(host).toList())
    val results = LinkedBlockingQueue<Attempt>()
    val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs.toLong())
    var next = 0
    var running = 0

    fun launch() {
      val address = addresses[next++]
      running++
      // Zero would mean no limit at all, which is not what a deadline that has all but come is.
      val left = maxOf(1L, TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime())).toInt()
      val worker = Thread {
        results.put(
          try {
            Attempt(open(address, port, left), null)
          } catch (error: IOException) {
            Attempt(null, error)
          } catch (error: RuntimeException) {
            Attempt(null, IOException(error))
          }
        )
      }
      worker.isDaemon = true
      worker.name = "waxy-connect"
      worker.start()
    }

    var winner: Socket? = null
    var failure: IOException? = null
    var timedOut = false
    launch()
    while (winner == null) {
      val left = deadline - System.nanoTime()
      if (left <= 0) {
        timedOut = true
        break
      }
      val wait = if (next < addresses.size) minOf(left, TimeUnit.MILLISECONDS.toNanos(attemptDelayMs)) else left
      val attempt = results.poll(wait, TimeUnit.NANOSECONDS)
      if (attempt == null) {
        // The earlier ones have had their time: the next address is tried beside them, and when there is none the wait is for them.
        if (next < addresses.size) launch()
        continue
      }
      running--
      if (attempt.socket != null) {
        winner = attempt.socket
        break
      }
      failure = attempt.error
      if (next < addresses.size) launch() else if (running == 0) break
    }

    // What is still being opened is not needed any more, and is closed when it comes to be.
    if (running > 0) {
      val stillRunning = running
      val cleaner = Thread {
        repeat(stillRunning) {
          try {
            results.take().socket?.close()
          } catch (ignored: IOException) {
            // Closing what nobody wants cannot be made to matter.
          } catch (ignored: InterruptedException) {
            return@Thread
          }
        }
      }
      cleaner.isDaemon = true
      cleaner.name = "waxy-connect-cleanup"
      cleaner.start()
    }

    return winner ?: throw (if (timedOut || failure == null) SocketTimeoutException("Connecting to $host timed out") else failure)
  }
}
