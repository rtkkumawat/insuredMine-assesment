const path = require('path');
const ExcelJS = require('exceljs');
const { toDate } = require('./dateHelper');

const columns = {
  agent: 'agentName',
  usertype: 'userType',
  policynumber: 'policyNumber',
  policystartdate: 'policyStartDate',
  policyenddate: 'policyEndDate',
  categoryname: 'categoryName',
  companyname: 'companyName',
  accountname: 'accountName',
  email: 'email',
  gender: 'gender',
  firstname: 'firstName',
  phone: 'phoneNumber',
  address: 'address',
  state: 'state',
  zip: 'zipCode',
  dob: 'dob',
};

const cleanHeader = (header) => String(header || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const text = (val) => (val === null || val === undefined ? '' : String(val).trim());

const getCellValue = (value) => {
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    if (value.result !== undefined) return value.result;
    if (value.text !== undefined) return value.text;
    if (value.richText) return value.richText.map((r) => r.text).join('');
  }
  return value;
};

const mapRow = (raw) => {
  const row = {};
  Object.keys(raw).forEach((key) => {
    const field = columns[cleanHeader(key)];
    if (field) row[field] = raw[key];
  });

  return {
    agentName: text(row.agentName),
    firstName: text(row.firstName),
    dob: toDate(row.dob),
    address: text(row.address),
    phoneNumber: text(row.phoneNumber),
    state: text(row.state),
    zipCode: text(row.zipCode),
    email: text(row.email).toLowerCase(),
    gender: text(row.gender),
    userType: text(row.userType),
    accountName: text(row.accountName),
    categoryName: text(row.categoryName),
    companyName: text(row.companyName),
    policyNumber: text(row.policyNumber),
    policyStartDate: toDate(row.policyStartDate),
    policyEndDate: toDate(row.policyEndDate),
  };
};

const readFile = async (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  const workbook = new ExcelJS.Workbook();
  let sheet;

  if (ext === '.csv') {
    sheet = await workbook.csv.readFile(filePath, { map: (v) => v });
  } else if (ext === '.xlsx') {
    await workbook.xlsx.readFile(filePath);
    sheet = workbook.worksheets[0];
  } else {
    throw new Error('Only .xlsx and .csv files are supported');
  }
  if (!sheet) return [];

  const headers = [];
  sheet.getRow(1).eachCell((cell, col) => {
    headers[col] = text(getCellValue(cell.value));
  });

  const rows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const raw = {};
    row.eachCell((cell, col) => {
      if (headers[col]) raw[headers[col]] = getCellValue(cell.value);
    });
    rows.push(mapRow(raw));
  });

  return rows;
};

module.exports = { readFile };
