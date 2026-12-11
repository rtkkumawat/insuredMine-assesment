const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, index: true },
    dob: Date,
    address: String,
    phoneNumber: String,
    state: String,
    zipCode: String,
    email: { type: String, required: true, lowercase: true, trim: true },
    gender: String,
    userType: String,
  },
  { timestamps: true }
);

// some people in the sheet share an email, so a user is identified by email + first name
userSchema.index({ email: 1, firstName: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);
