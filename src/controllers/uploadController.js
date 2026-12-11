const path = require('path');
const { Worker } = require('worker_threads');
const { MONGO_URI } = require('../config/db');

const runImportWorker = (filePath) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, '../workers/importWorker.js'), {
      workerData: { filePath, mongoUri: MONGO_URI },
    });

    worker.on('message', (msg) => {
      if (msg.success) resolve(msg.result);
      else reject(new Error(msg.error));
    });
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
    });
  });

const uploadFile = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please upload a .xlsx or .csv file' });
  }

  try {
    const result = await runImportWorker(req.file.path);
    res.status(201).json({ message: 'Data uploaded successfully', ...result });
  } catch (err) {
    res.status(500).json({ message: 'Upload failed', error: err.message });
  }
};

module.exports = { uploadFile };
