const express = require('express');
const router = express.Router();
const nhanVienController = require('../controllers/nhanVienController');
const { isAuthenticated, isStaff } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả các routes nhân viên
router.use(isAuthenticated);
router.use(isStaff);

// Dashboard
router.get('/dashboard', nhanVienController.showDashboard);

// Quản lý đơn hàng
router.get('/don_hang', nhanVienController.showDonHang);
router.get('/don_hang/:id', nhanVienController.showChiTietDonHang);
router.post('/don_hang/:id/cap_nhat', nhanVienController.capNhatTrangThaiDonHang);

// Quản lý hỗ trợ khách hàng
router.get('/ho_tro', nhanVienController.showHoTro);
router.get('/ho_tro/dashboard', nhanVienController.showHoTroDashboard);
router.get('/ho_tro/:id', nhanVienController.showChiTietHoTro);
router.post('/ho_tro/:id/cap_nhat', nhanVienController.capNhatTrangThaiHoTro);
router.post('/ho_tro/:id/phan_hoi', nhanVienController.phanHoiHoTro);
router.post('/ho_tro/:id/xu_ly_nhanh', nhanVienController.xuLyNhanhHoTro);
router.post('/ho_tro/:id/phan_cong', nhanVienController.phanCongHoTro);

// Quản lý đánh giá và bình luận - THÊM MỚI
router.get('/danh_gia', nhanVienController.showDanhGia);
router.get('/danh_gia/:id', nhanVienController.showChiTietDanhGia);
router.post('/danh_gia/:id/cap_nhat', nhanVienController.capNhatTrangThaiDanhGia);
router.post('/danh_gia/:id/xoa', nhanVienController.xoaDanhGia);

// API endpoints
router.get('/api/ho_tro/statistics', nhanVienController.apiGetSupportStatistics);
router.get('/api/staff-list', nhanVienController.apiGetStaffList);
router.get('/api/danh_gia/statistics', nhanVienController.apiGetReviewStatistics); // THÊM

module.exports = router;