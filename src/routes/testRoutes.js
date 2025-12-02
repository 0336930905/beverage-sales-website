const express = require('express');
const router = express.Router();
const adminKhachHangController = require('../controllers/adminKhachHangController');

// Test route không cần authentication
router.post('/test-create-account', adminKhachHangController.taoTaiKhoanMoi);
router.get('/test-create-account', adminKhachHangController.showCreateAccountForm);

module.exports = router;
