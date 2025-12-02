const express = require('express');
const router = express.Router();
const adminSanPhamController = require('../controllers/adminSanPhamController');
const { isAuthenticated, isAdmin } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

// Cấu hình multer để lưu trữ hình ảnh sản phẩm
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/'); // Thư mục lưu trữ hình ảnh
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Áp dụng middleware cho tất cả routes
router.use(isAuthenticated);
router.use(isAdmin);

// Danh sách sản phẩm
router.get('/danh_sach', adminSanPhamController.danhSach);

// Thêm sản phẩm và biến thể
router.get('/them', adminSanPhamController.showThem);
router.post('/them-san-pham', adminSanPhamController.themSanPham); // API thêm sản phẩm
router.post('/them-bien-the', adminSanPhamController.themBienThe); // API thêm biến thể

// API hỗ trợ
router.get('/bien-the/:id', adminSanPhamController.getBienTheBySanPham); // Lấy biến thể theo sản phẩm
router.get('/chi-tiet-bien-the/:id', adminSanPhamController.getChiTietBienThe); // Lấy chi tiết một biến thể
router.get('/bien-the-edit-info/:id', adminSanPhamController.getVariantEditInfo); // Lấy thông tin biến thể để sửa
router.get('/kiem-tra-sku', adminSanPhamController.kiemTraSku); // Kiểm tra SKU

// Sửa sản phẩm
router.get('/sua/:id', adminSanPhamController.showSua);
router.post('/sua/:id', upload.none(), adminSanPhamController.sua); // Add multer middleware for FormData

// Cập nhật biến thể
router.post('/sua-bien-the/:id', adminSanPhamController.suaBienThe);

// Thay đổi trạng thái (thay vì xóa)
router.post('/thay-doi-trang-thai/:id', adminSanPhamController.thayDoiTrangThaiSanPham);
router.post('/thay-doi-trang-thai-bien-the/:id', adminSanPhamController.thayDoiTrangThaiBienThe);

// Chi tiết sản phẩm
router.get('/chi_tiet/:id', adminSanPhamController.chiTiet);

// DEBUG: Test route để xem dữ liệu biến thể
router.get('/debug/variants', async (req, res) => {
    try {
        const db = require('../config/database');
        
        const query = `
            SELECT 
                btsp.id,
                btsp.san_pham_id,
                btsp.don_vi_ban_id,
                btsp.vat_lieu_id,
                btsp.gia_ban,
                btsp.ma_sku,
                sp.ten_san_pham,
                dvb.ten_don_vi,
                vl.ten_vat_lieu
            FROM bien_the_san_pham btsp
            JOIN san_pham sp ON btsp.san_pham_id = sp.id
            LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
            LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
            ORDER BY btsp.id
            LIMIT 10
        `;
        
        db.query(query, (err, results) => {
            if (err) {
                console.error('Debug query error:', err);
                res.json({ error: err.message });
            } else {
                res.json({ 
                    success: true, 
                    variants: results,
                    count: results.length
                });
            }
        });
    } catch (error) {
        res.json({ error: error.message });
    }
});

// Xóa sản phẩm (deprecated - sử dụng thay đổi trạng thái thay thế)
router.delete('/xoa/:id', adminSanPhamController.xoa);

module.exports = router;