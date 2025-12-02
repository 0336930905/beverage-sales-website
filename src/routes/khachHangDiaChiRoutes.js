const express = require('express');
const router = express.Router();
const diaChiController = require('../controllers/khachHangDiaChiController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.use(isAuthenticated);

router.get('/', diaChiController.list);
router.get('/sua/:id', diaChiController.editForm);
router.post('/sua/:id', diaChiController.update);
router.post('/them', diaChiController.create);
router.post('/xoa/:id', diaChiController.delete);
router.post('/mac_dinh/:id', diaChiController.setDefault);

module.exports = router;