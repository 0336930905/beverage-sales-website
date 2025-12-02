const express = require('express');
const router = express.Router();
const adminDanhMucController = require('../controllers/adminDanhMucController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');

// Áp dụng middleware cho tất cả routes
router.use(isAuthenticated);
router.use(isAdmin);

// Danh sách danh mục
router.get('/danh_sach', adminDanhMucController.danhSach);

// Thêm danh mục
router.get('/them', adminDanhMucController.showThem);
router.post('/them', adminDanhMucController.them);

// Sửa danh mục
router.get('/sua/:id', adminDanhMucController.showSua);
router.post('/sua/:id', adminDanhMucController.sua);

// Chi tiết danh mục
router.get('/chi_tiet/:id', adminDanhMucController.chiTiet);

// Xóa và khôi phục danh mục
router.delete('/xoa/:id', adminDanhMucController.xoa);
router.post('/khoi_phuc/:id', adminDanhMucController.khoiPhuc);

// Sắp xếp danh mục
router.put('/sap_xep', adminDanhMucController.sapXep);

module.exports = router;