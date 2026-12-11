const path = require('path');
const mongoose = require('mongoose');
const models = require('../../src/models');
const { importData } = require('../../src/workers/importWorker');
const { readFile } = require('../../src/helpers/fileParser');

// simple in-memory replacement for bulkWrite/find so the import logic can be tested without mongo
let db;

beforeEach(() => {
  db = {};
  Object.entries(models).forEach(([name, Model]) => {
    db[name] = [];

    jest.spyOn(Model, 'bulkWrite').mockImplementation(async (ops) => {
      ops.forEach(({ updateOne: { filter, update } }) => {
        let doc = db[name].find((d) => Object.keys(filter).every((k) => String(d[k]) === String(filter[k])));
        if (!doc) {
          doc = { _id: new mongoose.Types.ObjectId() };
          db[name].push(doc);
        }
        Object.assign(doc, update.$set);
      });
    });

    jest.spyOn(Model, 'find').mockImplementation(() => ({ lean: async () => db[name] }));
  });
});

afterEach(() => jest.restoreAllMocks());

const loadRows = () => readFile(path.join(__dirname, '../fixtures/policies.csv'));

describe('importData', () => {
  it('splits rows into the six collections', async () => {
    const result = await importData(await loadRows());

    expect(result.totalRows).toBe(6);
    expect(result.inserted).toBe(5);
    expect(result.counts).toEqual({ agents: 2, users: 3, accounts: 3, lobs: 3, carriers: 3, policies: 5 });
    expect(db.Agent).toHaveLength(2);
    expect(db.User).toHaveLength(3);
    expect(db.Account).toHaveLength(3);
    expect(db.Lob).toHaveLength(3);
    expect(db.Carrier).toHaveLength(3);
    expect(db.Policy).toHaveLength(5);
  });

  it('skips rows with missing required fields', async () => {
    const result = await importData(await loadRows());
    expect(result.skipped).toEqual([{ row: 6, missing: ['policyNumber'] }]);
  });

  it('links each policy to its user, category and carrier', async () => {
    await importData(await loadRows());

    const policy = db.Policy.find((p) => p.policyNumber === 'YEEX9MOIBU7X');
    const user = db.User.find((u) => u.firstName === 'Lura Lucca');
    const lob = db.Lob.find((l) => l.categoryName === 'Commercial Auto');
    const carrier = db.Carrier.find((c) => c.companyName === 'Integon Gen Ins Corp');

    expect(policy.userId).toEqual(user._id);
    expect(policy.policyCategoryId).toEqual(lob._id);
    expect(policy.companyCollectionId).toEqual(carrier._id);
  });

  it('links accounts to users', async () => {
    await importData(await loadRows());

    const user = db.User.find((u) => u.email === 'tom.harris@example.com');
    const account = db.Account.find((a) => a.accountName === 'Tom Harris');
    expect(account.userId).toEqual(user._id);
  });

  it('does not create duplicates when the same data is imported twice', async () => {
    const rows = await loadRows();
    await importData(rows);
    await importData(rows);

    expect(db.User).toHaveLength(3);
    expect(db.Policy).toHaveLength(5);
    expect(db.Lob).toHaveLength(3);
  });

  it('keeps people who share an email as separate users', async () => {
    await importData(await loadRows());

    const shared = db.User.filter((u) => u.email === 'madler@yahoo.ca');
    expect(shared.map((u) => u.firstName).sort()).toEqual(['Lura Lucca', 'Owen Dodson']);

    const owen = shared.find((u) => u.firstName === 'Owen Dodson');
    const policy = db.Policy.find((p) => p.policyNumber === 'SHARED00EML1');
    expect(policy.userId).toEqual(owen._id);
  });

  it('imports the full data sheet', async () => {
    const rows = await readFile(path.join(__dirname, '../../data/data-sheet.csv'));
    const result = await importData(rows);

    expect(result.totalRows).toBe(1198);
    expect(result.skipped).toHaveLength(0);
    expect(result.counts).toEqual({ agents: 3, users: 1198, accounts: 1198, lobs: 19, carriers: 46, policies: 1198 });
    expect(db.Policy.every((p) => p.userId && p.policyCategoryId && p.companyCollectionId)).toBe(true);
  });

  it('handles an empty file', async () => {
    const result = await importData([]);
    expect(result.inserted).toBe(0);
    expect(db.Policy).toHaveLength(0);
  });
});
