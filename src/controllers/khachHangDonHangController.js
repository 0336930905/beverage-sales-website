const DonHang = require('../models/DonHang');
const ChiTietDonHang = require('../models/ChiTietDonHang');
const DiaChi = require('../models/DiaChi');

class KhachHangDonHangController {
    // Danh sách đơn hàng của khách hàng
    async danhSach(req, res) {
        try {
            if (!req.user) {
                return res.redirect('/auth/login?message=' + encodeURIComponent('Vui lòng đăng nhập để xem đơn hàng'));
            }

            console.log('🔍 [KHÁCH HÀNG] Filter parameters:', req.query);

            // Phân trang
            const page = parseInt(req.query.page) || 1;
            const limit = 10;
            const offset = (page - 1) * limit;

            // Parse date filters
            let dateFrom = req.query.dateFrom;
            let dateTo = req.query.dateTo;
            
            console.log('📅 [KHÁCH HÀNG] Raw date filters:', { dateFrom, dateTo });

            // Validate and parse dates
            let startDate = null;
            let endDate = null;
            
            if (dateFrom) {
                try {
                    startDate = new Date(dateFrom + 'T00:00:00.000Z');
                    if (isNaN(startDate.getTime())) {
                        startDate = null;
                        console.log('❌ [KHÁCH HÀNG] Invalid dateFrom:', dateFrom);
                    } else {
                        console.log('✅ [KHÁCH HÀNG] Parsed startDate:', startDate.toISOString());
                    }
                } catch (error) {
                    console.error('❌ [KHÁCH HÀNG] Error parsing dateFrom:', error.message);
                    startDate = null;
                }
            }
            
            if (dateTo) {
                try {
                    endDate = new Date(dateTo + 'T23:59:59.999Z');
                    if (isNaN(endDate.getTime())) {
                        endDate = null;
                        console.log('❌ [KHÁCH HÀNG] Invalid dateTo:', dateTo);
                    } else {
                        console.log('✅ [KHÁCH HÀNG] Parsed endDate:', endDate.toISOString());
                    }
                } catch (error) {
                    console.error('❌ [KHÁCH HÀNG] Error parsing dateTo:', error.message);
                    endDate = null;
                }
            }

            // Build filter conditions
            let filterConditions = {
                nguoi_dung_id: req.user.id
            };

            if (startDate && endDate) {
                filterConditions.dateRange = {
                    start: startDate,
                    end: endDate
                };
                console.log('📊 [KHÁCH HÀNG] Using date range filter:', filterConditions.dateRange);
            }

            // Lấy danh sách đơn hàng với filter
            const orders = await DonHang.getByUserWithFilter(req.user.id, filterConditions, limit, offset);
            console.log(`📋 [KHÁCH HÀNG] Found ${orders.length} orders after filtering`);
            
            // Đếm tổng số đơn hàng với filter
            const totalOrders = await DonHang.countByUserWithFilter(req.user.id, filterConditions);
            console.log(`📊 [KHÁCH HÀNG] Total orders with filter: ${totalOrders}`);
            const totalPages = Math.ceil(totalOrders / limit);

            // Thống kê đơn hàng theo trạng thái (không filter theo thời gian cho stats)
            const pendingCount = await DonHang.countByUserAndStatus(req.user.id, 1); // Chờ xử lý
            const processingCount = await DonHang.countByUserAndStatus(req.user.id, 2); // Đang xử lý
            const shippingCount = await DonHang.countByUserAndStatus(req.user.id, 3); // Đang giao hàng
            const completedCount = await DonHang.countByUserAndStatus(req.user.id, 4); // Hoàn thành
            const cancelledCount = await DonHang.countByUserAndStatus(req.user.id, 5); // Đã hủy

            res.render('khach_hang/don_hang/danh_sach', {
                title: 'Đơn hàng của tôi',
                layout: 'layouts/khach_hang_dashboard',
                orders,
                totalOrders,
                currentPage: page,
                totalPages,
                pendingCount,
                processingCount,
                shippingCount,
                completedCount,
                cancelledCount,
                user: req.user,
                error: req.query.error || null,
                success: req.query.success || null,
                // Filter data for frontend
                filters: {
                    dateFrom: dateFrom || '',
                    dateTo: dateTo || ''
                },
                hasActiveFilters: !!(dateFrom || dateTo)
            });
        } catch (error) {
            console.error('Error loading orders:', error);
            res.render('khach_hang/don_hang/danh_sach', {
                title: 'Đơn hàng của tôi',
                layout: 'layouts/khach_hang_dashboard',
                orders: [],
                totalOrders: 0,
                currentPage: 1,
                totalPages: 0,
                pendingCount: 0,
                processingCount: 0,
                shippingCount: 0,
                completedCount: 0,
                cancelledCount: 0,
                user: req.user,
                error: 'Đã xảy ra lỗi khi tải danh sách đơn hàng',
                success: null
            });
        }
    }

    // Chi tiết đơn hàng
    async chiTiet(req, res) {
        try {
            const orderId = req.params.id;

            if (!req.user) {
                return res.redirect('/auth/login?message=' + encodeURIComponent('Vui lòng đăng nhập để xem chi tiết đơn hàng'));
            }

            // Lấy thông tin đơn hàng
            const order = await DonHang.getByIdAndUser(orderId, req.user.id);
            if (!order) {
                return res.redirect('/khach_hang/don_hang?error=' + encodeURIComponent('Không tìm thấy đơn hàng'));
            }

            // Lấy chi tiết đơn hàng
            const orderDetails = await ChiTietDonHang.getByOrderId(orderId);

            // Lấy thông tin đầy đủ của đơn hàng (bao gồm địa chỉ)
            const fullOrder = await DonHang.getById(orderId);

            res.render('khach_hang/don_hang/chi_tiet', {
                title: `Chi tiết đơn hàng #${order.ma_don_hang}`,
                layout: 'layouts/khach_hang_dashboard',
                order: fullOrder,
                orderDetails,
                user: req.user,
                error: req.query.error || null,
                success: req.query.success || null
            });
        } catch (error) {
            console.error('Error loading order details:', error);
            res.redirect('/khach_hang/don_hang?error=' + encodeURIComponent('Lỗi khi tải chi tiết đơn hàng'));
        }
    }

    // Hủy đơn hàng (cập nhật để nhận lý do hủy)
    async huyDonHang(req, res) {
        try {
            const orderId = req.params.id;
            const { ly_do_huy, ghi_chu } = req.body; // Nhận lý do hủy từ request body

            if (!req.user) {
                return res.json({ success: false, message: 'Vui lòng đăng nhập' });
            }

            // Validate lý do hủy
            if (!ly_do_huy || ly_do_huy.trim() === '') {
                return res.json({ success: false, message: 'Vui lòng nhập lý do hủy đơn hàng' });
            }

            // Kiểm tra đơn hàng
            const order = await DonHang.getByIdAndUser(orderId, req.user.id);
            if (!order) {
                return res.json({ success: false, message: 'Không tìm thấy đơn hàng' });
            }

            // Chỉ cho phép hủy đơn hàng có trạng thái "Chờ xử lý" (1)
            if (order.trang_thai_don_hang !== 1) {
                return res.json({ 
                    success: false, 
                    message: 'Chỉ có thể hủy đơn hàng đang chờ xử lý' 
                });
            }

            // Tạo lý do hủy chi tiết (kết hợp lý do và ghi chú nếu có)
            let fullReason = ly_do_huy.trim();
            if (ghi_chu && ghi_chu.trim()) {
                fullReason += ` (Ghi chú: ${ghi_chu.trim()})`;
            }

            // Hủy đơn hàng với lý do
            await DonHang.cancelOrder(orderId, fullReason);

            // TODO: Hoàn trả số lượng tồn kho (nếu cần)
            // TODO: Xử lý hoàn tiền (nếu đã thanh toán)

            res.json({ 
                success: true, 
                message: 'Đã hủy đơn hàng thành công',
                reason: fullReason
            });
        } catch (error) {
            console.error('Error cancelling order:', error);
            res.json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi hủy đơn hàng: ' + error.message 
            });
        }
    }

    // API để lấy thông tin đơn hàng (kiểm tra trước khi hủy)
    async getOrderInfo(req, res) {
        try {
            const orderId = req.params.id;

            if (!req.user) {
                return res.json({ success: false, message: 'Vui lòng đăng nhập' });
            }

            const order = await DonHang.getByIdAndUser(orderId, req.user.id);
            if (!order) {
                return res.json({ success: false, message: 'Không tìm thấy đơn hàng' });
            }

            res.json({ 
                success: true, 
                order: {
                    id: order.id,
                    ma_don_hang: order.ma_don_hang,
                    trang_thai_don_hang: order.trang_thai_don_hang,
                    tong_thanh_toan: order.tong_thanh_toan,
                    ngay_dat_hang: order.ngay_dat_hang,
                    can_cancel: order.trang_thai_don_hang === 1
                }
            });
        } catch (error) {
            console.error('Error getting order info:', error);
            res.json({ success: false, message: 'Lỗi khi lấy thông tin đơn hàng' });
        }
    }
}

module.exports = new KhachHangDonHangController();