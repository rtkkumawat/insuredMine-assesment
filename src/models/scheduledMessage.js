const mongoose = require('mongoose');

const scheduledMessageSchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    runAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'processing', 'done', 'failed'],
      default: 'pending',
      index: true,
    },
    messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    error: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('ScheduledMessage', scheduledMessageSchema);
