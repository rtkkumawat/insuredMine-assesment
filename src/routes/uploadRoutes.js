const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const { uploadFile } = require('../controllers/uploadController');

const uploadDir = path.join(__dirname, '../../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname).toLowerCase()),
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.csv') return cb(null, true);
    cb(new Error('Only .xlsx and .csv files are allowed'));
  },
});

const router = express.Router();

router.post('/', upload.single('file'), uploadFile);

module.exports = router;
