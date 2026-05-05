// production.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/production.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/queue', ctrl.getQueue);
router.get('/stats', ctrl.getStats);
router.put('/:id', ctrl.updateJob);

module.exports = router;
