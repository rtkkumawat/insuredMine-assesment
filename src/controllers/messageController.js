const { ScheduledMessage, Message } = require('../models');
const { getRunAt } = require('../helpers/dateHelper');

const scheduleMessage = async (req, res) => {
  const { message, day, time } = req.body;

  if (!message || !day || !time) {
    return res.status(400).json({ message: 'message, day and time are required' });
  }

  let runAt;
  try {
    runAt = getRunAt(day, time);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  try {
    const job = await ScheduledMessage.create({ message, runAt });
    res.status(201).json({ message: 'Message scheduled', id: job._id, runAt: job.runAt.toString() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getScheduledMessage = async (req, res) => {
  try {
    const job = await ScheduledMessage.findById(req.params.id).populate('messageId');
    if (!job) return res.status(404).json({ message: 'Not found' });
    res.json(job);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const getMessages = async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).limit(100);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { scheduleMessage, getScheduledMessage, getMessages };
