const express = require('express');
const router = express.Router();
const adminHinhAnhController = require('../controllers/adminHinhAnhController');
const { AdminHinhAnhController } = require('../controllers/adminHinhAnhController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả routes
router.use(isAuthenticated);
router.use(isAdmin);

// Danh sách/tổng quan hình ảnh
router.get('/danh_sach', adminHinhAnhController.danhSach);

// Quản lý hình ảnh chi tiết (alias cho danh_sach)
router.get('/quan_ly', adminHinhAnhController.showQuanLyChiTiet);

// Thêm hình ảnh - GET form
router.get('/them', adminHinhAnhController.showThemHinhAnh);

// Thêm hình ảnh - POST upload
router.post('/them', 
    AdminHinhAnhController.uploadMiddleware, // Bây giờ có thể sử dụng
    adminHinhAnhController.themHinhAnh
);

// Quản lý hình ảnh sản phẩm cụ thể
router.get('/san_pham/:productId', adminHinhAnhController.quanLyHinhAnh);

// Upload hình ảnh cho sản phẩm cụ thể
router.post('/upload/:productId', 
    AdminHinhAnhController.uploadMiddleware, // Bây giờ có thể sử dụng
    adminHinhAnhController.uploadHinhAnh
);

// Thay thế hình ảnh
router.post('/thay_the/:id', 
    AdminHinhAnhController.uploadMiddleware,
    adminHinhAnhController.thayTheHinhAnh
);

// API routes
router.put('/dat_hinh_chinh/:id', adminHinhAnhController.datHinhChinh);
router.put('/cap_nhat/:id', adminHinhAnhController.capNhatHinhAnh);
router.delete('/xoa/:id', adminHinhAnhController.xoaHinhAnh);
router.put('/sap_xep_thu_tu', adminHinhAnhController.sapXepThuTu);

module.exports = router;