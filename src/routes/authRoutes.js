const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Trang đăng nhập
router.get('/dang_nhap', authController.showDangNhap);
router.post('/dang_nhap', authController.dangNhap);

// Trang đăng ký
router.get('/dang_ky', authController.showDangKy);
router.post('/dang_ky', authController.dangKy);

// Đăng xuất
router.get('/dang_xuat', authController.dangXuat);

// Route đăng nhập nhanh cho test (chỉ hoạt động trong development)
if (process.env.NODE_ENV !== 'production') {
    router.get('/test-login', (req, res) => {
        res.render('pages/test-login', { layout: false });
    });
    router.get('/quick-login/:email', authController.quickLogin);
}

module.exports = router;