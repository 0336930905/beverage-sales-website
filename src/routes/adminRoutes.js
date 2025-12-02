const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const adminSanPhamRoutes = require('./adminSanPhamRoutes');
const adminDanhMucRoutes = require('./adminDanhMucRoutes');
const adminHinhAnhRoutes = require('./adminHinhAnhRoutes');
const adminKhachHangRoutes = require('./adminKhachHangRoutes');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả các routes admin
router.use(isAuthenticated);
router.use(isAdmin);

// Dashboard
router.get('/', adminController.showDashboard);
router.get('/dashboard', adminController.showDashboard);

// Sản phẩm routes
router.use('/san_pham', adminSanPhamRoutes);

// Danh mục routes
router.use('/danh_muc', adminDanhMucRoutes);

// Hình ảnh routes
router.use('/hinh_anh', adminHinhAnhRoutes);

// Khách hàng routes
router.use('/khach_hang', adminKhachHangRoutes);

// Các routes khác...
router.get('/don_hang', adminController.showDonHang);
router.get('/nguoi_dung', adminController.showNguoiDung);

module.exports = router;