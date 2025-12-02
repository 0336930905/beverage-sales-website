const DanhMuc = require('../models/DanhMuc');

class AdminDanhMucController {
    // Hiển thị danh sách danh mục
    async danhSach(req, res) {
        try {
            const search = req.query.search || '';
            const showDeleted = req.query.deleted === 'true';
            
            let categories;
            if (showDeleted) {
                categories = await DanhMuc.getDeleted();
            } else if (search) {
                categories = await DanhMuc.search(search);
            } else {
                categories = await DanhMuc.getAll();
            }

            // Debug: Log dữ liệu để kiểm tra
            console.log('Categories data:', categories.map(cat => ({
                id: cat.id,
                ten_danh_muc: cat.ten_danh_muc,
                trang_thai: cat.trang_thai,
                trang_thai_type: typeof cat.trang_thai,
                trang_thai_raw: JSON.stringify(cat.trang_thai)
            })));

            const stats = await DanhMuc.getStatistics();

            res.render('admin/danh_muc/danh_sach', {
                title: 'Quản lý danh mục',
                layout: 'layouts/admin',
                categories,
                stats,
                search,
                showDeleted
            });
        } catch (error) {
            console.error('Category list error:', error);
            res.render('admin/danh_muc/danh_sach', {
                title: 'Quản lý danh mục',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải danh sách danh mục',
                categories: [],
                stats: {
                    tong_danh_muc: 0,
                    danh_muc_cha: 0,
                    danh_muc_con: 0,
                    danh_muc_da_xoa: 0
                },
                search: '',
                showDeleted: false
            });
        }
    }

    // Hiển thị form thêm danh mục
    async showThem(req, res) {
        try {
            res.render('admin/danh_muc/them', {
                title: 'Thêm danh mục mới',
                layout: 'layouts/admin'
            });
        } catch (error) {
            console.error('Show add category error:', error);
            res.render('admin/danh_muc/them', {
                title: 'Thêm danh mục mới',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải form'
            });
        }
    }

    // Xử lý thêm danh mục
    async them(req, res) {
        try {
            const { ten_danh_muc, mo_ta } = req.body;
            
            if (!ten_danh_muc || ten_danh_muc.trim().length === 0) {
                throw new Error('Tên danh mục không được để trống');
            }

            await DanhMuc.create({
                ten_danh_muc: ten_danh_muc.trim(),
                mo_ta: mo_ta ? mo_ta.trim() : ''
            });

            res.redirect('/admin/danh_muc/danh_sach?success=' + encodeURIComponent('Thêm danh mục thành công'));
        } catch (error) {
            console.error('Add category error:', error);
            
            res.render('admin/danh_muc/them', {
                title: 'Thêm danh mục mới',
                layout: 'layouts/admin',
                error: error.message || 'Đã xảy ra lỗi khi thêm danh mục',
                oldData: req.body
            });
        }
    }

    // Hiển thị form sửa danh mục
    async showSua(req, res) {
        try {
            const categoryId = req.params.id;
            const category = await DanhMuc.getById(categoryId);
            
            if (!category) {
                return res.redirect('/admin/danh_muc/danh_sach?error=' + encodeURIComponent('Không tìm thấy danh mục'));
            }
            
            res.render('admin/danh_muc/sua', {
                title: 'Sửa danh mục',
                layout: 'layouts/admin',
                category
            });
        } catch (error) {
            console.error('Show edit category error:', error);
            res.redirect('/admin/danh_muc/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải thông tin danh mục'));
        }
    }

    // Xử lý sửa danh mục
    async sua(req, res) {
        try {
            const categoryId = req.params.id;
            const { ten_danh_muc, mo_ta } = req.body;

            if (!ten_danh_muc || ten_danh_muc.trim().length === 0) {
                throw new Error('Tên danh mục không được để trống');
            }

            await DanhMuc.update(categoryId, {
                ten_danh_muc: ten_danh_muc.trim(),
                mo_ta: mo_ta ? mo_ta.trim() : ''
            });

            res.redirect('/admin/danh_muc/danh_sach?success=' + encodeURIComponent('Cập nhật danh mục thành công'));
        } catch (error) {
            console.error('Update category error:', error);
            res.redirect('/admin/danh_muc/sua/' + req.params.id + '?error=' + encodeURIComponent(error.message || 'Đã xảy ra lỗi khi cập nhật danh mục'));
        }
    }

    // Xóa danh mục
    async xoa(req, res) {
        try {
            const categoryId = req.params.id;
            await DanhMuc.delete(categoryId);
            
            res.json({ 
                success: true, 
                message: 'Xóa danh mục thành công' 
            });
        } catch (error) {
            console.error('Delete category error:', error);
            res.json({ 
                success: false, 
                message: error.message || 'Đã xảy ra lỗi khi xóa danh mục' 
            });
        }
    }

    // Khôi phục danh mục
    async khoiPhuc(req, res) {
        try {
            const categoryId = req.params.id;
            await DanhMuc.restore(categoryId);
            
            res.json({ 
                success: true, 
                message: 'Khôi phục danh mục thành công' 
            });
        } catch (error) {
            console.error('Restore category error:', error);
            res.json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi khôi phục danh mục' 
            });
        }
    }

    // Chi tiết danh mục
    async chiTiet(req, res) {
        try {
            const categoryId = req.params.id;
            const category = await DanhMuc.getById(categoryId);
            
            if (!category) {
                return res.redirect('/admin/danh_muc/danh_sach?error=' + encodeURIComponent('Không tìm thấy danh mục'));
            }

            res.render('admin/danh_muc/chi_tiet', {
                title: 'Chi tiết danh mục',
                layout: 'layouts/admin',
                category
            });
        } catch (error) {
            console.error('Category detail error:', error);
            res.redirect('/admin/danh_muc/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải chi tiết danh mục'));
        }
    }

    // Sắp xếp danh mục
    async sapXep(req, res) {
        try {
            const { categoryOrders } = req.body;
            await DanhMuc.updateOrder(categoryOrders);
            
            res.json({ 
                success: true, 
                message: 'Sắp xếp thành công' 
            });
        } catch (error) {
            console.error('Sort categories error:', error);
            res.json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi sắp xếp danh mục' 
            });
        }
    }
}

module.exports = new AdminDanhMucController();