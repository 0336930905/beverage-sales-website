const express = require('express');
const router = express.Router();
const AdminBaoCaoController = require('../controllers/adminBaoCaoController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// Khởi tạo controller
const adminBaoCaoController = new AdminBaoCaoController();

// Áp dụng middleware cho tất cả routes - Tạm tắt để test
if (process.env.NODE_ENV === 'production') {
    router.use(isAuthenticated);
    router.use(isAdmin);
}

// Trang báo cáo chính
router.get('/', adminBaoCaoController.showBaoCao.bind(adminBaoCaoController));

// Trang báo cáo doanh thu cụ thể
router.get('/doanh_thu', adminBaoCaoController.showDoanhThu.bind(adminBaoCaoController));

// Trang báo cáo sản phẩm
router.get('/san_pham', adminBaoCaoController.showSanPham.bind(adminBaoCaoController));

// Trang báo cáo khách hàng
router.get('/khach_hang', adminBaoCaoController.showKhachHang.bind(adminBaoCaoController));

// Trang báo cáo tồn kho
router.get('/ton_kho', adminBaoCaoController.showTonKho.bind(adminBaoCaoController));

// API báo cáo tổng quan
router.get('/api/tong_quan', adminBaoCaoController.apiTongQuan.bind(adminBaoCaoController));

// API báo cáo doanh thu
router.get('/api/doanh_thu_theo_ngay', adminBaoCaoController.getDoanhThuTheoNgay.bind(adminBaoCaoController));
router.get('/api/doanh_thu_ngay', adminBaoCaoController.getDoanhThuTheoNgay.bind(adminBaoCaoController));
router.get('/api/doanh_thu_thang', adminBaoCaoController.getDoanhThuTheoThang.bind(adminBaoCaoController));

// API báo cáo sản phẩm
router.get('/api/san_pham_ban_chay', adminBaoCaoController.apiSanPhamBanChay.bind(adminBaoCaoController));
router.get('/api/ton_kho', adminBaoCaoController.apiTonKho.bind(adminBaoCaoController));

// API báo cáo doanh thu và lợi nhuận
router.get('/api/doanh_thu_loi_nhuan', adminBaoCaoController.apiDoanhThuLoiNhuan.bind(adminBaoCaoController));

// API báo cáo khách hàng  
router.get('/api/khach_hang', adminBaoCaoController.apiKhachHang.bind(adminBaoCaoController));
router.get('/api/khach_hang_tiem_nang', adminBaoCaoController.apiKhachHangTiemNang.bind(adminBaoCaoController));

// API báo cáo tồn kho và lịch sử kho
router.get('/api/lich_su_kho', adminBaoCaoController.apiLichSuKho.bind(adminBaoCaoController));

module.exports = router;