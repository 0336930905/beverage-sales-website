const express = require('express');
const router = express.Router();
const adminKhuyenMaiController = require('../controllers/adminKhuyenMaiController');

// GET: Hiển thị danh sách khuyến mãi
router.get('/danh_sach', adminKhuyenMaiController.danhSach);

// GET: Hiển thị form thêm mới
router.get('/them_moi', adminKhuyenMaiController.showThemMoi);

// POST: Xử lý thêm mới
router.post('/them_moi', adminKhuyenMaiController.themMoi);

// GET: Hiển thị form chỉnh sửa
router.get('/chinh_sua/:id', adminKhuyenMaiController.showChinhSua);

// POST: Xử lý chỉnh sửa
router.post('/chinh_sua/:id', adminKhuyenMaiController.chinhSua);

// POST: Xử lý xóa
router.post('/xoa/:id', adminKhuyenMaiController.xoa);

// GET: Chi tiết sản phẩm khuyến mãi
router.get('/chi_tiet_san_pham/:id', adminKhuyenMaiController.getPromotionProducts);

module.exports = router;