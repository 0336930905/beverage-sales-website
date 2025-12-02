const express = require('express');
const router = express.Router();
const khachHangSanPhamController = require('../controllers/khachHangSanPhamController'); // ✅ Đảm bảo controller được import đúng
const { isAuthenticated } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả routes
router.use(isAuthenticated);

// Danh sách sản phẩm với tìm kiếm và lọc
router.get('/danh_sach', khachHangSanPhamController.danhSach); // ✅ Đảm bảo method danhSach tồn tại

// API tìm kiếm sản phẩm
router.get('/api/search', khachHangSanPhamController.apiSearchProducts);

// Chi tiết sản phẩm
router.get('/chi_tiet/:id', khachHangSanPhamController.chiTiet); // ✅ Đảm bảo method chiTiet tồn tại

// API route để lấy variants
router.get('/api/products/:id/variants', khachHangSanPhamController.apiGetProductVariants);
router.get('/api/products/:id/materials', khachHangSanPhamController.apiGetProductMaterials);
router.get('/api/products/:productId/materials/:materialId/units', khachHangSanPhamController.apiGetUnitsByMaterial);

module.exports = router;