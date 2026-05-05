const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/expense.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', ctrl.getAll);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', authorize('admin', 'financeiro'), ctrl.remove);

module.exports = router;
