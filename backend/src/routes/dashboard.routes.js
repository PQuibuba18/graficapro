const express = require('express');
const router = express.Router();
const { getMetrics } = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth.middleware');
router.use(authenticate);
router.get('/metrics', getMetrics);
module.exports = router;
