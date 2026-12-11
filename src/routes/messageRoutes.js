const express = require('express');
const { scheduleMessage, getScheduledMessage, getMessages } = require('../controllers/messageController');

const router = express.Router();

router.post('/schedule', scheduleMessage);
router.get('/schedule/:id', getScheduledMessage);
router.get('/', getMessages);

module.exports = router;
