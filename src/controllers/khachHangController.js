const NguoiDung = require('../models/NguoiDung');
const DonHang = require('../models/DonHang');
const YeuThich = require('../models/DanhSachUaThich');
const DiaChi = require('../models/DiaChi');
const DanhGia = require('../models/DanhGia');
const bcrypt = require('bcrypt');
const DanhSachUaThich = require('../models/DanhSachUaThich'); // THÊM
const HinhSanPham = require('../models/HinhSanPham');

class KhachHangController {
    // Hiển thị dashboard
    async showDashboard(req, res) {
        try {
            const userId = req.user.id;
            
            // Lấy thống kê cơ bản - CHỈ ĐẾM ĐơN HÀNG HOÀN THÀNH
            const totalOrders = await DonHang.countCompletedByUser(userId); // Thay đổi
            const pendingOrders = await DonHang.countByUserAndStatus(userId, 1);
            const completedOrders = await DonHang.countByUserAndStatus(userId, 4);
            const recentOrders = await DonHang.getRecentByUser(userId, 5);
            const favoriteCount = await YeuThich.countByUser(userId);
            
            res.render('khach_hang/dashboard', {
                title: 'Tài khoản của tôi',
                layout: 'layouts/khach_hang_dashboard',
                stats: {
                    totalOrders,
                    pendingOrders,
                    completedOrders,
                    favoriteCount
                },
                recentOrders
            });
        } catch (error) {
            console.error('Customer dashboard error:', error);
            res.render('khach_hang/dashboard', {
                title: 'Tài khoản của tôi',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi tải dữ liệu'
            });
        }
    }

    // Hiển thị hồ sơ (CẬP NHẬT)
    async showHoSo(req, res) {
        try {
            const userId = req.user.id;
            
            // Lấy thông tin user và các thống kê với error handling
            const [user, addresses, orderStats, favoriteCount, reviewCount] = await Promise.allSettled([
                NguoiDung.findById(userId),
                DiaChi.getByUserId(userId),
                KhachHangController.getCompletedOrderStatistics(userId), // CẬP NHẬT: Chỉ lấy đơn hoàn thành
                YeuThich.countByUser(userId),
                KhachHangController.getReviewCount(userId)
            ]);

            // Xử lý kết quả với fallback values
            const userData = user.status === 'fulfilled' ? user.value : null;
            const addressData = addresses.status === 'fulfilled' ? addresses.value : [];
            const orderStatsData = orderStats.status === 'fulfilled' ? orderStats.value : { totalOrders: 0, totalSpent: 0 };
            const favoriteCountData = favoriteCount.status === 'fulfilled' ? favoriteCount.value : 0;
            const reviewCountData = reviewCount.status === 'fulfilled' ? reviewCount.value : 0;

            // Log errors if any
            if (user.status === 'rejected') console.error('Error loading user:', user.reason);
            if (addresses.status === 'rejected') console.error('Error loading addresses:', addresses.reason);
            if (orderStats.status === 'rejected') console.error('Error loading order stats:', orderStats.reason);
            if (favoriteCount.status === 'rejected') console.error('Error loading favorite count:', favoriteCount.reason);
            if (reviewCount.status === 'rejected') console.error('Error loading review count:', reviewCount.reason);

            res.render('khach_hang/ho_so', {
                title: 'Hồ sơ cá nhân',
                layout: 'layouts/khach_hang_dashboard',
                user: userData || req.user,
                addresses: addressData || [],
                stats: {
                    orders: orderStatsData.totalOrders || 0,
                    totalSpent: orderStatsData.totalSpent || 0,
                    favorites: favoriteCountData || 0,
                    reviews: reviewCountData || 0
                }
            });
        } catch (error) {
            console.error('Profile view error:', error);
            
            res.render('khach_hang/ho_so', {
                title: 'Hồ sơ cá nhân',
                layout: 'layouts/khach_hang_dashboard',
                user: req.user,
                addresses: [],
                stats: {
                    orders: 0,
                    totalSpent: 0,
                    favorites: 0,
                    reviews: 0
                },
                error: 'Đã xảy ra lỗi khi tải một số thông tin hồ sơ'
            });
        }
    }

    // CẬP NHẬT: Method mới chỉ lấy thống kê đơn hàng hoàn thành
    static async getCompletedOrderStatistics(userId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as totalOrders,
                    COALESCE(SUM(tong_thanh_toan), 0) as totalSpent
                FROM don_hang 
                WHERE nguoi_dung_id = ? AND trang_thai_don_hang = 4
            `;
            
            const db = require('../config/database');
            db.query(query, [userId], (err, results) => {
                if (err) {
                    console.error('Completed order stats error:', err);
                    resolve({ totalOrders: 0, totalSpent: 0 });
                } else {
                    resolve(results[0] || { totalOrders: 0, totalSpent: 0 });
                }
            });
        });
    }

    // GIỮ NGUYÊN: Method cũ để tương thích (deprecated)
    static async getOrderStatistics(userId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as totalOrders,
                    COALESCE(SUM(tong_thanh_toan), 0) as totalSpent
                FROM don_hang 
                WHERE nguoi_dung_id = ? AND trang_thai_don_hang = 4
            `;
            
            const db = require('../config/database');
            db.query(query, [userId], (err, results) => {
                if (err) {
                    console.error('Order stats error:', err);
                    resolve({ totalOrders: 0, totalSpent: 0 });
                } else {
                    resolve(results[0] || { totalOrders: 0, totalSpent: 0 });
                }
            });
        });
    }

    // GIỮ NGUYÊN: Method đếm đánh giá
    static async getReviewCount(userId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count 
                FROM danh_gia 
                WHERE nguoi_dung_id = ? AND trang_thai = 1
            `;
            
            const db = require('../config/database');
            db.query(query, [userId], (err, results) => {
                if (err) {
                    console.error('Review count error:', err);
                    resolve(0);
                } else {
                    resolve(results[0]?.count || 0);
                }
            });
        });
    }

    // Cập nhật hồ sơ
    async updateHoSo(req, res) {
        try {
            const { ho_ten, email, so_dien_thoai } = req.body;
            const userId = req.user.id;
            
            await NguoiDung.update(userId, {
                ho_ten,
                email,
                so_dien_thoai
            });
            
            // Cập nhật session
            req.session.user.ho_ten = ho_ten;
            req.session.user.email = email;
            req.session.user.so_dien_thoai = so_dien_thoai;
            
            // Redirect để tránh resubmit
            req.session.flashMessage = {
                type: 'success',
                message: 'Cập nhật hồ sơ thành công'
            };
            res.redirect('/khach_hang/ho_so');
        } catch (error) {
            console.error('Profile update error:', error);
            req.session.flashMessage = {
                type: 'error', 
                message: 'Đã xảy ra lỗi khi cập nhật hồ sơ'
            };
            res.redirect('/khach_hang/ho_so');
        }
    }

    // Hiển thị lịch sử đơn hàng
    async showDonHang(req, res) {
        try {
            const userId = req.user.id;
            const page = parseInt(req.query.page) || 1;
            const limit = 10;
            const offset = (page - 1) * limit;
            
            const orders = await DonHang.getByUser(userId, limit, offset);
            const totalOrders = await DonHang.countByUser(userId);
            const totalPages = Math.ceil(totalOrders / limit);
            
            res.render('khach_hang/don_hang/danh_sach', {
                title: 'Lịch sử đơn hàng',
                layout: 'layouts/khach_hang_dashboard',
                orders,
                pagination: {
                    currentPage: page,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            });
        } catch (error) {
            console.error('Order history error:', error);
            res.render('khach_hang/don_hang/danh_sach', {
                title: 'Lịch sử đơn hàng',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi tải lịch sử đơn hàng'
            });
        }
    }

    // Hiển thị chi tiết đơn hàng
    async showChiTietDonHang(req, res) {
        try {
            const orderId = req.params.id;
            const userId = req.user.id;
            
            const order = await DonHang.getByIdAndUser(orderId, userId);
            
            if (!order) {
                return res.status(404).render('khach_hang/error', {
                    title: 'Không tìm thấy',
                    layout: 'layouts/khach_hang_dashboard',
                    error: 'Không tìm thấy đơn hàng'
                });
            }
            
            res.render('khach_hang/don_hang/chi_tiet', {
                title: 'Chi tiết đơn hàng',
                layout: 'layouts/khach_hang_dashboard',
                order
            });
        } catch (error) {
            console.error('Order detail error:', error);
            res.render('khach_hang/don_hang/chi_tiet', {
                title: 'Chi tiết đơn hàng',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi tải chi tiết đơn hàng'
            });
        }
    }

    // Hiển thị danh sách sản phẩm yêu thích - CẬP NHẬT với hình ảnh
    async showYeuThich(req, res) {
        try {
            const userId = req.user.id;
            
            // Sử dụng method mới có sẵn hình ảnh
            const yeuThichList = await DanhSachUaThich.getByUserIdWithImages(userId);
            
            // Flash message từ session
            let flashMessage = null;
            if (req.session.flashMessage) {
                flashMessage = req.session.flashMessage;
                delete req.session.flashMessage;
            }
            
            res.render('khach_hang/yeu_thich', {
                title: 'Sản phẩm yêu thích',
                layout: 'layouts/khach_hang_dashboard',
                yeuThichList,
                success: flashMessage?.type === 'success' ? flashMessage.message : null,
                error: flashMessage?.type === 'error' ? flashMessage.message : null
            });
        } catch (error) {
            console.error('Show favorites error:', error);
            res.render('khach_hang/yeu_thich', {
                title: 'Sản phẩm yêu thích',
                layout: 'layouts/khach_hang_dashboard',
                yeuThichList: [],
                error: 'Đã xảy ra lỗi khi tải danh sách yêu thích'
            });
        }
    }

    // Thêm sản phẩm vào yêu thích - CẢI TIẾN XỬ LỖI
    async themYeuThich(req, res) {
        try {
            const userId = req.user.id;
            const productId = req.params.productId;
            
            // Kiểm tra sản phẩm tồn tại
            const SanPham = require('../models/SanPham');
            const product = await SanPham.getById(productId);
            
            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }
            
            // Thêm vào danh sách yêu thích
            await DanhSachUaThich.addToFavorites({
                nguoi_dung_id: userId,
                san_pham_id: productId
            });
            
            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                res.json({
                    success: true,
                    message: 'Đã thêm sản phẩm vào danh sách yêu thích'
                });
            } else {
                req.session.flashMessage = {
                    type: 'success',
                    message: 'Đã thêm sản phẩm vào danh sách yêu thích'
                };
                res.redirect('/khach_hang/yeu_thich');
            }
        } catch (error) {
            console.error('Add to favorites error:', error);
            
            // Xử lý lỗi cụ thể
            let errorMessage = 'Đã xảy ra lỗi khi thêm vào danh sách yêu thích';
            if (error.message.includes('đã có trong danh sách')) {
                errorMessage = 'Sản phẩm đã có trong danh sách yêu thích';
            }
            
            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                res.status(400).json({
                    success: false,
                    message: errorMessage
                });
            } else {
                req.session.flashMessage = {
                    type: 'error',
                    message: errorMessage
                };
                res.redirect('/khach_hang/yeu_thich');
            }
        }
    }

    // Xóa sản phẩm khỏi yêu thích
    async xoaYeuThich(req, res) {
        try {
            const userId = req.user.id;
            const productId = req.params.productId;
            
            // Xóa khỏi danh sách yêu thích
            await DanhSachUaThich.removeFromFavorites(userId, productId);
            
            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                res.json({
                    success: true,
                    message: 'Đã xóa sản phẩm khỏi danh sách yêu thích'
                });
            } else {
                req.session.flashMessage = {
                    type: 'success',
                    message: 'Đã xóa sản phẩm khỏi danh sách yêu thích'
                };
                res.redirect('/khach_hang/yeu_thich');
            }
        } catch (error) {
            console.error('Remove from favorites error:', error);
            
            if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
                res.status(500).json({
                    success: false,
                    message: 'Đã xảy ra lỗi khi xóa khỏi danh sách yêu thích'
                });
            } else {
                req.session.flashMessage = {
                    type: 'error',
                    message: 'Đã xảy ra lỗi khi xóa khỏi danh sách yêu thích'
                };
                res.redirect('/khach_hang/yeu_thích');
            }
        }
    }

    // API kiểm tra sản phẩm có trong yêu thích không
    async kiemTraYeuThich(req, res) {
        try {
            const userId = req.user.id;
            const productId = req.params.productId;
            
            const isLiked = await DanhSachUaThich.isLiked(userId, productId);
            
            res.json({
                success: true,
                isLiked
            });
        } catch (error) {
            console.error('Check favorite error:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi kiểm tra trạng thái yêu thích'
            });
        }
    }

    // API kiểm tra trạng thái yêu thích cho nhiều sản phẩm
    async checkMultipleWishlistStatus(req, res) {
        try {
            const { productIds } = req.body;
            const userId = req.user?.id;
            
            if (!userId) {
                return res.json({
                    success: true,
                    wishlistStatus: productIds.map(id => ({ productId: parseInt(id), isLiked: false }))
                });
            }
            
            if (!productIds || !Array.isArray(productIds)) {
                return res.status(400).json({
                    success: false,
                    message: 'Danh sách sản phẩm không hợp lệ'
                });
            }
            
            const wishlistStatus = [];
            
            for (const productId of productIds) {
                const isLiked = await DanhSachUaThich.isLiked(userId, productId);
                wishlistStatus.push({
                    productId: parseInt(productId),
                    isLiked
                });
            }
            
            res.json({
                success: true,
                wishlistStatus
            });
        } catch (error) {
            console.error('Check multiple wishlist status error:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi kiểm tra trạng thái yêu thích'
            });
        }
    }

    // API lấy số lượng sản phẩm yêu thích
    async getSoLuongYeuThich(req, res) {
        try {
            const userId = req.user?.id;
            
            if (!userId) {
                return res.json({
                    success: true,
                    count: 0
                });
            }
            
            const count = await DanhSachUaThich.countByUser(userId);
            
            res.json({
                success: true,
                count
            });
        } catch (error) {
            console.error('Get favorites count error:', error);
            res.status(500).json({
                success: false,
                count: 0
            });
        }
    }

    // Hiển thị form đổi mật khẩu
    async showDoiMatKhau(req, res) {
        res.render('khach_hang/doi_mat_khau', {
            title: 'Đổi mật khẩu',
            layout: 'layouts/khach_hang_dashboard'
        });
    }

    // Xử lý đổi mật khẩu
    async doiMatKhau(req, res) {
        try {
            const { mat_khau_cu, mat_khau_moi, xac_nhan_mat_khau } = req.body;
            const userId = req.user.id;
            
            if (mat_khau_moi !== xac_nhan_mat_khau) {
                return res.render('khach_hang/doi_mat_khau', {
                    title: 'Đổi mật khẩu',
                    layout: 'layouts/khach_hang_dashboard',
                    error: 'Mật khẩu mới và xác nhận không khớp'
                });
            }
            
            const user = await NguoiDung.findById(userId);
            
            const isOldPasswordValid = await bcrypt.compare(mat_khau_cu, user.mat_khau);
            if (!isOldPasswordValid) {
                return res.render('khach_hang/doi_mat_khau', {
                    title: 'Đổi mật khẩu',
                    layout: 'layouts/khach_hang_dashboard',
                    error: 'Mật khẩu cũ không chính xác'
                });
            }
            
            const hashedPassword = await bcrypt.hash(mat_khau_moi, 10);
            await NguoiDung.updatePassword(userId, hashedPassword);
            
            res.render('khach_hang/doi_mat_khau', {
                title: 'Đổi mật khẩu',
                layout: 'layouts/khach_hang_dashboard',
                success: 'Đổi mật khẩu thành công'
            });
        } catch (error) {
            console.error('Change password error:', error);
            res.render('khach_hang/doi_mat_khau', {
                title: 'Đổi mật khẩu',
                layout: 'layouts/khach_hang_dashboard',
                error: 'Đã xảy ra lỗi khi đổi mật khẩu'
            });
        }
    }

    // API endpoint để đổi mật khẩu qua modal
    async changePasswordAPI(req, res) {
        try {
            const { mat_khau_cu, mat_khau_moi, xac_nhan_mat_khau } = req.body;
            const userId = req.user.id;
            
            if (!mat_khau_cu || !mat_khau_moi || !xac_nhan_mat_khau) {
                return res.json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin'
                });
            }

            if (mat_khau_moi !== xac_nhan_mat_khau) {
                return res.json({
                    success: false,
                    message: 'Mật khẩu mới và xác nhận không khớp'
                });
            }

            if (mat_khau_moi.length < 6) {
                return res.json({
                    success: false,
                    message: 'Mật khẩu mới phải có ít nhất 6 ký tự'
                });
            }
            
            const user = await NguoiDung.findById(userId);
            
            const isOldPasswordValid = await bcrypt.compare(mat_khau_cu, user.mat_khau);
            if (!isOldPasswordValid) {
                return res.json({
                    success: false,
                    message: 'Mật khẩu cũ không chính xác'
                });
            }
            
            const hashedPassword = await bcrypt.hash(mat_khau_moi, 10);
            await NguoiDung.updatePassword(userId, hashedPassword);
            
            res.json({
                success: true,
                message: 'Đổi mật khẩu thành công'
            });
        } catch (error) {
            console.error('Change password API error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi đổi mật khẩu'
            });
        }
    }
}

module.exports = new KhachHangController();