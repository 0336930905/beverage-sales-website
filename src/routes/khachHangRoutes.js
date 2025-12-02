const express = require('express');
const router = express.Router();
const khachHangController = require('../controllers/khachHangController');
const khachHangSanPhamController = require('../controllers/khachHangSanPhamController');
const khachHangDiaChiController = require('../controllers/khachHangDiaChiController');
const khachHangGioHangController = require('../controllers/khachHangGioHangController');
const khachHangThanhToanController = require('../controllers/khachHangThanhToanController');
const khachHangDonHangController = require('../controllers/khachHangDonHangController');
const khachHangDanhGiaController = require('../controllers/khachHangDanhGiaController');
const khachHangHoTroRoutes = require('./khachHangHoTroRoutes'); // THÊM
const { isAuthenticated } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả routes khách hàng
router.use(isAuthenticated);

// Dashboard
router.get('/dashboard', khachHangController.showDashboard);

// Hồ sơ
router.get('/ho_so', khachHangController.showHoSo);
router.post('/ho_so', khachHangController.updateHoSo);

// Địa chỉ
router.get('/dia_chi', khachHangDiaChiController.list);
router.post('/dia_chi/them', khachHangDiaChiController.create);
router.get('/dia_chi/sua/:id', khachHangDiaChiController.editForm);
router.post('/dia_chi/sua/:id', khachHangDiaChiController.update);
router.post('/dia_chi/xoa/:id', khachHangDiaChiController.delete);
router.post('/dia_chi/mac_dinh/:id', khachHangDiaChiController.setDefault);

// Giỏ hàng
router.get('/gio_hang/danh_sach', khachHangGioHangController.danhSach);
router.post('/gio_hang/them', khachHangGioHangController.themVaoGioHang);
router.get('/gio_hang/api/count', khachHangGioHangController.getCartCount);
router.post('/gio_hang/api/change-address', khachHangGioHangController.changeDeliveryAddress);

// Cart API routes
router.post('/gio_hang/api/add', khachHangGioHangController.apiAddToCart);
router.post('/gio_hang/api/update-quantity', khachHangGioHangController.apiUpdateQuantity);
router.post('/gio_hang/api/remove', khachHangGioHangController.apiRemoveFromCart);
router.get('/gio_hang/api/items', khachHangGioHangController.apiGetCartItems);
router.post('/gio_hang/api/clear', khachHangGioHangController.apiClearCart);

// Thanh toán
router.get('/thanh_toan', khachHangThanhToanController.showCheckout);
router.post('/thanh_toan', khachHangThanhToanController.processOrder);
router.get('/thanh_toan/thanh_cong', khachHangThanhToanController.orderSuccess);
router.post('/thanh_toan/api/change-address', khachHangThanhToanController.changeCheckoutAddress);

// Đơn hàng
router.get('/don_hang', khachHangDonHangController.danhSach);
router.get('/don_hang/:id', khachHangDonHangController.chiTiet);
router.get('/don_hang/:id/info', khachHangDonHangController.getOrderInfo);
router.post('/don_hang/:id/huy', khachHangDonHangController.huyDonHang);

// Đánh giá sản phẩm
router.post('/danh_gia/them', khachHangDanhGiaController.create);
router.get('/danh_gia/san_pham/:productId', khachHangDanhGiaController.getByProduct);
router.get('/danh_gia/kiem_tra/:productId', khachHangDanhGiaController.checkReviewPermission);
router.put('/danh_gia/:reviewId', khachHangDanhGiaController.update);
router.delete('/danh_gia/:reviewId', khachHangDanhGiaController.delete);

// Yêu thích
router.get('/yeu_thich', khachHangController.showYeuThich);
router.post('/yeu_thich/them/:productId', khachHangController.themYeuThich);
router.delete('/yeu_thich/xoa/:productId', khachHangController.xoaYeuThich);

// API endpoints cho yêu thích
router.post('/yeu_thich/api/check-multiple', khachHangController.checkMultipleWishlistStatus);
router.get('/yeu_thich/api/count', khachHangController.getSoLuongYeuThich);
router.get('/yeu_thich/api/check/:productId', khachHangController.kiemTraYeuThich);

// Đổi mật khẩu
router.get('/doi_mat_khau', khachHangController.showDoiMatKhau);
router.post('/doi_mat_khau', khachHangController.doiMatKhau);
router.post('/api/doi_mat_khau', khachHangController.changePasswordAPI);

// Hỗ trợ khách hàng - THÊM
router.use('/ho_tro', khachHangHoTroRoutes);

// Danh sách sản phẩm
router.get('/danh_sach', khachHangSanPhamController.danhSach);

// API sản phẩm
router.get('/san_pham/bien_the/:productId', khachHangSanPhamController.getProductVariants);

module.exports = router;