const KhuyenMai = require('../models/KhuyenMai');
const BienTheSanPham = require('../models/BienTheSanPham');
const HinhSanPham = require('../models/HinhSanPham');

class AdminKhuyenMaiController {
    // Hiển thị danh sách khuyến mãi
    async danhSach(req, res) {
        try {
            const promotions = await KhuyenMai.getAll();
            const now = new Date();
            
            // Thêm trạng thái cho mỗi khuyến mãi
            promotions.forEach(p => {
                const startDate = new Date(p.ngay_bat_dau);
                const endDate = new Date(p.ngay_ket_thuc);
                
                if (p.trang_thai === 0) {
                    p.statusText = 'Đã xóa';
                    p.statusClass = 'secondary';
                } else if (now < startDate) {
                    p.statusText = 'Sắp diễn ra';
                    p.statusClass = 'info';
                } else if (now > endDate) {
                    p.statusText = 'Đã kết thúc';
                    p.statusClass = 'danger';
                } else {
                    p.statusText = 'Đang hoạt động';
                    p.statusClass = 'success';
                }
            });

            res.render('admin/khuyen_mai/danh_sach', {
                title: 'Quản lý Khuyến mãi',
                layout: 'layouts/admin',
                promotions,
                success: req.query.success || '',
                error: req.query.error || ''
            });
        } catch (error) {
            console.error(error);
            res.redirect('/admin/dashboard?error=' + encodeURIComponent('Không thể tải danh sách khuyến mãi.'));
        }
    }

    // Hiển thị form thêm mới
    async showThemMoi(req, res) {
        try {
            const variants = await BienTheSanPham.getAllWithProductInfo();
            
            // Lấy hình ảnh chính cho mỗi sản phẩm
            const productIds = variants.map(v => v.san_pham_id).filter(id => id);
            const mainImages = await HinhSanPham.getMainImagesForProducts(productIds);
            
            // Tạo map hình ảnh theo san_pham_id
            const imageMap = {};
            mainImages.forEach(img => {
                imageMap[img.san_pham_id] = img.duong_dan_hinh;
            });
            
            // Gán hình ảnh chính cho mỗi variant
            variants.forEach(variant => {
                variant.hinh_anh_chinh = imageMap[variant.san_pham_id] || null;
            });
            
            res.render('admin/khuyen_mai/them_moi', {
                title: 'Thêm Khuyến mãi mới',
                layout: 'layouts/admin',
                variants,
                error: req.query.error || ''
            });
        } catch (error) {
            console.error(error);
            res.render('admin/khuyen_mai/them_moi', {
                title: 'Thêm Khuyến mãi mới',
                layout: 'layouts/admin',
                variants: [],
                error: 'Không thể tải danh sách sản phẩm'
            });
        }
    }

    // Xử lý thêm mới khuyến mãi
    async themMoi(req, res) {
        try {
            console.log('Full request body:', req.body);
            console.log('san_pham_ids type:', typeof req.body.san_pham_ids);
            console.log('san_pham_ids value:', req.body.san_pham_ids);
            
            // Validate dữ liệu đầu vào
            const { ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc } = req.body;
            
            if (!ten_khuyen_mai || !gia_tri_giam || !ngay_bat_dau || !ngay_ket_thuc) {
                return res.redirect('/admin/khuyen_mai/them_moi?error=' + encodeURIComponent('Vui lòng điền đầy đủ thông tin bắt buộc.'));
            }
            
            if (new Date(ngay_ket_thuc) <= new Date(ngay_bat_dau)) {
                return res.redirect('/admin/khuyen_mai/them_moi?error=' + encodeURIComponent('Ngày kết thúc phải sau ngày bắt đầu.'));
            }
            
            await KhuyenMai.create(req.body);
            res.redirect('/admin/khuyen_mai/danh_sach?success=' + encodeURIComponent('Thêm khuyến mãi thành công!'));
        } catch (error) {
            console.error('Error creating promotion:', error);
            res.redirect('/admin/khuyen_mai/them_moi?error=' + encodeURIComponent('Thêm khuyến mãi thất bại: ' + error.message));
        }
    }

    // Hiển thị form chỉnh sửa
    async showChinhSua(req, res) {
        try {
            const promotion = await KhuyenMai.getById(req.params.id);
            const variants = await BienTheSanPham.getAllWithProductInfo();
            
            if (!promotion) {
                return res.redirect('/admin/khuyen_mai/danh_sach?error=' + encodeURIComponent('Không tìm thấy khuyến mãi.'));
            }
            
            // Lấy hình ảnh chính cho mỗi sản phẩm
            const productIds = variants.map(v => v.san_pham_id).filter(id => id);
            const mainImages = await HinhSanPham.getMainImagesForProducts(productIds);
            
            // Tạo map hình ảnh theo san_pham_id
            const imageMap = {};
            mainImages.forEach(img => {
                imageMap[img.san_pham_id] = img.duong_dan_hinh;
            });
            
            // Gán hình ảnh chính cho mỗi variant
            variants.forEach(variant => {
                variant.hinh_anh_chinh = imageMap[variant.san_pham_id] || null;
            });
            
            res.render('admin/khuyen_mai/chinh_sua', {
                title: 'Chỉnh sửa Khuyến mãi',
                layout: 'layouts/admin',
                promotion,
                variants,
                error: req.query.error || ''
            });
        } catch (error) {
            console.error(error);
            res.redirect('/admin/khuyen_mai/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi.'));
        }
    }

    // Xử lý chỉnh sửa khuyến mãi
    async chinhSua(req, res) {
        try {
            console.log('Update request body:', req.body);
            console.log('san_pham_ids type:', typeof req.body.san_pham_ids);
            console.log('san_pham_ids value:', req.body.san_pham_ids);
            
            await KhuyenMai.update(req.params.id, req.body);
            res.redirect('/admin/khuyen_mai/danh_sach?success=' + encodeURIComponent('Cập nhật khuyến mãi thành công!'));
        } catch (error) {
            console.error('Error updating promotion:', error);
            res.redirect(`/admin/khuyen_mai/chinh_sua/${req.params.id}?error=` + encodeURIComponent('Cập nhật khuyến mãi thất bại: ' + error.message));
        }
    }

    // Xử lý xóa khuyến mãi
    async xoa(req, res) {
        try {
            await KhuyenMai.delete(req.params.id);
            res.redirect('/admin/khuyen_mai/danh_sach?success=' + encodeURIComponent('Xóa khuyến mãi thành công!'));
        } catch (error) {
            console.error(error);
            res.redirect('/admin/khuyen_mai/danh_sach?error=' + encodeURIComponent('Xóa khuyến mãi thất bại.'));
        }
    }

    // Lấy chi tiết sản phẩm của khuyến mãi
    async getPromotionProducts(req, res) {
        try {
            const promotion = await KhuyenMai.getById(req.params.id);
            if (!promotion) {
                return res.json({ success: false, message: 'Không tìm thấy khuyến mãi' });
            }
            
            res.json({ 
                success: true, 
                promotion: promotion,
                products: promotion.san_pham_list || [] 
            });
        } catch (error) {
            console.error(error);
            res.json({ success: false, message: 'Có lỗi xảy ra' });
        }
    }
}

module.exports = new AdminKhuyenMaiController();