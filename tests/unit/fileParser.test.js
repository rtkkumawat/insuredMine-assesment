const fs = require('fs');
const os = require('os');
const path = require('path');
const ExcelJS = require('exceljs');
const { readFile } = require('../../src/helpers/fileParser');

const csvFile = path.join(__dirname, '../fixtures/policies.csv');
let tmpDir;

beforeAll(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'parser-test-'));
});

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('readFile', () => {
  it('reads every row of a csv file', async () => {
    const rows = await readFile(csvFile);
    expect(rows).toHaveLength(6);
  });

  it('maps csv columns to fields', async () => {
    const [row] = await readFile(csvFile);
    expect(row).toMatchObject({
      agentName: 'Alex Watson',
      firstName: 'Lura Lucca',
      email: 'madler@yahoo.ca',
      phoneNumber: '8677356559',
      address: '170 MATTHEW DRIVE',
      state: 'CA',
      zipCode: '94539',
      gender: 'Female',
      userType: 'Active Client',
      accountName: 'Lura Lucca & Owen Dodson',
      categoryName: 'Commercial Auto',
      companyName: 'Integon Gen Ins Corp',
      policyNumber: 'YEEX9MOIBU7X',
    });
    expect(row.dob.toISOString()).toBe('1978-05-04T00:00:00.000Z');
    expect(row.policyStartDate.toISOString()).toBe('2018-11-02T00:00:00.000Z');
    expect(row.policyEndDate.toISOString()).toBe('2019-11-02T00:00:00.000Z');
  });

  it('reads xlsx files with real date cells and different header styles', async () => {
    const file = path.join(tmpDir, 'data.xlsx');
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sheet1');
    sheet.addRow(['Agent', 'Policy Number', 'Policy Start Date', 'firstName', 'EMAIL', 'zip', 'company_name', 'category_name']);
    sheet.addRow(['Bob Agent', 'PN-1', new Date(Date.UTC(2020, 0, 5)), 'Bob', 'Bob@Mail.com', 94539, 'Carrier A', 'Home']);
    await workbook.xlsx.writeFile(file);

    const [row] = await readFile(file);
    expect(row).toMatchObject({
      agentName: 'Bob Agent',
      policyNumber: 'PN-1',
      firstName: 'Bob',
      email: 'bob@mail.com',
      zipCode: '94539',
      companyName: 'Carrier A',
      categoryName: 'Home',
    });
    expect(row.policyStartDate.toISOString()).toBe('2020-01-05T00:00:00.000Z');
    expect(row.policyEndDate).toBeNull();
  });

  it('throws for other file types', async () => {
    const file = path.join(tmpDir, 'data.txt');
    fs.writeFileSync(file, 'hello');
    await expect(readFile(file)).rejects.toThrow('Only .xlsx and .csv');
  });
});
