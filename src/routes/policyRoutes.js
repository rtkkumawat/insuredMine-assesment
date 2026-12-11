const express = require('express');
const { searchPolicy, policiesByUser } = require('../controllers/policyController');

const router = express.Router();

router.get('/search', searchPolicy);
router.get('/by-user', policiesByUser);

module.exports = router;
