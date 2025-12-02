const DanhGia = require('../models/DanhGia');
const SanPham = require('../models/SanPham');

class KhachHangDanhGiaController {
    // Thêm đánh giá mới
    async create(req, res) {
        try {
            const { productId, rating, content } = req.body;

            // Validate dữ liệu đầu vào
            if (!productId || !rating || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin đánh giá'
                });
            }

            if (rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    message: 'Điểm đánh giá phải từ 1 đến 5 sao'
                });
            }

            if (content.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: 'Nội dung đánh giá không được vượt quá 1000 ký tự'
                });
            }

            // Kiểm tra user đã đăng nhập
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Vui lòng đăng nhập để đánh giá sản phẩm'
                });
            }

            // Kiểm tra sản phẩm có tồn tại
            const product = await SanPham.getById(productId);
            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }

            // Kiểm tra user đã đánh giá sản phẩm này chưa
            const hasReviewed = await DanhGia.hasUserReviewed(productId, req.user.id);
            if (hasReviewed) {
                return res.status(400).json({
                    success: false,
                    message: 'Bạn đã đánh giá sản phẩm này rồi'
                });
            }

            // Tạo đánh giá mới (bỏ qua kiểm tra quyền tạm thời)
            const reviewData = {
                san_pham_id: productId,
                nguoi_dung_id: req.user.id,
                don_hang_id: null,
                diem_danh_gia: rating,
                noi_dung_danh_gia: content.trim()
            };

            const reviewId = await DanhGia.create(reviewData);

            res.json({
                success: true,
                message: 'Đánh giá của bạn đã được gửi thành công!',
                reviewId: reviewId
            });

        } catch (error) {
            console.error('Error creating review:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi gửi đánh giá: ' + error.message
            });
        }
    }

    // Lấy danh sách đánh giá theo sản phẩm
    async getByProduct(req, res) {
        try {
            const { productId } = req.params;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const offset = (page - 1) * limit;

            // Lấy đánh giá và thống kê
            const [reviews, stats, totalReviews] = await Promise.all([
                DanhGia.getByProductId(productId, limit, offset),
                DanhGia.getProductRatingStats(productId),
                DanhGia.countByProduct(productId)
            ]);

            const totalPages = Math.ceil(totalReviews / limit);

            res.json({
                success: true,
                data: {
                    reviews,
                    stats,
                    pagination: {
                        currentPage: page,
                        totalPages,
                        totalReviews,
                        hasNext: page < totalPages,
                        hasPrev: page > 1
                    }
                }
            });

        } catch (error) {
            console.error('Error getting reviews:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi tải đánh giá'
            });
        }
    }

    // Kiểm tra quyền đánh giá
    async checkReviewPermission(req, res) {
        try {
            const { productId } = req.params;

            if (!req.user) {
                return res.json({
                    success: true,
                    canReview: false,
                    reason: 'login_required',
                    message: 'Vui lòng đăng nhập để đánh giá'
                });
            }

            // Kiểm tra đã đánh giá chưa
            const hasReviewed = await DanhGia.hasUserReviewed(productId, req.user.id);
            if (hasReviewed) {
                return res.json({
                    success: true,
                    canReview: false,
                    reason: 'already_reviewed',
                    message: 'Bạn đã đánh giá sản phẩm này rồi'
                });
            }

            // Bỏ qua kiểm tra quyền mua hàng tạm thời
            res.json({
                success: true,
                canReview: true,
                message: 'Bạn có thể đánh giá sản phẩm này'
            });

        } catch (error) {
            console.error('Error checking review permission:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi kiểm tra quyền đánh giá'
            });
        }
    }

    // Cập nhật đánh giá (nếu cho phép)
    async update(req, res) {
        try {
            const { reviewId } = req.params;
            const { rating, content } = req.body;

            // Validate dữ liệu
            if (!rating || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin đánh giá'
                });
            }

            if (rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    message: 'Điểm đánh giá phải từ 1 đến 5 sao'
                });
            }

            // Kiểm tra đánh giá có tồn tại và thuộc về user
            const review = await DanhGia.getById(reviewId);
            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đánh giá'
                });
            }

            if (review.nguoi_dung_id !== req.user.id) {
                return res.status(403).json({
                    success: false,
                    message: 'Bạn không có quyền sửa đánh giá này'
                });
            }

            // Cập nhật đánh giá
            await DanhGia.update(reviewId, {
                diem_danh_gia: rating,
                noi_dung_danh_gia: content.trim()
            });

            res.json({
                success: true,
                message: 'Đánh giá đã được cập nhật thành công'
            });

        } catch (error) {
            console.error('Error updating review:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi cập nhật đánh giá'
            });
        }
    }

    // Xóa đánh giá
    async delete(req, res) {
        try {
            const { reviewId } = req.params;

            // Kiểm tra đánh giá có tồn tại và thuộc về user
            const review = await DanhGia.getById(reviewId);
            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy đánh giá'
                });
            }

            if (review.nguoi_dung_id !== req.user.id) {
                return res.status(403).json({
                    success: false,
                    message: 'Bạn không có quyền xóa đánh giá này'
                });
            }

            // Xóa đánh giá
            await DanhGia.delete(reviewId);

            res.json({
                success: true,
                message: 'Đánh giá đã được xóa thành công'
            });

        } catch (error) {
            console.error('Error deleting review:', error);
            res.status(500).json({
                success: false,
                message: 'Đã xảy ra lỗi khi xóa đánh giá'
            });
        }
    }
}

module.exports = new KhachHangDanhGiaController();