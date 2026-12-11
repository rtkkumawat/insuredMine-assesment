const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const policySchema = new mongoose.Schema(
  {
    policyNumber: { type: String, required: true, unique: true, trim: true },
    policyStartDate: Date,
    policyEndDate: Date,
    policyCategoryId: { type: ObjectId, ref: 'Lob', required: true },
    companyCollectionId: { type: ObjectId, ref: 'Carrier', required: true },
    userId: { type: ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Policy', policySchema);
