// Cập nhật adminKhachHangRoutes.js với middleware

const express = require('express');
const router = express.Router();
const adminKhachHangController = require('../controllers/adminKhachHangController');
const { isAuthenticated, isAdmin, isStaff } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả routes
router.use(isAuthenticated);
router.use(isStaff); // Cho phép cả Admin và Nhân viên

// Routes chính
router.get('/danh_sach', adminKhachHangController.danhSach);
router.get('/chi_tiet/:id', adminKhachHangController.chiTiet);

// Routes tạo tài khoản mới
router.get('/tao-tai-khoan', isAdmin, adminKhachHangController.showCreateAccountForm);
router.post('/tao-tai-khoan', adminKhachHangController.taoTaiKhoanMoi); // Tạm thời bỏ isAdmin để test

// Routes cập nhật tài khoản
router.get('/cap-nhat-tai-khoan/:id', adminKhachHangController.showUpdateAccountForm);
router.post('/cap-nhat-tai-khoan/:id', adminKhachHangController.capNhatTaiKhoan);

// Test route
router.post('/test-create', (req, res) => {
    console.log('=== TEST CREATE ROUTE ===');
    console.log('Body:', req.body);
    console.log('User:', req.user);
    res.json({ success: true, message: 'Test route works!', body: req.body });
});

// Routes quản lý VIP
router.get('/khach_hang_vip', adminKhachHangController.danhSachVIP);
router.post('/cap_nhat_vip/:id', isAdmin, adminKhachHangController.capNhatVIP); // Chỉ Admin

// Routes cập nhật trạng thái và thông tin
router.post('/cap_nhat_trang_thai/:id', adminKhachHangController.capNhatTrangThai);
router.post('/update_account/:id', adminKhachHangController.updateAccount);
router.post('/change_password/:id', adminKhachHangController.changePassword);

// API Routes
router.get('/api/search', adminKhachHangController.searchCustomers);
router.get('/api/stats', adminKhachHangController.getCustomerStats);
router.delete('/delete/:id', isAdmin, adminKhachHangController.deleteAccount); // Chỉ Admin

// Export
router.get('/export', adminKhachHangController.exportCustomers);

// Routes quản lý đánh giá
router.get('/danh_gia', adminKhachHangController.danhGia);
router.post('/danh_gia/cap_nhat_trang_thai/:id', adminKhachHangController.capNhatTrangThaiDanhGia);
router.post('/danh_gia/phan_hoi/:id', adminKhachHangController.phanHoiDanhGia);
router.delete('/danh_gia/xoa/:id', adminKhachHangController.xoaDanhGia);

// Routes quản lý địa chỉ - THÊM
router.post('/add_address/:id', adminKhachHangController.addAddress);
router.put('/update_address/:id/:addressId', adminKhachHangController.updateAddress);
router.delete('/delete_address/:id/:addressId', adminKhachHangController.deleteAddress);
router.patch('/set_default_address/:id/:addressId', adminKhachHangController.setDefaultAddress);

module.exports = router;