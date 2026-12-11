const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/insurance_db';

const connectDB = async (uri = MONGO_URI) => {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(uri);
};

module.exports = { connectDB, MONGO_URI };
