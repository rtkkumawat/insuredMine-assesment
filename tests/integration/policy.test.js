const path = require('path');
const request = require('supertest');
const { startDB, clearDB, stopDB } = require('./setup');

const csvFile = path.join(__dirname, '../fixtures/policies.csv');
let app;
let models;

beforeAll(async () => {
  await startDB();
  app = require('../../src/app');
  models = require('../../src/models');
  await Promise.all(Object.values(models).map((m) => m.syncIndexes()));
}, 60000);

afterAll(stopDB);

const upload = () => request(app).post('/api/upload').attach('file', csvFile);

describe('POST /api/upload', () => {
  beforeEach(clearDB);

  it('imports the csv into all six collections', async () => {
    const res = await upload();

    expect(res.status).toBe(201);
    expect(res.body.inserted).toBe(5);
    expect(res.body.skipped).toHaveLength(1);

    const { Agent, User, Account, Lob, Carrier, Policy } = models;
    expect(await Agent.countDocuments()).toBe(2);
    expect(await User.countDocuments()).toBe(3);
    expect(await Account.countDocuments()).toBe(3);
    expect(await Lob.countDocuments()).toBe(3);
    expect(await Carrier.countDocuments()).toBe(3);
    expect(await Policy.countDocuments()).toBe(5);
  });

  it('stores the user and policy details correctly', async () => {
    await upload();

    const user = await models.User.findOne({ email: 'madler@yahoo.ca', firstName: 'Lura Lucca' });
    expect(user.firstName).toBe('Lura Lucca');
    expect(user.zipCode).toBe('94539');
    expect(user.dob.toISOString()).toBe('1978-05-04T00:00:00.000Z');

    const policy = await models.Policy.findOne({ policyNumber: 'YEEX9MOIBU7X' })
      .populate('policyCategoryId')
      .populate('companyCollectionId');
    expect(policy.userId).toEqual(user._id);
    expect(policy.policyCategoryId.categoryName).toBe('Commercial Auto');
    expect(policy.companyCollectionId.companyName).toBe('Integon Gen Ins Corp');
  });

  it('does not duplicate data when the same file is uploaded again', async () => {
    await upload();
    await upload();

    expect(await models.User.countDocuments()).toBe(3);
    expect(await models.Policy.countDocuments()).toBe(5);
  });

  it('imports the full data sheet from the recruiter', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('file', path.join(__dirname, '../../data/data-sheet.csv'));

    expect(res.status).toBe(201);
    expect(res.body.inserted).toBe(1198);
    expect(await models.Agent.countDocuments()).toBe(3);
    expect(await models.Lob.countDocuments()).toBe(19);
    expect(await models.Carrier.countDocuments()).toBe(46);
    expect(await models.Policy.countDocuments()).toBe(1198);

    const search = await request(app).get('/api/policies/search').query({ username: 'Torie Buchanan' });
    expect(search.body.policies[0].policyNumber).toBe('7CZ3CLKWMSKH');
  }, 60000);

  it('accepts xlsx files', async () => {
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sheet1');
    sheet.addRow(['agent', 'policy_number', 'firstname', 'email', 'company_name', 'category_name']);
    sheet.addRow(['Agent X', 'XL-1', 'Sam', 'sam@example.com', 'Carrier X', 'Home']);
    const buffer = await workbook.xlsx.writeBuffer();

    const res = await request(app).post('/api/upload').attach('file', Buffer.from(buffer), 'data.xlsx');
    expect(res.status).toBe(201);
    expect(await models.Policy.findOne({ policyNumber: 'XL-1' })).not.toBeNull();
  });
});

describe('GET /api/policies/search', () => {
  beforeAll(async () => {
    await clearDB();
    await upload();
  });

  it('returns the policies of the user', async () => {
    const res = await request(app).get('/api/policies/search').query({ username: 'Tom' });

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    const numbers = res.body.policies.map((p) => p.policyNumber).sort();
    expect(numbers).toEqual(['P83R2ACU5BTF', 'Q2K7FHWV11ZA']);
    expect(res.body.policies[0].userId.firstName).toBe('Tom');
    expect(res.body.policies[0].policyCategoryId.categoryName).toBeDefined();
    expect(res.body.policies[0].companyCollectionId.companyName).toBeDefined();
  });

  it('is case insensitive', async () => {
    const res = await request(app).get('/api/policies/search').query({ username: 'lura lucca' });
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
  });

  it('finds users who share an email with someone else', async () => {
    const res = await request(app).get('/api/policies/search').query({ username: 'Owen Dodson' });
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.policies[0].policyNumber).toBe('SHARED00EML1');
  });

  it('returns 404 for an unknown user', async () => {
    const res = await request(app).get('/api/policies/search').query({ username: 'Nobody' });
    expect(res.status).toBe(404);
  });

  it('does not treat the username as a regex', async () => {
    const res = await request(app).get('/api/policies/search').query({ username: '.*' });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/policies/by-user', () => {
  beforeAll(async () => {
    await clearDB();
    await upload();
  });

  it('groups policies by user', async () => {
    const res = await request(app).get('/api/policies/by-user');

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(3);

    const tom = res.body.data.find((u) => u.email === 'tom.harris@example.com');
    expect(tom.firstName).toBe('Tom');
    expect(tom.totalPolicies).toBe(2);
    expect(tom.policies).toHaveLength(2);
    expect(tom.policies[0]).toHaveProperty('category');
    expect(tom.policies[0]).toHaveProperty('carrier');
  });

  it('returns an empty list when there is no data', async () => {
    await clearDB();
    const res = await request(app).get('/api/policies/by-user');
    expect(res.body.count).toBe(0);
  });
});
