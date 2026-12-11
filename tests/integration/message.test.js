const request = require('supertest');
const { startDB, clearDB, stopDB } = require('./setup');

let app;
let models;
let checkDueMessages;

beforeAll(async () => {
  await startDB();
  app = require('../../src/app');
  models = require('../../src/models');
  ({ checkDueMessages } = require('../../src/jobs/messageScheduler'));
  await Promise.all(Object.values(models).map((m) => m.syncIndexes()));
}, 60000);

afterAll(stopDB);
beforeEach(clearDB);

const pad = (n) => String(n).padStart(2, '0');

describe('POST /api/messages/schedule', () => {
  it('saves the message with the right run time', async () => {
    const res = await request(app)
      .post('/api/messages/schedule')
      .send({ message: 'Renewal reminder', day: '2099-12-25', time: '10:30' });

    expect(res.status).toBe(201);

    const job = await models.ScheduledMessage.findById(res.body.id);
    expect(job.message).toBe('Renewal reminder');
    expect(job.status).toBe('pending');
    expect(job.runAt).toEqual(new Date(2099, 11, 25, 10, 30, 0));
  });

  it('does not insert the message before its time', async () => {
    await request(app)
      .post('/api/messages/schedule')
      .send({ message: 'Later', day: '2099-01-01', time: '09:00' });

    await checkDueMessages();
    expect(await models.Message.countDocuments()).toBe(0);
  });
});

describe('message scheduler', () => {
  it('inserts the message once its time has come', async () => {
    const soon = new Date(Date.now() + 2000);
    const day = `${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}`;
    const time = `${pad(soon.getHours())}:${pad(soon.getMinutes())}:${pad(soon.getSeconds())}`;

    const res = await request(app).post('/api/messages/schedule').send({ message: 'Hello', day, time });
    expect(res.status).toBe(201);

    await new Promise((r) => setTimeout(r, 2500));
    await checkDueMessages();

    const messages = await models.Message.find();
    expect(messages).toHaveLength(1);
    expect(messages[0].message).toBe('Hello');

    const job = await models.ScheduledMessage.findById(res.body.id);
    expect(job.status).toBe('done');
    expect(job.messageId).toEqual(messages[0]._id);

    const status = await request(app).get(`/api/messages/schedule/${res.body.id}`);
    expect(status.body.status).toBe('done');
  }, 10000);

  it('inserts messages that became due while the server was down', async () => {
    await models.ScheduledMessage.create([
      { message: 'missed 1', runAt: new Date(Date.now() - 60000) },
      { message: 'missed 2', runAt: new Date(Date.now() - 30000), status: 'processing' },
    ]);

    const { startScheduler, stopScheduler } = require('../../src/jobs/messageScheduler');
    await startScheduler();
    stopScheduler();

    const texts = (await models.Message.find()).map((m) => m.message).sort();
    expect(texts).toEqual(['missed 1', 'missed 2']);
  });

  it('never inserts the same message twice', async () => {
    await models.ScheduledMessage.create({ message: 'once', runAt: new Date(Date.now() - 1000) });

    await Promise.all([checkDueMessages(), checkDueMessages()]);
    await checkDueMessages();

    expect(await models.Message.countDocuments()).toBe(1);
  });

  it('lists inserted messages', async () => {
    await models.Message.create({ message: 'one' });
    const res = await request(app).get('/api/messages');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});
