// report.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/report.controller');
const { authenticate } = require('../middlewares/auth.middleware');
router.use(authenticate);
router.get('/summary', ctrl.getSummary);
router.get('/overdue', ctrl.getOverdue);
module.exports = router;
