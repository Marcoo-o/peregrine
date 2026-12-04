/**
 * Messages that are waiting out the time in which sending can still be taken back.
 *
 * They were held in memory only. A message that the window had said would go out in five seconds was gone if the application was ended in between (a crash, a power cut, a
 * process that was killed), without a word. Now a row is written before the countdown starts and removed when the message has either gone out or been put in the queue
 * of what is sent later; whatever is found here at the next start was not, and is put in that queue then.
 */
export const migration022SendGrace = `
CREATE TABLE IF NOT EXISTS send_grace (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`
