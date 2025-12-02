const express = require('express');
const router = express.Router();
const khachHangGioHangController = require('../controllers/khachHangGioHangController');

// Middleware để kiểm tra đăng nhập và attach user
const attachUser = (req, res, next) => {
    if (req.session && req.session.user) {
        req.user = req.session.user;
    }
    next();
};

const requireAuth = (req, res, next) => {
    if (!req.session || !req.session.user) {
        return res.redirect('/auth/login?message=' + encodeURIComponent('Vui lòng đăng nhập để tiếp tục'));
    }
    req.user = req.session.user;
    next();
};

// Áp dụng middleware cho tất cả routes
router.use(attachUser);

// Web routes
router.get('/danh_sach', requireAuth, khachHangGioHangController.danhSach);

// API routes
router.post('/api/add', requireAuth, khachHangGioHangController.apiAddToCart);
router.post('/api/update-quantity', requireAuth, khachHangGioHangController.apiUpdateQuantity);
router.post('/api/remove', requireAuth, khachHangGioHangController.apiRemoveFromCart);
router.get('/api/count', requireAuth, khachHangGioHangController.apiGetCartCount);
router.get('/api/items', requireAuth, khachHangGioHangController.apiGetCartItems);
router.post('/api/clear', requireAuth, khachHangGioHangController.apiClearCart);

module.exports = router;