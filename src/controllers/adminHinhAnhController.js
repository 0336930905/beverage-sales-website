const HinhSanPham = require('../models/HinhSanPham');
const SanPham = require('../models/SanPham');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Cấu hình multer cho upload hình ảnh
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../../public/uploads/products');
        
        // Tạo thư mục nếu chưa tồn tại
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `product-${uniqueSuffix}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Chỉ chấp nhận file hình ảnh (JPEG, PNG, GIF, WEBP)'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});

class AdminHinhAnhController {
    constructor() {
        // Bind các methods để giữ context
        this.danhSach = this.danhSach.bind(this);
        this.showQuanLyChiTiet = this.showQuanLyChiTiet.bind(this);
        this.showThemHinhAnh = this.showThemHinhAnh.bind(this);
        this.themHinhAnh = this.themHinhAnh.bind(this);
        this.uploadHinhAnh = this.uploadHinhAnh.bind(this);
        this.quanLyHinhAnh = this.quanLyHinhAnh.bind(this);
        this.datHinhChinh = this.datHinhChinh.bind(this);
        this.capNhatHinhAnh = this.capNhatHinhAnh.bind(this);
        this.xoaHinhAnh = this.xoaHinhAnh.bind(this);
        this.sapXepThuTu = this.sapXepThuTu.bind(this);
        this.thayTheHinhAnh = this.thayTheHinhAnh.bind(this);
    }

    // Static property for upload middleware
    static uploadMiddleware = upload.array('images', 10);

    // Hiển thị danh sách hình ảnh (tương đương với quan_ly.ejs)
    async danhSach(req, res) {
        try {
            // Lấy thống kê hình ảnh từ database
            const stats = await HinhSanPham.getStatistics();
            
            // Lấy danh sách hình ảnh theo sản phẩm
            const imagesByProduct = await HinhSanPham.getAllWithProductInfo();

            res.render('admin/hinh_anh/quan_ly', {
                title: 'Quản lý hình ảnh',
                layout: 'layouts/admin',
                stats,
                imagesByProduct
            });
        } catch (error) {
            console.error('Images list error:', error);
            res.render('admin/hinh_anh/quan_ly', {
                title: 'Quản lý hình ảnh',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải danh sách hình ảnh',
                stats: {
                    totalImages: 0,
                    mainImages: 0,
                    productsWithImages: 0,
                    productsWithoutImages: 0
                },
                imagesByProduct: []
            });
        }
    }

    // Hiển thị form thêm hình ảnh
    async showThemHinhAnh(req, res) {
        try {
            // Lấy tất cả sản phẩm từ CSDL (chỉ lấy sản phẩm đang hoạt động)
            const products = await SanPham.getAll();
            
            const selectedProductId = req.query.san_pham_id;

            res.render('admin/hinh_anh/them', {
                title: 'Thêm hình ảnh sản phẩm',
                layout: 'layouts/admin',
                products,
                selectedProductId
            });
        } catch (error) {
            console.error('Show add image error:', error);
            res.render('admin/hinh_anh/them', {
                title: 'Thêm hình ảnh sản phẩm',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải form thêm hình ảnh',
                products: []
            });
        }
    }

    // Xử lý thêm hình ảnh
    async themHinhAnh(req, res) {
        try {
            const { san_pham_id, ten_hinh, la_hinh_chinh } = req.body;
            
            if (!req.files || req.files.length === 0) {
                return res.redirect('/admin/hinh_anh/them?error=' + encodeURIComponent('Vui lòng chọn ít nhất một hình ảnh'));
            }

            // Kiểm tra sản phẩm tồn tại
            if (!san_pham_id) {
                return res.redirect('/admin/hinh_anh/them?error=' + encodeURIComponent('Vui lòng chọn sản phẩm'));
            }

            // Kiểm tra sản phẩm có tồn tại trong CSDL
            const product = await SanPham.getById(san_pham_id);
            if (!product) {
                return res.redirect('/admin/hinh_anh/them?error=' + encodeURIComponent('Sản phẩm không tồn tại'));
            }

            console.log('Uploaded files:', req.files);
            console.log('Form data:', req.body);

            // Lưu hình ảnh vào CSDL
            for (let i = 0; i < req.files.length; i++) {
                const file = req.files[i];
                const imagePath = `/uploads/products/${file.filename}`;
                
                // Lưu vào database
                await HinhSanPham.create({
                    san_pham_id: san_pham_id,
                    duong_dan_hinh: imagePath,
                    ten_hinh: ten_hinh || file.originalname,
                    la_hinh_chinh: (la_hinh_chinh && i === 0) ? 1 : 0,
                    thu_tu_hien_thi: i + 1
                });
            }

            res.redirect('/admin/hinh_anh/danh_sach?success=' + encodeURIComponent('Thêm hình ảnh thành công'));
        } catch (error) {
            console.error('Add image error:', error);
            res.redirect('/admin/hinh_anh/them?error=' + encodeURIComponent('Đã xảy ra lỗi khi thêm hình ảnh: ' + error.message));
        }
    }

    // Upload hình ảnh cho sản phẩm cụ thể
    async uploadHinhAnh(req, res) {
        try {
            const productId = req.params.productId;
            req.body.san_pham_id = productId;
            
            return this.themHinhAnh(req, res);
        } catch (error) {
            console.error('Upload image error:', error);
            res.redirect(`/admin/hinh_anh/san_pham/${req.params.productId}?error=` + encodeURIComponent('Đã xảy ra lỗi khi tải lên hình ảnh'));
        }
    }

    // Hiển thị quản lý chi tiết
    async showQuanLyChiTiet(req, res) {
        // Chuyển hướng đến trang danh sách
        return this.danhSach(req, res);
    }

    // Quản lý hình ảnh của sản phẩm cụ thể
    async quanLyHinhAnh(req, res) {
        try {
            const productId = req.params.productId;
            
            // Lấy thông tin sản phẩm từ CSDL
            const product = await SanPham.getById(productId);
            
            if (!product) {
                return res.redirect('/admin/hinh_anh/danh_sach?error=' + encodeURIComponent('Không tìm thấy sản phẩm'));
            }
            
            // Lấy hình ảnh của sản phẩm
            const images = await HinhSanPham.getByProductId(productId);

            res.render('admin/hinh_anh/quan_ly_san_pham', {
                title: `Quản lý hình ảnh: ${product.ten_san_pham}`,
                layout: 'layouts/admin',
                product,
                images
            });
        } catch (error) {
            console.error('Product image management error:', error);
            res.redirect('/admin/hinh_anh/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải quản lý hình ảnh'));
        }
    }

    // Đặt hình ảnh chính
    async datHinhChinh(req, res) {
        try {
            const imageId = req.params.id;
            
            // Lấy thông tin hình ảnh
            const image = await HinhSanPham.getById(imageId);
            
            if (!image) {
                return res.json({ success: false, message: 'Không tìm thấy hình ảnh' });
            }
            
            // QUAN TRỌNG: Đảm bảo chỉ có 1 ảnh chính duy nhất
            // Bước 1: Reset tất cả ảnh của sản phẩm về không phải ảnh chính
            await HinhSanPham.resetMainImages(image.san_pham_id);
            
            // Bước 2: Đặt ảnh được chọn làm ảnh chính
            await HinhSanPham.update(imageId, {
                san_pham_id: image.san_pham_id,
                ten_hinh: image.ten_hinh,
                la_hinh_chinh: 1,
                thu_tu_hien_thi: image.thu_tu_hien_thi
            });

            res.json({ 
                success: true, 
                message: 'Đã đặt hình ảnh chính thành công',
                imageId: imageId,
                productId: image.san_pham_id
            });
        } catch (error) {
            console.error('Set main image error:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi đặt hình ảnh chính: ' + error.message });
        }
    }

    // Cập nhật thông tin hình ảnh
    async capNhatHinhAnh(req, res) {
        try {
            const imageId = req.params.id;
            const { ten_hinh, thu_tu_hien_thi } = req.body;
            
            // Lấy thông tin hình ảnh
            const image = await HinhSanPham.getById(imageId);
            
            if (!image) {
                return res.json({ success: false, message: 'Không tìm thấy hình ảnh' });
            }
            
            // Cập nhật thông tin
            await HinhSanPham.update(imageId, {
                san_pham_id: image.san_pham_id,
                ten_hinh,
                la_hinh_chinh: image.la_hinh_chinh,
                thu_tu_hien_thi
            });

            res.json({ success: true, message: 'Cập nhật hình ảnh thành công' });
        } catch (error) {
            console.error('Update image error:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi cập nhật hình ảnh' });
        }
    }

    // Xóa hình ảnh
    async xoaHinhAnh(req, res) {
        try {
            const imageId = req.params.id;
            
            // Lấy thông tin hình ảnh trước khi xóa
            const image = await HinhSanPham.getById(imageId);
            
            if (!image) {
                return res.json({ success: false, message: 'Không tìm thấy hình ảnh' });
            }
            
            // Đường dẫn file vật lý
            const imagePath = path.join(__dirname, '../../public', image.duong_dan_hinh);
            
            // Xóa file từ hệ thống nếu tồn tại
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
            
            // Xóa từ database
            await HinhSanPham.delete(imageId);

            res.json({ success: true, message: 'Xóa hình ảnh thành công' });
        } catch (error) {
            console.error('Delete image error:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi xóa hình ảnh' });
        }
    }

    // Sắp xếp thứ tự hình ảnh
    async sapXepThuTu(req, res) {
        try {
            const { imageOrders } = req.body;
            
            // Cập nhật thứ tự trong database
            await HinhSanPham.updateOrder(imageOrders);

            res.json({ success: true, message: 'Sắp xếp thứ tự thành công' });
        } catch (error) {
            console.error('Sort images error:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi sắp xếp hình ảnh' });
        }
    }

    // Thay thế hình ảnh
    async thayTheHinhAnh(req, res) {
        try {
            const imageId = req.params.id;
            const { ten_hinh, keep_order, keep_as_main } = req.body;
            
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Vui lòng chọn hình ảnh mới' 
                });
            }

            // Lấy thông tin hình ảnh cũ
            const oldImage = await HinhSanPham.getById(imageId);
            
            if (!oldImage) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Không tìm thấy hình ảnh' 
                });
            }

            const newFile = req.files[0];
            const newImagePath = `/uploads/products/${newFile.filename}`;
            
            // Cập nhật thông tin hình ảnh trong database
            await HinhSanPham.update(imageId, {
                san_pham_id: oldImage.san_pham_id,
                ten_hinh: ten_hinh || newFile.originalname,
                la_hinh_chinh: keep_as_main === 'true' ? oldImage.la_hinh_chinh : oldImage.la_hinh_chinh,
                thu_tu_hien_thi: keep_order === 'true' ? oldImage.thu_tu_hien_thi : oldImage.thu_tu_hien_thi
            });

            // Cập nhật đường dẫn hình ảnh mới
            await HinhSanPham.updateImagePath(imageId, newImagePath);

            // Xóa file cũ
            const oldImagePath = path.join(__dirname, '../../public', oldImage.duong_dan_hinh);
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }

            res.json({ 
                success: true, 
                message: 'Thay thế hình ảnh thành công',
                newImagePath 
            });
        } catch (error) {
            console.error('Replace image error:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi thay thế hình ảnh: ' + error.message 
            });
        }
    }
}

// Export cả instance và class
const adminHinhAnhControllerInstance = new AdminHinhAnhController();
module.exports = adminHinhAnhControllerInstance;
module.exports.AdminHinhAnhController = AdminHinhAnhController;