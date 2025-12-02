const DonHang = require('../models/DonHang');
const ChiTietDonHang = require('../models/ChiTietDonHang');
const HoTro = require('../models/HoTro');
const NguoiDung = require('../models/NguoiDung');
const DanhGia = require('../models/DanhGia'); // THÊM

class NhanVienController {
    // Dashboard với thống kê
    async showDashboard(req, res) {
        try {
            // Lấy thống kê đơn hàng
            const allOrders = await DonHang.getAll();
            
            const orderStats = {
                new: allOrders.filter(order => order.trang_thai_don_hang === 1).length,
                processing: allOrders.filter(order => order.trang_thai_don_hang === 2).length,
                shipping: allOrders.filter(order => order.trang_thai_don_hang === 3).length,
                completed: allOrders.filter(order => order.trang_thai_don_hang === 4).length,
                cancelled: allOrders.filter(order => order.trang_thai_don_hang === 5).length
            };
            
            // Lấy đơn hàng cần xử lý (trạng thái 1 và 2)
            const recentOrders = allOrders
                .filter(order => order.trang_thai_don_hang === 1 || order.trang_thai_don_hang === 2)
                .slice(0, 10);
            
            res.render('nhan_vien/dashboard', {
                title: 'Dashboard Nhân viên',
                layout: 'layouts/nhan_vien',
                orderStats,
                recentOrders
            });
        } catch (error) {
            console.error('Dashboard error:', error);
            res.render('nhan_vien/dashboard', {
                title: 'Dashboard Nhân viên',
                layout: 'layouts/nhan_vien',
                orderStats: { new: 0, processing: 0, shipping: 0, completed: 0, cancelled: 0 },
                recentOrders: []
            });
        }
    }

    // Danh sách đơn hàng
    async showDonHang(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = 20;
            const offset = (page - 1) * limit;
            const status = req.query.status ? parseInt(req.query.status) : null;
            const dateFrom = req.query.dateFrom;
            const dateTo = req.query.dateTo;
            
            console.log('Filter params:', { status, dateFrom, dateTo, page });
            
            let orders = await DonHang.getAll();
            console.log('Total orders before filtering:', orders.length);
            
            // Filter by status if provided
            if (status !== null) {
                orders = orders.filter(order => order.trang_thai_don_hang === status);
                console.log('Orders after status filter:', orders.length);
            }
            
            // Filter by date range if provided
            if (dateFrom && dateTo) {
                console.log('Applying date filter:', { dateFrom, dateTo });
                
                // Parse dates properly
                const fromDate = new Date(dateFrom + 'T00:00:00.000Z');
                const toDate = new Date(dateTo + 'T23:59:59.999Z');
                
                console.log('Parsed dates:', { fromDate, toDate });
                
                const beforeFilter = orders.length;
                orders = orders.filter(order => {
                    const orderDate = new Date(order.ngay_dat_hang);
                    const isInRange = orderDate >= fromDate && orderDate <= toDate;
                    
                    // Debug each order
                    if (beforeFilter <= 10) { // Only log first 10 for debugging
                        console.log(`Order ${order.id}: ${order.ngay_dat_hang} -> ${orderDate.toISOString()} | In range: ${isInRange}`);
                    }
                    
                    return isInRange;
                });
                
                console.log('Orders after date filter:', orders.length);
            }
            
            const totalOrders = orders.length;
            const totalPages = Math.ceil(totalOrders / limit);
            
            // Phân trang
            orders = orders.slice(offset, offset + limit);
            
            // Thêm thông tin trạng thái readable
            orders.forEach(order => {
                order.trang_thai_text = DonHang.getStatusText(order.trang_thai_don_hang);
                order.trang_thai_class = DonHang.getStatusClass(order.trang_thai_don_hang);
            });

            res.render('nhan_vien/don_hang/danh_sach', {
                title: 'Quản lý Đơn hàng',
                layout: 'layouts/nhan_vien',
                orders,
                currentPage: page,
                totalPages,
                totalOrders,
                currentStatus: status,
                dateFrom: dateFrom || null,
                dateTo: dateTo || null,
                user: req.user,
                success: req.query.success || null,
                error: req.query.error || null
            });
        } catch (error) {
            console.error('Error loading orders:', error);
            res.render('nhan_vien/don_hang/danh_sach', {
                title: 'Quản lý Đơn hàng',
                layout: 'layouts/nhan_vien',
                orders: [],
                currentPage: 1,
                totalPages: 0,
                totalOrders: 0,
                currentStatus: null,
                dateFrom: null,
                dateTo: null,
                error: 'Đã xảy ra lỗi khi tải danh sách đơn hàng',
                user: req.user
            });
        }
    }

    // Hiển thị chi tiết đơn hàng
    async showChiTietDonHang(req, res) {
        try {
            const orderId = req.params.id;
            
            // Lấy thông tin đơn hàng
            const order = await DonHang.getById(orderId);
            if (!order) {
                return res.redirect('/nhan_vien/don_hang?error=' + encodeURIComponent('Không tìm thấy đơn hàng'));
            }
            
            // Lấy chi tiết đơn hàng
            const orderDetails = await ChiTietDonHang.getByOrderId(orderId);
            
            // Thêm thông tin trạng thái readable
            order.trang_thai_text = DonHang.getStatusText(order.trang_thai_don_hang);
            order.trang_thai_class = DonHang.getStatusClass(order.trang_thai_don_hang);
            
            res.render('nhan_vien/don_hang/chi_tiet', {
                title: `Chi tiết Đơn hàng #${order.ma_don_hang}`,
                layout: 'layouts/nhan_vien',
                order,
                orderDetails,
                user: req.user,
                success: req.query.success || null,
                error: req.query.error || null
            });
        } catch (error) {
            console.error('Error loading order details:', error);
            res.redirect('/nhan_vien/don_hang?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải chi tiết đơn hàng'));
        }
    }

    // Cập nhật trạng thái đơn hàng
    async capNhatTrangThaiDonHang(req, res) {
        try {
            const orderId = req.params.id;
            const { trang_thai_don_hang, ly_do_huy } = req.body;
            const staffId = req.user.id; // ID nhân viên thực hiện
            
            // Kiểm tra đơn hàng tồn tại
            const order = await DonHang.getById(orderId);
            if (!order) {
                return res.json({
                    success: false,
                    message: 'Không tìm thấy đơn hàng'
                });
            }
            
            // Validate trạng thái
            const validStatuses = [1, 2, 3, 4, 5]; // Chờ xử lý, Đã xác nhận, Đang giao, Hoàn thành, Đã hủy
            if (!validStatuses.includes(parseInt(trang_thai_don_hang))) {
                return res.json({
                    success: false,
                    message: 'Trạng thái đơn hàng không hợp lệ'
                });
            }

            // Cập nhật trạng thái với xử lý kho hàng
            const result = await DonHang.updateStatusWithInventory(
                orderId, 
                trang_thai_don_hang, 
                staffId,
                ly_do_huy
            );
            
            res.json({
                success: true,
                message: 'Cập nhật trạng thái đơn hàng thành công',
                data: result
            });
            
        } catch (error) {
            console.error('Error updating order status:', error);
            res.json({
                success: false,
                message: error.message || 'Đã xảy ra lỗi khi cập nhật trạng thái đơn hàng'
            });
        }
    }

    // Hiển thị danh sách yêu cầu hỗ trợ
    async showHoTro(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = 20;
            const offset = (page - 1) * limit;
            const search = req.query.search || '';
            const status = req.query.status || '';
            const type = req.query.type || '';

            console.log('Support request params:', { page, limit, offset, search, status, type });

            let hoTroList = [];
            let totalRequests = 0;
            let statistics = {};

            try {
                // Lấy thống kê
                statistics = await HoTro.getStatistics();
                
                // Lấy danh sách với filter - SỬA: Gọi trực tiếp từ HoTro model
                hoTroList = await HoTro.getFiltered(
                    status || null, 
                    type || null, 
                    search || null,
                    limit, 
                    offset
                );
                
                totalRequests = await HoTro.countFiltered(
                    status || null, 
                    type || null, 
                    search || null
                );

                console.log('Support data loaded:', { 
                    hoTroCount: hoTroList.length, 
                    totalRequests, 
                    statistics 
                });

            } catch (dbError) {
                console.error('Database error in showHoTro:', dbError);
                statistics = {
                    total: 0,
                    new_requests: 0,
                    processing: 0,
                    resolved: 0,
                    closed: 0,
                    complaints: 0,
                    suggestions: 0,
                    inquiries: 0
                };
                hoTroList = [];
                totalRequests = 0;
            }

            const totalPages = Math.ceil(totalRequests / limit);

            res.render('nhan_vien/ho_tro/danh_sach', {
                title: 'Quản lý Hỗ trợ Khách hàng',
                layout: 'layouts/nhan_vien',
                hoTroList,
                statistics,
                currentPage: page,
                totalPages,
                totalRequests,
                search,
                status,
                type,
                supportTypes: HoTro.SUPPORT_TYPES,
                statusTypes: HoTro.STATUS_TYPES,
                user: req.user,
                success: req.query.success || null,
                error: req.query.error || null
            });

        } catch (error) {
            console.error('Error loading support requests:', error);
            res.render('nhan_vien/ho_tro/danh_sach', {
                title: 'Quản lý Hỗ trợ Khách hàng',
                layout: 'layouts/nhan_vien',
                hoTroList: [],
                statistics: {
                    total: 0,
                    new_requests: 0,
                    processing: 0,
                    resolved: 0,
                    closed: 0,
                    complaints: 0,
                    suggestions: 0,
                    inquiries: 0
                },
                currentPage: 1,
                totalPages: 0,
                totalRequests: 0,
                search: '',
                status: '',
                type: '',
                supportTypes: HoTro.SUPPORT_TYPES,
                statusTypes: HoTro.STATUS_TYPES,
                user: req.user,
                error: 'Đã xảy ra lỗi khi tải danh sách hỗ trợ'
            });
        }
    }

    // API: Lấy danh sách nhân viên - THÊM
    async apiGetStaffList(req, res) {
        try {
            const staffList = await NhanVienController.getStaffList();
            res.json({
                success: true,
                data: staffList
            });
        } catch (error) {
            console.error('Error getting staff list:', error);
            res.json({
                success: false,
                message: 'Lỗi khi lấy danh sách nhân viên'
            });
        }
    }

    // Hiển thị chi tiết yêu cầu hỗ trợ - SỬA LỖI
    async showChiTietHoTro(req, res) {
        try {
            const supportId = req.params.id;
            const supportRequest = await HoTro.getById(supportId);

            if (!supportRequest) {
                return res.redirect('/nhan_vien/ho_tro?error=' + 
                    encodeURIComponent('Không tìm thấy yêu cầu hỗ trợ'));
            }

            // Lấy danh sách nhân viên để assign - SỬA: Gọi static method
            const staffList = await NhanVienController.getStaffList();

            res.render('nhan_vien/ho_tro/chi_tiet', {
                title: 'Chi tiết Yêu cầu Hỗ trợ',
                layout: 'layouts/nhan_vien',
                supportRequest,
                staffList,
                supportTypes: HoTro.SUPPORT_TYPES,
                statusTypes: HoTro.STATUS_TYPES,
                user: req.user,
                success: req.query.success || null,
                error: req.query.error || null
            });
        } catch (error) {
            console.error('Error loading support details:', error);
            res.redirect('/nhan_vien/ho_tro?error=' + 
                encodeURIComponent('Đã xảy ra lỗi khi tải chi tiết yêu cầu hỗ trợ'));
        }
    }

    // Cập nhật trạng thái yêu cầu hỗ trợ
    async capNhatTrangThaiHoTro(req, res) {
        try {
            const supportId = req.params.id;
            const { trang_thai, nguoi_xu_ly_id, ghi_chu, phan_hoi } = req.body;

            // Validate input
            if (!trang_thai || ![1, 2, 3, 4].includes(parseInt(trang_thai))) {
                return res.json({
                    success: false,
                    message: 'Trạng thái không hợp lệ'
                });
            }

            // Cập nhật trạng thái
            const assignStaffId = nguoi_xu_ly_id || req.user.id;
            
            if (phan_hoi && phan_hoi.trim()) {
                // Nếu có phản hồi, cập nhật với phản hồi
                await HoTro.updateStatus(supportId, parseInt(trang_thai), assignStaffId, phan_hoi);
            } else {
                // Cập nhật thông thường
                await HoTro.updateStatus(supportId, parseInt(trang_thai), assignStaffId);
            }

            res.json({
                success: true,
                message: 'Cập nhật trạng thái thành công'
            });
        } catch (error) {
            console.error('Error updating support status:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi cập nhật trạng thái'
            });
        }
    }

    // Phản hồi yêu cầu hỗ trợ
    async phanHoiHoTro(req, res) {
        try {
            const supportId = req.params.id;
            const { phan_hoi } = req.body;

            if (!phan_hoi || !phan_hoi.trim()) {
                return res.json({
                    success: false,
                    message: 'Vui lòng nhập nội dung phản hồi'
                });
            }

            // Cập nhật phản hồi và chuyển trạng thái thành "Đã xử lý"
            await HoTro.updateResponse(supportId, req.user.id, phan_hoi.trim());

            res.json({
                success: true,
                message: 'Phản hồi thành công'
            });
        } catch (error) {
            console.error('Error responding to support:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi phản hồi'
            });
        }
    }

    // Lấy danh sách nhân viên - SỬA: Chuyển thành static method
    static async getStaffList() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT id, ho_ten, email 
                FROM nguoi_dung 
                WHERE loai_nguoi_dung IN (1, 2) AND trang_thai = 1
                ORDER BY ho_ten
            `;
            
            require('../config/database').query(query, (err, results) => {
                if (err) {
                    console.error('Error getting staff list:', err);
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }

    // Thêm ghi chú cho yêu cầu hỗ trợ (tùy chọn)
    async addSupportNote(supportId, staffId, note) {
        return new Promise((resolve, reject) => {
            // Nếu có bảng ghi chú riêng, có thể implement ở đây
            // Hiện tại chỉ return success
            resolve(true);
        });
    }

    // API: Lấy thống kê nhanh
    async apiGetSupportStatistics(req, res) {
        try {
            const statistics = await HoTro.getStatistics();
            res.json({
                success: true,
                data: statistics
            });
        } catch (error) {
            console.error('Error getting support statistics:', error);
            res.json({
                success: false,
                message: 'Lỗi khi lấy thống kê'
            });
        }
    }

    // Xử lý nhanh - Đánh dấu đã xử lý
    async xuLyNhanhHoTro(req, res) {
        try {
            const supportId = req.params.id;
            
            // Cập nhật trạng thái thành "Đã xử lý" và assign cho user hiện tại
            await HoTro.updateStatus(supportId, 3, req.user.id);

            res.json({
                success: true,
                message: 'Đã đánh dấu đã xử lý thành công'
            });
        } catch (error) {
            console.error('Error quick processing support:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi xử lý'
            });
        }
    }

    // Phân công xử lý
    async phanCongHoTro(req, res) {
        try {
            const supportId = req.params.id;
            const { nguoi_xu_ly_id } = req.body;

            if (!nguoi_xu_ly_id) {
                return res.json({
                    success: false,
                    message: 'Vui lòng chọn nhân viên xử lý'
                });
            }

            // Cập nhật trạng thái thành "Đang xử lý" và assign
            await HoTro.updateStatus(supportId, 2, nguoi_xu_ly_id);

            res.json({
                success: true,
                message: 'Phân công xử lý thành công'
            });
        } catch (error) {
            console.error('Error assigning support:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi phân công'
            });
        }
    }

    // Dashboard cho hỗ trợ
    async showHoTroDashboard(req, res) {
        try {
            const statistics = await HoTro.getStatistics();
            
            // Lấy yêu cầu mới nhất
            const recentRequests = await HoTro.getAll(10, 0);
            
            // Lấy yêu cầu cần xử lý gấp (mới và quá hạn)
            const urgentRequests = await NhanVienController.getUrgentRequests();

            res.render('nhan_vien/ho_tro/dashboard', {
                title: 'Dashboard Hỗ trợ Khách hàng',
                statistics,
                recentRequests,
                urgentRequests,
                supportTypes: HoTro.SUPPORT_TYPES,
                statusTypes: HoTro.STATUS_TYPES
            });
        } catch (error) {
            console.error('Error loading support dashboard:', error);
            res.render('nhan_vien/ho_tro/dashboard', {
                title: 'Dashboard Hỗ trợ Khách hàng',
                statistics: {},
                recentRequests: [],
                urgentRequests: [],
                supportTypes: HoTro.SUPPORT_TYPES,
                statusTypes: HoTro.STATUS_TYPES,
                error: 'Đã xảy ra lỗi khi tải dashboard'
            });
        }
    }

    // Lấy yêu cầu cần xử lý gấp - SỬA: Chuyển thành static method
    static async getUrgentRequests() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       DATEDIFF(NOW(), ht.ngay_tao) as days_old
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                WHERE ht.trang_thai IN (1, 2) 
                  AND (ht.loai_ho_tro = 1 OR DATEDIFF(NOW(), ht.ngay_tao) > 2)
                ORDER BY ht.loai_ho_tro ASC, ht.ngay_tao ASC
                LIMIT 10
            `;
            
            require('../config/database').query(query, (err, results) => {
                if (err) {
                    reject(err);
                } else {
                    const processedResults = results.map(item => ({
                        ...item,
                        loai_ho_tro_text: HoTro.SUPPORT_TYPES[item.loai_ho_tro],
                        trang_thai_text: HoTro.STATUS_TYPES[item.trang_thai],
                        trang_thai_class: HoTro.STATUS_CLASSES[item.trang_thai],
                        is_urgent: item.loai_ho_tro === 1 || item.days_old > 2
                    }));
                    resolve(processedResults);
                }
            });
        });
    }

    // QUẢN LÝ ĐÁNH GIÁ - THÊM MỚI

    // Hiển thị danh sách đánh giá - CẬP NHẬT DEBUG
    async showDanhGia(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = 20;
            const offset = (page - 1) * limit;
            const search = req.query.search || '';
            const rating = req.query.rating || '';
            const status = req.query.status || '';

            console.log('Review request params:', { page, limit, offset, search, rating, status });

            let reviews = [];
            let totalReviews = 0;
            let reviewStats = {};

            try {
                // Lấy thống kê đánh giá
                reviewStats = await DanhGia.getReviewStatistics();
                
                // Lấy danh sách đánh giá với filter
                const reviewData = await DanhGia.getFilteredReviews(
                    search || null,
                    rating || null,
                    status !== '' ? parseInt(status) : null,
                    limit,
                    offset
                );
                
                reviews = reviewData.reviews;
                totalReviews = reviewData.total;

                // SỬA: Debug log để kiểm tra dữ liệu
                console.log('Review data loaded:');
                reviews.forEach((review, index) => {
                    console.log(`Review ${index + 1}:`, {
                        id: review.id,
                        trang_thai: review.trang_thai,
                        trang_thai_type: typeof review.trang_thai,
                        ten_san_pham: review.ten_san_pham
                    });
                });

            } catch (dbError) {
                console.error('Database error in showDanhGia:', dbError);
                reviewStats = {
                    total: 0,
                    avg_rating: 0,
                    active: 0,
                    inactive: 0,
                    five_star: 0,
                    four_star: 0,
                    three_star: 0,
                    two_star: 0,
                    one_star: 0
                };
                reviews = [];
                totalReviews = 0;
            }

            const totalPages = Math.ceil(totalReviews / limit);

            res.render('nhan_vien/danh_gia/danh_sach', {
                title: 'Quản lý Đánh giá & Bình luận',
                layout: 'layouts/nhan_vien',
                reviews,
                reviewStats,
                currentPage: page,
                totalPages,
                totalReviews,
                search,
                rating,
                status,
                user: req.user,
                success: req.query.success || null,
                error: req.query.error || null
            });

        } catch (error) {
            console.error('Error loading reviews:', error);
            res.render('nhan_vien/danh_gia/danh_sach', {
                title: 'Quản lý Đánh giá & Bình luận',
                layout: 'layouts/nhan_vien',
                reviews: [],
                reviewStats: {
                    total: 0,
                    avg_rating: 0,
                    active: 0,
                    inactive: 0,
                    five_star: 0,
                    four_star: 0,
                    three_star: 0,
                    two_star: 0,
                    one_star: 0
                },
                currentPage: 1,
                totalPages: 0,
                totalReviews: 0,
                search: '',
                rating: '',
                status: '',
                user: req.user,
                error: 'Đã xảy ra lỗi khi tải danh sách đánh giá'
            });
        }
    }

    // Hiển thị chi tiết đánh giá - CẬP NHẬT
    async showChiTietDanhGia(req, res) {
        try {
            const reviewId = req.params.id;
            const review = await DanhGia.getDetailById(reviewId);

            if (!review) {
                return res.redirect('/nhan_vien/danh_gia?error=' + 
                    encodeURIComponent('Không tìm thấy đánh giá'));
            }

            res.render('nhan_vien/danh_gia/chi_tiet', {
                title: 'Chi tiết Đánh giá',
                layout: 'layouts/nhan_vien',
                review,
                user: req.user,
                success: req.query.success || null,
                error: req.query.error || null
            });
        } catch (error) {
            console.error('Error loading review details:', error);
            res.redirect('/nhan_vien/danh_gia?error=' + 
                encodeURIComponent('Đã xảy ra lỗi khi tải chi tiết đánh giá'));
        }
    }

    // Cập nhật trạng thái đánh giá - CẬP NHẬT
    async capNhatTrangThaiDanhGia(req, res) {
        try {
            const reviewId = req.params.id;
            const { trang_thai, ly_do } = req.body;

            console.log('Updating review status:', { 
                reviewId, 
                received_trang_thai: trang_thai,
                received_type: typeof trang_thai,
                parsed: parseInt(trang_thai)
            });

            // Validate input
            if (trang_thai === undefined || ![0, 1].includes(parseInt(trang_thai))) {
                return res.json({
                    success: false,
                    message: 'Trạng thái không hợp lệ'
                });
            }

            // Cập nhật trạng thái
            const success = await DanhGia.updateStatus(reviewId, parseInt(trang_thai), ly_do || null);

            if (success) {
                res.json({
                    success: true,
                    message: trang_thai == 1 ? 'Hiển thị đánh giá thành công' : 'Ẩn đánh giá thành công'
                });
            } else {
                res.json({
                    success: false,
                    message: 'Không tìm thấy đánh giá hoặc không có thay đổi'
                });
            }
        } catch (error) {
            console.error('Error updating review status:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi cập nhật trạng thái đánh giá'
            });
        }
    }

    // Xóa đánh giá - CẬP NHẬT
    async xoaDanhGia(req, res) {
        try {
            const reviewId = req.params.id;
            const { ly_do } = req.body;

            if (!ly_do || !ly_do.trim()) {
                return res.json({
                    success: false,
                    message: 'Vui lòng nhập lý do xóa đánh giá'
                });
            }

            // Soft delete đánh giá
            const success = await DanhGia.softDelete(reviewId, ly_do.trim(), req.user.id);

            if (success) {
                res.json({
                    success: true,
                    message: 'Xóa đánh giá thành công'
                });
            } else {
                res.json({
                    success: false,
                    message: 'Không tìm thấy đánh giá hoặc không có thay đổi'
                });
            }
        } catch (error) {
            console.error('Error deleting review:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi xóa đánh giá'
            });
        }
    }

    // API: Lấy thống kê đánh giá - CẬP NHẬT
    async apiGetReviewStatistics(req, res) {
        try {
            const statistics = await DanhGia.getReviewStatistics();
            res.json({
                success: true,
                data: statistics
            });
        } catch (error) {
            console.error('Error getting review statistics:', error);
            res.json({
                success: false,
                message: 'Lỗi khi lấy thống kê đánh giá'
            });
        }
    }

    // Loại bỏ các helper methods trùng lặp và sử dụng trực tiếp từ DanhGia model
    // ... existing methods ...
}

module.exports = new NhanVienController();