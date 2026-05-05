// notification.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/notification.controller');
const { authenticate } = require('../middlewares/auth.middleware');
router.use(authenticate);
router.get('/', ctrl.getAll);
router.patch('/:id/read', ctrl.markRead);
module.exports = router;
