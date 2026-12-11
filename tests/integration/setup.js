// Uses TEST_MONGO_URI if set (e.g. the docker mongo), otherwise starts an in-memory mongo.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer;

const startDB = async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    memoryServer = await MongoMemoryServer.create({
      binary: { version: '7.0.14' },
    });
    uri = memoryServer.getUri('policy_test');
  }
  // the upload worker reads MONGO_URI, so set it before the app is loaded
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
};

const clearDB = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

const stopDB = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
};

module.exports = { startDB, clearDB, stopDB };
