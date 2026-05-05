const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/order.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

router.use(authenticate);
router.get('/', ctrl.getAll);
router.get('/overdue', ctrl.getOverdue);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.patch('/:id/status', ctrl.updateStatus);
router.post('/:id/upload', upload.single('artFile'), ctrl.uploadArt);
router.get('/:id/pdf', ctrl.generatePDF);

module.exports = router;
