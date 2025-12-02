const db = require('../config/database');

class DanhGia {
    constructor(san_pham_id, nguoi_dung_id, don_hang_id, diem_danh_gia, noi_dung_danh_gia) {
        this.san_pham_id = san_pham_id;
        this.nguoi_dung_id = nguoi_dung_id;
        this.don_hang_id = don_hang_id;
        this.diem_danh_gia = diem_danh_gia;
        this.noi_dung_danh_gia = noi_dung_danh_gia;
        this.ngay_danh_gia = new Date();
        this.trang_thai = 1; // 1: hiển thị, 0: ẩn
    }

     // Xóa đánh giá (hard delete - chỉ dành cho admin)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = `DELETE FROM danh_gia WHERE id = ?`;
            
            db.query(query, [id], (err, result) => {
                if (err) {
                    console.error('Error deleting review:', err);
                    reject(err);
                } else {
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Lấy đánh giá theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dg.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       sp.ten_san_pham
                FROM danh_gia dg
                JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                JOIN san_pham sp ON dg.san_pham_id = sp.id
                WHERE dg.id = ?
            `;
            
            db.query(query, [id], (err, results) => {
                if (err) {
                    console.error('Error getting review by ID:', err);
                    reject(err);
                } else {
                    resolve(results[0] || null);
                }
            });
        });
    }

    // Kiểm tra user có thể đánh giá sản phẩm không
    static async canUserReview(san_pham_id, nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count
                FROM don_hang dh
                JOIN chi_tiet_don_hang ctdh ON dh.id = ctdh.don_hang_id
                JOIN bien_the_san_pham btsp ON ctdh.bien_the_san_pham_id = btsp.id
                WHERE dh.nguoi_dung_id = ? 
                AND btsp.san_pham_id = ?
                AND dh.trang_thai_don_hang = 'da_giao'
            `;
            
            db.query(query, [nguoi_dung_id, san_pham_id], (err, results) => {
                if (err) {
                    console.error('Error checking review permission:', err);
                    reject(err);
                } else {
                    resolve(results[0].count > 0);
                }
            });
        });
    }

    // Đếm số lượng đánh giá theo sản phẩm
    static async countByProduct(san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count
                FROM danh_gia 
                WHERE san_pham_id = ? AND trang_thai = 1
            `;
            
            db.query(query, [san_pham_id], (err, results) => {
                if (err) {
                    console.error('Error counting reviews:', err);
                    reject(err);
                } else {
                    resolve(results[0].count);
                }
            });
        });
    }

    // Cập nhật đánh giá
    static async update(id, reviewData) {
        return new Promise((resolve, reject) => {
            const { diem_danh_gia, noi_dung_danh_gia } = reviewData;
            const query = `
                UPDATE danh_gia 
                SET diem_danh_gia = ?, noi_dung_danh_gia = ?
                WHERE id = ?
            `;
            
            db.query(query, [diem_danh_gia, noi_dung_danh_gia, id], (err, result) => {
                if (err) {
                    console.error('Error updating review:', err);
                    reject(err);
                } else {
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Tạo đánh giá mới
    static async create(reviewData) {
        const { san_pham_id, nguoi_dung_id, don_hang_id, diem_danh_gia, noi_dung_danh_gia } = reviewData;
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO danh_gia (san_pham_id, nguoi_dung_id, don_hang_id, diem_danh_gia, noi_dung_danh_gia, ngay_danh_gia) 
                VALUES (?, ?, ?, ?, ?, NOW())
            `;
            db.query(query, [san_pham_id, nguoi_dung_id, don_hang_id, diem_danh_gia, noi_dung_danh_gia], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Lấy đánh giá theo sản phẩm
    static async getByProductId(san_pham_id, limit = null, offset = 0) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT dg.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung
                FROM danh_gia dg
                JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                WHERE dg.san_pham_id = ? AND dg.trang_thai = 1
                ORDER BY dg.ngay_danh_gia DESC
            `;
            
            const params = [san_pham_id];
            if (limit) {
                query += ` LIMIT ? OFFSET ?`;
                params.push(limit, offset);
            }
            
            db.query(query, params, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Kiểm tra xem user đã đánh giá sản phẩm chưa
    static async hasUserReviewed(san_pham_id, nguoi_dung_id, don_hang_id = null) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT COUNT(*) as count 
                FROM danh_gia 
                WHERE san_pham_id = ? AND nguoi_dung_id = ?
            `;
            const params = [san_pham_id, nguoi_dung_id];
            
            if (don_hang_id) {
                query += ` AND don_hang_id = ?`;
                params.push(don_hang_id);
            }
            
            db.query(query, params, (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count > 0);
            });
        });
    }

    // Lấy thống kê đánh giá theo sản phẩm
    static async getProductRatingStats(san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total_reviews,
                    AVG(diem_danh_gia) as avg_rating,
                    SUM(CASE WHEN diem_danh_gia = 5 THEN 1 ELSE 0 END) as five_star,
                    SUM(CASE WHEN diem_danh_gia = 4 THEN 1 ELSE 0 END) as four_star,
                    SUM(CASE WHEN diem_danh_gia = 3 THEN 1 ELSE 0 END) as three_star,
                    SUM(CASE WHEN diem_danh_gia = 2 THEN 1 ELSE 0 END) as two_star,
                    SUM(CASE WHEN diem_danh_gia = 1 THEN 1 ELSE 0 END) as one_star
                FROM danh_gia 
                WHERE san_pham_id = ? AND trang_thai = 1
            `;
            
            db.query(query, [san_pham_id], (err, results) => {
                if (err) reject(err);
                else {
                    const stats = results[0];
                    stats.avg_rating = parseFloat(stats.avg_rating || 0).toFixed(1);
                    resolve(stats);
                }
            });
        });
    }

    // Lấy danh sách đánh giá có filter (cho admin/nhân viên) - SỬA LỖI
    static async getFilteredReviews(search = null, rating = null, status = null, limit = 20, offset = 0) {
        return new Promise(async (resolve, reject) => {
            try {
                let query = `
                    SELECT 
                        dg.id,
                        dg.san_pham_id,
                        dg.nguoi_dung_id,
                        dg.don_hang_id,
                        dg.diem_danh_gia,
                        dg.noi_dung_danh_gia,
                        dg.ngay_danh_gia,
                        dg.trang_thai,
                        -- SỬA: Chuyển đổi BIT thành số nguyên
                        CAST(dg.trang_thai AS UNSIGNED) as trang_thai_number,
                        nd.ho_ten as ten_nguoi_dung,
                        nd.email as email_nguoi_dung,
                        nd.so_dien_thoai as sdt_nguoi_dung,
                        sp.ten_san_pham,
                        sp.mo_ta,
                        dh.ma_don_hang,
                        dh.ngay_dat_hang,
                        dh.trang_thai_don_hang,
                        -- Lấy giá bán từ biến thể sản phẩm chính
                        (SELECT MIN(btsp.gia_ban) 
                         FROM bien_the_san_pham btsp 
                         WHERE btsp.san_pham_id = sp.id 
                         AND btsp.trang_thai = 1) as gia_ban
                    FROM danh_gia dg
                    LEFT JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                    LEFT JOIN san_pham sp ON dg.san_pham_id = sp.id
                    LEFT JOIN don_hang dh ON dg.don_hang_id = dh.id
                    WHERE 1=1
                `;
                const params = [];

                if (search) {
                    query += ` AND (sp.ten_san_pham LIKE ? OR nd.ho_ten LIKE ? OR nd.email LIKE ? OR dg.noi_dung_danh_gia LIKE ?)`;
                    const searchPattern = `%${search}%`;
                    params.push(searchPattern, searchPattern, searchPattern, searchPattern);
                }

                if (rating) {
                    query += ` AND dg.diem_danh_gia = ?`;
                    params.push(parseInt(rating));
                }

                if (status !== null) {
                    query += ` AND dg.trang_thai = ?`;
                    params.push(parseInt(status));
                }

                query += ` ORDER BY dg.ngay_danh_gia DESC LIMIT ? OFFSET ?`;
                params.push(limit, offset);

                console.log('Executing query:', query);
                console.log('With params:', params);

                // Thực hiện query chính
                db.query(query, params, async (err, results) => {
                    if (err) {
                        console.error('Review query error:', err);
                        reject(err);
                        return;
                    }

                    // SỬA: Xử lý kết quả để đảm bảo trang_thai có giá trị đúng
                    const processedResults = results.map(review => {
                        // Xử lý trạng thái BIT từ MySQL
                        if (review.trang_thai instanceof Buffer) {
                            review.trang_thai = review.trang_thai[0] === 1;
                        } else if (typeof review.trang_thai === 'number') {
                            review.trang_thai = review.trang_thai === 1;
                        } else {
                            review.trang_thai = Boolean(review.trang_thai);
                        }

                        console.log(`Review ${review.id}: trang_thai = ${review.trang_thai} (${typeof review.trang_thai})`);

                        return review;
                    });

                    try {
                        // Lấy hình ảnh chính cho từng sản phẩm
                        const HinhSanPham = require('./HinhSanPham');
                        
                        for (let review of processedResults) {
                            if (review.san_pham_id) {
                                try {
                                    const mainImage = await HinhSanPham.getMainImageByProductId(review.san_pham_id);
                                    review.hinh_anh_san_pham = mainImage ? mainImage.duong_dan_hinh : null;
                            } catch (imageErr) {
                                console.error(`Error loading image for product ${review.san_pham_id}:`, imageErr);
                                review.hinh_anh_san_pham = null;
                            }
                        }
                    }

                    // Đếm tổng số bản ghi
                    let countQuery = `
                        SELECT COUNT(*) as count
                        FROM danh_gia dg
                        LEFT JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                        LEFT JOIN san_pham sp ON dg.san_pham_id = sp.id
                        WHERE 1=1
                    `;
                    const countParams = [];

                    if (search) {
                        countQuery += ` AND (sp.ten_san_pham LIKE ? OR nd.ho_ten LIKE ? OR nd.email LIKE ? OR dg.noi_dung_danh_gia LIKE ?)`;
                        const searchPattern = `%${search}%`;
                        countParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
                    }

                    if (rating) {
                        countQuery += ` AND dg.diem_danh_gia = ?`;
                        countParams.push(parseInt(rating));
                    }

                    if (status !== null) {
                        countQuery += ` AND dg.trang_thai = ?`;
                        countParams.push(parseInt(status));
                    }

                    db.query(countQuery, countParams, (countErr, countResults) => {
                        if (countErr) {
                            console.error('Count query error:', countErr);
                            reject(countErr);
                        } else {
                            resolve({
                                reviews: processedResults,
                                total: countResults[0].count
                            });
                        }
                    });

                } catch (imageError) {
                    console.error('Error loading images:', imageError);
                    resolve({
                        reviews: processedResults,
                        total: processedResults.length
                    });
                }
            });

        } catch (error) {
            console.error('FilteredReviews error:', error);
            reject(error);
        }
    });
}

    // Lấy thống kê tổng quan đánh giá
    static async getReviewStatistics() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    AVG(diem_danh_gia) as avg_rating,
                    SUM(CASE WHEN diem_danh_gia = 5 THEN 1 ELSE 0 END) as five_star,
                    SUM(CASE WHEN diem_danh_gia = 4 THEN 1 ELSE 0 END) as four_star,
                    SUM(CASE WHEN diem_danh_gia = 3 THEN 1 ELSE 0 END) as three_star,
                    SUM(CASE WHEN diem_danh_gia = 2 THEN 1 ELSE 0 END) as two_star,
                    SUM(CASE WHEN diem_danh_gia = 1 THEN 1 ELSE 0 END) as one_star,
                    SUM(CASE WHEN trang_thai = 1 THEN 1 ELSE 0 END) as active,
                    SUM(CASE WHEN trang_thai = 0 THEN 1 ELSE 0 END) as inactive
                FROM danh_gia
            `;
            
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Statistics query error:', err);
                    reject(err);
                } else {
                    const stats = results[0];
                    stats.avg_rating = parseFloat(stats.avg_rating || 0).toFixed(1);
                    resolve(stats);
                }
            });
        });
    }

    // Lấy chi tiết đánh giá theo ID - SỬA LỖI
    static async getDetailById(id) {
        return new Promise(async (resolve, reject) => {
            try {
                const query = `
                    SELECT 
                        dg.*,
                        -- SỬA: Chuyển đổi BIT thành số nguyên
                        CAST(dg.trang_thai AS UNSIGNED) as trang_thai_number,
                        nd.ho_ten as ten_nguoi_dung,
                        nd.email as email_nguoi_dung,
                        nd.so_dien_thoai as sdt_nguoi_dung,
                        sp.ten_san_pham,
                        sp.mo_ta,
                        dh.ma_don_hang,
                        dh.ngay_dat_hang,
                        dh.trang_thai_don_hang,
                        -- Lấy giá bán từ biến thể sản phẩm
                        (SELECT MIN(btsp.gia_ban) 
                         FROM bien_the_san_pham btsp 
                         WHERE btsp.san_pham_id = sp.id 
                         AND btsp.trang_thai = 1) as gia_ban
                    FROM danh_gia dg
                    LEFT JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                    LEFT JOIN san_pham sp ON dg.san_pham_id = sp.id
                    LEFT JOIN don_hang dh ON dg.don_hang_id = dh.id
                    WHERE dg.id = ?
                `;
                
                db.query(query, [id], async (err, results) => {
                    if (err) {
                        console.error('Detail query error:', err);
                        reject(err);
                        return;
                    }

                    if (results.length === 0) {
                        resolve(null);
                        return;
                    }

                    const review = results[0];

                    // SỬA: Xử lý trạng thái BIT từ MySQL
                    if (review.trang_thai instanceof Buffer) {
                        review.trang_thai = review.trang_thai[0] === 1;
                    } else if (typeof review.trang_thai === 'number') {
                        review.trang_thai = review.trang_thai === 1;
                    } else {
                        review.trang_thai = Boolean(review.trang_thai);
                    }

                    console.log(`Review ${review.id} detail: trang_thai = ${review.trang_thai} (${typeof review.trang_thai})`);

                    try {
                        // Lấy hình ảnh chính của sản phẩm
                        if (review.san_pham_id) {
                            const HinhSanPham = require('./HinhSanPham');
                            const mainImage = await HinhSanPham.getMainImageByProductId(review.san_pham_id);
                            review.hinh_anh_san_pham = mainImage ? mainImage.duong_dan_hinh : null;
                        }

                        resolve(review);
                    } catch (imageError) {
                        console.error('Error loading image for review detail:', imageError);
                        review.hinh_anh_san_pham = null;
                        resolve(review);
                    }
                });

            } catch (error) {
                console.error('GetDetailById error:', error);
                reject(error);
            }
        });
    }

    // Cập nhật trạng thái đánh giá - Cập nhật cho MySQL với BOOLEAN
    static async updateStatus(id, trang_thai, ly_do = null) {
        return new Promise((resolve, reject) => {
            // Chuyển đổi trang_thai thành boolean (0 hoặc 1) cho MySQL
            const booleanStatus = trang_thai === 1 || trang_thai === true ? 1 : 0;
            
            const query = `
                UPDATE danh_gia 
                SET trang_thai = ?
                WHERE id = ?
            `;
            
            console.log(`Updating review ${id} to status: ${booleanStatus} (${booleanStatus ? 'hiển thị' : 'ẩn'})`);
            
            db.query(query, [booleanStatus, id], (err, result) => {
                if (err) {
                    console.error('Update status error:', err);
                    reject(err);
                } else {
                    console.log(`Update result: ${result.affectedRows} rows affected`);
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Soft delete đánh giá - Cập nhật cho MySQL BOOLEAN
    static async softDelete(id, ly_do, nguoi_xoa_id) {
        return new Promise((resolve, reject) => {
            // Đặt trạng thái = 0 (ẩn) thay vì xóa hoàn toàn
            const query = `
                UPDATE danh_gia 
                SET trang_thai = 0
                WHERE id = ?
            `;
            
            console.log(`Soft deleting review ${id} (setting trang_thai = 0)`);
            
            db.query(query, [id], (err, result) => {
                if (err) {
                    console.error('Soft delete error:', err);
                    reject(err);
                } else {
                    console.log(`Soft delete result: ${result.affectedRows} rows affected`);
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Lấy đánh giá theo user ID - CẬP NHẬT
    static async getByUserId(nguoi_dung_id, limit = 10, offset = 0) {
        return new Promise(async (resolve, reject) => {
            try {
                const query = `
                    SELECT 
                        dg.*,
                        sp.ten_san_pham,
                        dh.ma_don_hang,
                        (SELECT MIN(btsp.gia_ban) 
                         FROM bien_the_san_pham btsp 
                         WHERE btsp.san_pham_id = sp.id 
                         AND btsp.trang_thai = 1) as gia_ban
                    FROM danh_gia dg
                    LEFT JOIN san_pham sp ON dg.san_pham_id = sp.id
                    LEFT JOIN don_hang dh ON dg.don_hang_id = dh.id
                    WHERE dg.nguoi_dung_id = ?
                    ORDER BY dg.ngay_danh_gia DESC
                    LIMIT ? OFFSET ?
                `;
                
                db.query(query, [nguoi_dung_id, limit, offset], async (err, results) => {
                    if (err) {
                        console.error('GetByUserId query error:', err);
                        reject(err);
                        return;
                    }

                    try {
                        // Lấy hình ảnh cho từng sản phẩm
                        const HinhSanPham = require('./HinhSanPham');
                        
                        for (let review of results) {
                            if (review.san_pham_id) {
                                try {
                                    const mainImage = await HinhSanPham.getMainImageByProductId(review.san_pham_id);
                                    review.hinh_anh_san_pham = mainImage ? mainImage.duong_dan_hinh : null;
                                } catch (imageErr) {
                                    console.error(`Error loading image for product ${review.san_pham_id}:`, imageErr);
                                    review.hinh_anh_san_pham = null;
                                }
                            }
                        }

                        resolve(results);
                    } catch (imageError) {
                        console.error('Error loading images for user reviews:', imageError);
                        // Trả về kết quả mà không có hình ảnh
                        resolve(results);
                    }
                });

            } catch (error) {
                console.error('GetByUserId error:', error);
                reject(error);
            }
        });
    }

    // Xóa đánh giá (hard delete - chỉ dành cho admin)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = `DELETE FROM danh_gia WHERE id = ?`;
            
            db.query(query, [id], (err, result) => {
                if (err) {
                    console.error('Delete error:', err);
                    reject(err);
                } else {
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Lấy đánh giá mới nhất - CẬP NHẬT
    static async getRecent(limit = 10) {
        return new Promise(async (resolve, reject) => {
            try {
                const query = `
                    SELECT 
                        dg.*,
                        nd.ho_ten as ten_nguoi_dung,
                        sp.ten_san_pham,
                        (SELECT MIN(btsp.gia_ban) 
                         FROM bien_the_san_pham btsp 
                         WHERE btsp.san_pham_id = sp.id 
                         AND btsp.trang_thai = 1) as gia_ban
                    FROM danh_gia dg
                    LEFT JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                    LEFT JOIN san_pham sp ON dg.san_pham_id = sp.id
                    WHERE dg.trang_thai = 1
                    ORDER BY dg.ngay_danh_gia DESC
                    LIMIT ?
                `;
                
                db.query(query, [limit], async (err, results) => {
                    if (err) {
                        console.error('GetRecent query error:', err);
                        reject(err);
                        return;
                    }

                    try {
                        // Lấy hình ảnh cho từng sản phẩm
                        const HinhSanPham = require('./HinhSanPham');
                        
                        for (let review of results) {
                            if (review.san_pham_id) {
                                try {
                                    const mainImage = await HinhSanPham.getMainImageByProductId(review.san_pham_id);
                                    review.hinh_anh_san_pham = mainImage ? mainImage.duong_dan_hinh : null;
                                } catch (imageErr) {
                                    console.error(`Error loading image for product ${review.san_pham_id}:`, imageErr);
                                    review.hinh_anh_san_pham = null;
                                }
                            }
                        }

                        resolve(results);
                    } catch (imageError) {
                        console.error('Error loading images for recent reviews:', imageError);
                        // Trả về kết quả mà không có hình ảnh
                        resolve(results);
                    }
                });

            } catch (error) {
                console.error('GetRecent error:', error);
                reject(error);
            }
        });
    }

    // Lấy giá bán của sản phẩm từ chi tiết đơn hàng (chính xác nhất)
    static async getPriceFromOrder(don_hang_id, san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ctdh.gia_ban
                FROM chi_tiet_don_hang ctdh
                JOIN bien_the_san_pham btsp ON ctdh.bien_the_san_pham_id = btsp.id
                WHERE ctdh.don_hang_id = ? AND btsp.san_pham_id = ?
                LIMIT 1
            `;
            
            db.query(query, [don_hang_id, san_pham_id], (err, results) => {
                if (err) {
                    console.error('Get price from order error:', err);
                    reject(err);
                } else {
                    resolve(results.length > 0 ? results[0].gia_ban : null);
                }
            });
        });
    }
}

module.exports = DanhGia;