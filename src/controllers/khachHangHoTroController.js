const HoTro = require('../models/HoTro');

class KhachHangHoTroController {
    // Hiển thị form gửi yêu cầu hỗ trợ
    async showForm(req, res) {
        try {
            res.render('khach_hang/ho_tro/tao_moi', {
                title: 'Gửi yêu cầu hỗ trợ',
                layout: 'layouts/khach_hang_dashboard',
                supportTypes: HoTro.SUPPORT_TYPES
            });
        } catch (error) {
            console.error('Support form error:', error);
            res.render('khach_hang/ho_tro/tao_moi', {
                title: 'Gửi yêu cầu hỗ trợ',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi tải form'
            });
        }
    }

    // Xử lý gửi yêu cầu hỗ trợ
    async create(req, res) {
        try {
            const { tieu_de, noi_dung, loai_ho_tro } = req.body;
            const nguoi_dung_id = req.user.id;

            // Validate dữ liệu
            if (!tieu_de || !noi_dung || !loai_ho_tro) {
                return res.render('khach_hang/ho_tro/tao_moi', {
                    title: 'Gửi yêu cầu hỗ trợ',
                    layout: 'layouts/khach_hang_dashboard',
                    supportTypes: HoTro.SUPPORT_TYPES,
                    error: 'Vui lòng điền đầy đủ thông tin',
                    formData: req.body
                });
            }

            if (tieu_de.length > 200) {
                return res.render('khach_hang/ho_tro/tao_moi', {
                    title: 'Gửi yêu cầu hỗ trợ',
                    layout: 'layouts/khach_hang_dashboard',
                    supportTypes: HoTro.SUPPORT_TYPES,
                    error: 'Tiêu đề không được vượt quá 200 ký tự',
                    formData: req.body
                });
            }

            if (noi_dung.length > 2000) {
                return res.render('khach_hang/ho_tro/tao_moi', {
                    title: 'Gửi yêu cầu hỗ trợ',
                    layout: 'layouts/khach_hang_dashboard',
                    supportTypes: HoTro.SUPPORT_TYPES,
                    error: 'Nội dung không được vượt quá 2000 ký tự',
                    formData: req.body
                });
            }

            // Tạo yêu cầu hỗ trợ
            const supportId = await HoTro.create({
                nguoi_dung_id,
                tieu_de,
                noi_dung,
                loai_ho_tro: parseInt(loai_ho_tro)
            });

            // Chuyển hướng với thông báo thành công
            req.session.flashMessage = {
                type: 'success',
                message: 'Gửi yêu cầu hỗ trợ thành công. Chúng tôi sẽ phản hồi trong thời gian sớm nhất.'
            };
            res.redirect('/khach_hang/ho_tro/danh_sach');

        } catch (error) {
            console.error('Create support request error:', error);
            res.render('khach_hang/ho_tro/tao_moi', {
                title: 'Gửi yêu cầu hỗ trợ',
                layout: 'layouts/khach_hang_dashboard',
                supportTypes: HoTro.SUPPORT_TYPES,
                error: 'Đã xảy ra lỗi khi gửi yêu cầu hỗ trợ',
                formData: req.body
            });
        }
    }

    // Hiển thị danh sách yêu cầu hỗ trợ của khách hàng
    async danhSach(req, res) {
        try {
            const userId = req.user.id;
            const supports = await HoTro.getByUserId(userId);

            res.render('khach_hang/ho_tro/danh_sach', {
                title: 'Yêu cầu hỗ trợ của tôi',
                layout: 'layouts/khach_hang_dashboard',
                supports,
                supportTypes: HoTro.SUPPORT_TYPES,
                statusTypes: HoTro.STATUS_TYPES
            });
        } catch (error) {
            console.error('Support list error:', error);
            res.render('khach_hang/ho_tro/danh_sach', {
                title: 'Yêu cầu hỗ trợ của tôi',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi tải danh sách yêu cầu hỗ trợ',
                supports: []
            });
        }
    }

    // Hiển thị chi tiết yêu cầu hỗ trợ - CẬP NHẬT
    async chiTiet(req, res) {
        try {
            const supportId = req.params.id;
            const userId = req.user.id;

            console.log('Loading support detail for ID:', supportId, 'User:', userId); // Debug log

            const support = await HoTro.getByIdAndUser(supportId, userId);

            if (!support) {
                return res.status(404).render('khach_hang/error', {
                    title: 'Không tìm thấy',
                    layout: 'layouts/khach_hang_dashboard',
                    error: 'Không tìm thấy yêu cầu hỗ trợ'
                });
            }

            // Debug log để kiểm tra dữ liệu
            console.log('Support data:', {
                id: support.id,
                trang_thai: support.trang_thai,
                phan_hoi_nhan_vien: support.phan_hoi_nhan_vien ? 'Có phản hồi' : 'Chưa có phản hồi',
                ngay_xu_ly: support.ngay_xu_ly
            });

            res.render('khach_hang/ho_tro/chi_tiet', {
                title: `Chi tiết yêu cầu hỗ trợ #${support.id}`,
                layout: 'layouts/khach_hang_dashboard',
                support,
                success: req.query.success || null,
                error: req.query.error || null
            });
        } catch (error) {
            console.error('Support detail error:', error);
            res.render('khach_hang/ho_tro/chi_tiet', {
                title: 'Chi tiết yêu cầu hỗ trợ',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi tải chi tiết yêu cầu hỗ trợ',
                support: null
            });
        }
    }

    // Đánh giá chất lượng hỗ trợ - THÊM MỚI
    async danhGiaHoTro(req, res) {
        try {
            const supportId = req.params.id;
            const userId = req.user.id;
            const { rating, comment } = req.body;

            // Validate input
            if (!rating || rating < 1 || rating > 5) {
                return res.json({
                    success: false,
                    message: 'Đánh giá không hợp lệ'
                });
            }

            // Kiểm tra quyền đánh giá
            const support = await HoTro.getByIdAndUser(supportId, userId);
            if (!support) {
                return res.json({
                    success: false,
                    message: 'Không tìm thấy yêu cầu hỗ trợ'
                });
            }

            if (support.trang_thai < 3) {
                return res.json({
                    success: false,
                    message: 'Chỉ có thể đánh giá sau khi nhận được phản hồi'
                });
            }

            // Lưu đánh giá
            await HoTro.addRating(supportId, parseInt(rating), comment || null);

            res.json({
                success: true,
                message: 'Cảm ơn bạn đã đánh giá chất lượng hỗ trợ!'
            });

        } catch (error) {
            console.error('Rating support error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi gửi đánh giá'
            });
        }
    }
}

module.exports = new KhachHangHoTroController();