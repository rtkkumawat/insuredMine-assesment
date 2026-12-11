const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    scheduledFor: Date,
    scheduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'ScheduledMessage', unique: true, sparse: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);
