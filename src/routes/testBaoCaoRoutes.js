const express = require('express');
const router = express.Router();
const AdminBaoCaoController = require('../controllers/adminBaoCaoController');

// Khởi tạo controller
const adminBaoCaoController = new AdminBaoCaoController();

// Test routes WITHOUT authentication
router.get('/test/tong-quan', adminBaoCaoController.apiTongQuan.bind(adminBaoCaoController));
router.get('/test/doanh-thu-theo-ngay', adminBaoCaoController.getDoanhThuTheoNgay.bind(adminBaoCaoController));
router.get('/test/san-pham-ban-chay', adminBaoCaoController.apiSanPhamBanChay.bind(adminBaoCaoController));
router.get('/test/khach-hang-tiem-nang', adminBaoCaoController.apiKhachHangTiemNang.bind(adminBaoCaoController));

module.exports = router;
