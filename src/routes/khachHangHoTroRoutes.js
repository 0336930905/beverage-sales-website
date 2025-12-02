const express = require('express');
const router = express.Router();
const khachHangHoTroController = require('../controllers/khachHangHoTroController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả routes
router.use(isAuthenticated);

// Routes cho yêu cầu hỗ trợ
router.get('/tao_moi', khachHangHoTroController.showForm);
router.post('/tao_moi', khachHangHoTroController.create);
router.get('/danh_sach', khachHangHoTroController.danhSach);
router.get('/chi_tiet/:id', khachHangHoTroController.chiTiet);

// Route đánh giá chất lượng hỗ trợ - THÊM MỚI
router.post('/:id/danh_gia', khachHangHoTroController.danhGiaHoTro);

module.exports = router;