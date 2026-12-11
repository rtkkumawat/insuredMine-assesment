const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { readFile } = require('../helpers/fileParser');
const { Agent, User, Account, Lob, Carrier, Policy } = require('../models');

const unique = (list) => [...new Set(list.filter(Boolean))];

// upsert docs on the given key fields and return a map of key -> _id
const upsertMany = async (Model, docs, keys) => {
  const ids = new Map();
  if (!docs.length) return ids;

  await Model.bulkWrite(
    docs.map((doc) => {
      const filter = {};
      keys.forEach((k) => (filter[k] = doc[k]));
      return { updateOne: { filter, update: { $set: doc }, upsert: true } };
    }),
    { ordered: false }
  );

  const query = keys.length === 1
    ? { [keys[0]]: { $in: docs.map((d) => d[keys[0]]) } }
    : { $or: docs.map((d) => Object.fromEntries(keys.map((k) => [k, d[k]]))) };

  const saved = await Model.find(query).lean();
  saved.forEach((doc) => ids.set(keys.map((k) => String(doc[k])).join('|'), doc._id));
  return ids;
};

const importData = async (rows) => {
  const skipped = [];
  const validRows = rows.filter((row, i) => {
    const missing = ['email', 'firstName', 'policyNumber', 'categoryName', 'companyName'].filter((f) => !row[f]);
    if (missing.length) skipped.push({ row: i + 2, missing });
    return missing.length === 0;
  });

  const agents = unique(validRows.map((r) => r.agentName)).map((agentName) => ({ agentName }));
  const lobs = unique(validRows.map((r) => r.categoryName)).map((categoryName) => ({ categoryName }));
  const carriers = unique(validRows.map((r) => r.companyName)).map((companyName) => ({ companyName }));

  const [, lobIds, carrierIds] = await Promise.all([
    upsertMany(Agent, agents, ['agentName']),
    upsertMany(Lob, lobs, ['categoryName']),
    upsertMany(Carrier, carriers, ['companyName']),
  ]);

  const userKey = (r) => `${r.email}|${r.firstName}`;
  const users = new Map();
  validRows.forEach((r) => {
    users.set(userKey(r), {
      firstName: r.firstName,
      dob: r.dob,
      address: r.address,
      phoneNumber: r.phoneNumber,
      state: r.state,
      zipCode: r.zipCode,
      email: r.email,
      gender: r.gender,
      userType: r.userType,
    });
  });
  const userIds = await upsertMany(User, [...users.values()], ['email', 'firstName']);

  const accounts = new Map();
  validRows.forEach((r) => {
    if (!r.accountName) return;
    const userId = userIds.get(userKey(r));
    accounts.set(`${r.accountName}|${userId}`, { accountName: r.accountName, userId });
  });
  await upsertMany(Account, [...accounts.values()], ['accountName', 'userId']);

  const policies = new Map();
  validRows.forEach((r) => {
    policies.set(r.policyNumber, {
      policyNumber: r.policyNumber,
      policyStartDate: r.policyStartDate,
      policyEndDate: r.policyEndDate,
      policyCategoryId: lobIds.get(r.categoryName),
      companyCollectionId: carrierIds.get(r.companyName),
      userId: userIds.get(userKey(r)),
    });
  });
  await upsertMany(Policy, [...policies.values()], ['policyNumber']);

  return {
    totalRows: rows.length,
    inserted: validRows.length,
    skipped,
    counts: {
      agents: agents.length,
      users: users.size,
      accounts: accounts.size,
      lobs: lobs.length,
      carriers: carriers.length,
      policies: policies.size,
    },
  };
};

const run = async () => {
  const { filePath, mongoUri } = workerData;
  try {
    await connectDB(mongoUri);
    const rows = await readFile(filePath);
    const result = await importData(rows);
    parentPort.postMessage({ success: true, result });
  } catch (err) {
    parentPort.postMessage({ success: false, error: err.message });
  } finally {
    fs.unlink(filePath, () => {});
    await mongoose.disconnect();
  }
};

if (parentPort) run();

module.exports = { importData };
