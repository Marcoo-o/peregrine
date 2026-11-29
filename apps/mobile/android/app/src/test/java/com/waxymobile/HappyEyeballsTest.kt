package com.waxymobile

import java.io.IOException
import java.net.ConnectException
import java.net.InetAddress
import java.net.Socket
import java.net.SocketTimeoutException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class HappyEyeballsTest {
  private val v6a = InetAddress.getByAddress("host", ByteArray(16) { if (it == 15) 1 else 0 })
  private val v6b = InetAddress.getByAddress("host", ByteArray(16) { if (it == 15) 2 else 0 })
  private val v4a = InetAddress.getByAddress("host", byteArrayOf(10, 0, 0, 1))
  private val v4b = InetAddress.getByAddress("host", byteArrayOf(10, 0, 0, 2))

  private fun connect(
    addresses: List<InetAddress>,
    timeoutMs: Int = 3_000,
    delayMs: Long = 40,
    open: (InetAddress, Int, Int) -> Socket
  ) = HappyEyeballs.connect("host", 993, timeoutMs, delayMs, { addresses.toTypedArray() }, open)

  @Test
  fun triesTheFamilyOfTheFirstAddressFirstAndThenTheTwoByTurns() {
    assertEquals(listOf(v6a, v4a, v6b, v4b), HappyEyeballs.interleave(listOf(v6a, v6b, v4a, v4b)))
    assertEquals(listOf(v4a, v6a, v4b, v6b), HappyEyeballs.interleave(listOf(v4a, v4b, v6a, v6b)))
    assertEquals(listOf(v4a, v4b), HappyEyeballs.interleave(listOf(v4a, v4b)))
    assertEquals(emptyList<InetAddress>(), HappyEyeballs.interleave(emptyList()))
  }

  @Test
  fun usesTheFirstAddressWhenItAnswers() {
    val socket = Socket()
    val asked = mutableListOf<InetAddress>()
    val result = connect(listOf(v6a, v4a)) { address, _, _ ->
      synchronized(asked) { asked.add(address) }
      socket
    }
    assertSame(socket, result)
    assertEquals(listOf(v6a), asked)
  }

  @Test
  fun goesOnToTheNextAddressAtOnceWhenOneIsRefused() {
    val socket = Socket()
    val started = System.nanoTime()
    val result = connect(listOf(v6a, v4a), delayMs = 5_000) { address, _, _ ->
      if (address == v6a) throw ConnectException("Network is unreachable")
      socket
    }
    assertSame(socket, result)
    // It did not wait for the pause between two attempts: the first had failed, which is an answer.
    assertTrue(System.nanoTime() - started < 2_000_000_000L)
  }

  @Test
  fun triesTheNextAddressBesideOneThatDoesNotAnswerAndTakesTheFirstThatDoes() {
    val socket = Socket()
    val slow = Socket()
    val result = connect(listOf(v6a, v4a)) { address, _, _ ->
      if (address == v6a) {
        Thread.sleep(1_500)
        slow
      } else {
        socket
      }
    }
    assertSame(socket, result)
  }

  @Test
  fun closesTheConnectionThatCameToBeAfterAnotherWonTheRace() {
    val winner = Socket()
    val late = Socket()
    connect(listOf(v6a, v4a)) { address, _, _ ->
      if (address == v6a) {
        Thread.sleep(300)
        late
      } else {
        winner
      }
    }
    val until = System.nanoTime() + 3_000_000_000L
    while (!late.isClosed && System.nanoTime() < until) Thread.sleep(20)
    assertTrue(late.isClosed)
    assertFalse(winner.isClosed)
  }

  @Test
  fun failsWithTheErrorOfTheLastAddressWhenEveryOneFailed() {
    try {
      connect(listOf(v6a, v4a)) { address, _, _ -> throw ConnectException("refused " + address.hostAddress) }
      fail("should not connect")
    } catch (error: IOException) {
      assertTrue(error.message!!.startsWith("refused"))
    }
  }

  @Test
  fun failsWithATimeoutWhenNothingAnswersInTime() {
    val started = System.nanoTime()
    try {
      connect(listOf(v6a, v4a), timeoutMs = 400) { _, _, _ ->
        Thread.sleep(5_000)
        Socket()
      }
      fail("should not connect")
    } catch (error: SocketTimeoutException) {
      assertTrue(System.nanoTime() - started < 3_000_000_000L)
    }
  }

  @Test
  fun givesEachAttemptWhatIsLeftOfTheTimeAndNeverZero() {
    val limits = mutableListOf<Int>()
    connect(listOf(v6a, v4a), timeoutMs = 2_000) { address, _, limit ->
      synchronized(limits) { limits.add(limit) }
      if (address == v6a) throw ConnectException("no")
      Socket()
    }
    assertTrue(limits.all { it in 1..2_000 })
  }
}
