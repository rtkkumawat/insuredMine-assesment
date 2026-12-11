const express = require('express');

const uploadRoutes = require('./uploadRoutes');
const policyRoutes = require('./policyRoutes');
const messageRoutes = require('./messageRoutes');

const router = express.Router();

router.use('/api/upload', uploadRoutes);
router.use('/api/policies', policyRoutes);
router.use('/api/messages', messageRoutes);

module.exports = router;
