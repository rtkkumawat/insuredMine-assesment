const express = require('express');
const { uploadFile } = require('../controllers/uploadController');
const upload = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.post('/', upload.single('file'), uploadFile);

module.exports = router;
