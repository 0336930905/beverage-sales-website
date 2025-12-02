const express = require('express');
const router = express.Router();
const adminKhoController = require('../controllers/adminKhoController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// Hiển thị trang quản lý tồn kho
router.get('/ton_kho', isAuthenticated, isAdmin, adminKhoController.tonKho);

// API endpoints cho search và filter
router.get('/api/inventory-data', isAuthenticated, isAdmin, adminKhoController.getInventoryData);
router.get('/api/inventory-stats', isAuthenticated, isAdmin, adminKhoController.getInventoryStats);

// API cập nhật số lượng tồn kho
router.post('/cap_nhat_ton_kho', isAuthenticated, isAdmin, adminKhoController.capNhatTonKho);

// API cập nhật số lượng tối thiểu
router.post('/cap_nhat_so_luong_toi_thieu', isAuthenticated, isAdmin, adminKhoController.capNhatSoLuongToiThieu);

// Xuất báo cáo tồn kho
router.get('/xuat_bao_cao', isAuthenticated, isAdmin, adminKhoController.xuatBaoCao);

// Trang nhập kho
router.get('/nhap_kho', isAuthenticated, isAdmin, adminKhoController.showNhapKho);
router.post('/nhap_kho', isAuthenticated, isAdmin, adminKhoController.nhapKho);

// Trang xuất kho
router.get('/xuat_kho', isAuthenticated, isAdmin, adminKhoController.showXuatKho);
router.post('/xuat_kho', isAuthenticated, isAdmin, adminKhoController.xuatKho);

// Thêm routes mới

// Lịch sử kho hàng
router.get('/lich_su', isAuthenticated, isAdmin, adminKhoController.lichSuKho);
router.get('/lich_su/:id', isAuthenticated, isAdmin, adminKhoController.lichSuSanPham);

// Quản lý sản phẩm bị ngừng bán tự động
router.get('/san_pham_ngung_ban', isAuthenticated, isAdmin, adminKhoController.sanPhamNgungBan);
router.post('/kich_hoat_lai/:id', isAuthenticated, isAdmin, adminKhoController.kichHoatLaiSanPham);

module.exports = router;