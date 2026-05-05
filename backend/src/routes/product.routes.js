// routes/product.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/product.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getById);
router.post('/', authorize('admin', 'atendente'), ctrl.create);
router.put('/:id', authorize('admin', 'atendente'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;
