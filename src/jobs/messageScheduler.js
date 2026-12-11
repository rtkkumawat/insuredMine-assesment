const { ScheduledMessage, Message } = require('../models');

const INTERVAL = Number(process.env.SCHEDULER_INTERVAL_MS) || 1000;
let timer;
let busy = false;

const checkDueMessages = async () => {
  if (busy) return;
  busy = true;

  try {
    let job = await claimNext();
    while (job) {
      try {
        // upsert so a message is never inserted twice for the same job
        const msg = await Message.findOneAndUpdate(
          { scheduleId: job._id },
          { $setOnInsert: { message: job.message, scheduledFor: job.runAt, scheduleId: job._id } },
          { upsert: true, returnDocument: 'after' }
        );
        await ScheduledMessage.updateOne({ _id: job._id }, { status: 'done', messageId: msg._id });
      } catch (err) {
        await ScheduledMessage.updateOne({ _id: job._id }, { status: 'failed', error: err.message });
      }
      job = await claimNext();
    }
  } catch (err) {
    console.error('Scheduler error:', err.message);
  }

  busy = false;
};

const claimNext = () =>
  ScheduledMessage.findOneAndUpdate(
    { status: 'pending', runAt: { $lte: new Date() } },
    { status: 'processing' },
    { sort: { runAt: 1 }, returnDocument: 'after' }
  );

const startScheduler = async () => {
  // jobs stuck in processing because of a restart go back to pending
  await ScheduledMessage.updateMany({ status: 'processing' }, { status: 'pending' });
  await checkDueMessages();
  timer = setInterval(checkDueMessages, INTERVAL);
};

const stopScheduler = () => clearInterval(timer);

module.exports = { startScheduler, stopScheduler, checkDueMessages };
