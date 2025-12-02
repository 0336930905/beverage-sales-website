const db = require('../config/database');

class DanhSachUaThich {
    constructor(nguoi_dung_id, san_pham_id) {
        this.nguoi_dung_id = nguoi_dung_id;
        this.san_pham_id = san_pham_id;
    }

    // Thêm sản phẩm vào danh sách yêu thích
    static async addToFavorites(favoriteData) {
        const { nguoi_dung_id, san_pham_id } = favoriteData;
        return new Promise((resolve, reject) => {
            // Kiểm tra xem đã tồn tại chưa
            const checkQuery = 'SELECT id FROM danh_sach_ua_thich WHERE nguoi_dung_id = ? AND san_pham_id = ?';
            db.query(checkQuery, [nguoi_dung_id, san_pham_id], (err, results) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                if (results.length > 0) {
                    reject(new Error('Sản phẩm đã có trong danh sách yêu thích'));
                    return;
                }
                
                // Thêm mới
                const insertQuery = 'INSERT INTO danh_sach_ua_thich (nguoi_dung_id, san_pham_id) VALUES (?, ?)';
                db.query(insertQuery, [nguoi_dung_id, san_pham_id], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });
        });
    }

    // Lấy danh sách sản phẩm yêu thích theo user ID - SỬA LỖI GROUP BY
    static async getByUserId(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    ds.id,
                    ds.nguoi_dung_id,
                    ds.san_pham_id,
                    ds.ngay_them,
                    sp.ten_san_pham, 
                    sp.thuong_hieu, 
                    sp.dung_tich,
                    MIN(btsp.gia_ban) as gia_ban,
                    GROUP_CONCAT(DISTINCT btsp.ma_sku ORDER BY btsp.gia_ban LIMIT 1) as ma_sku,
                    GROUP_CONCAT(DISTINCT dvb.ten_don_vi ORDER BY btsp.gia_ban LIMIT 1) as ten_don_vi
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id AND btsp.trang_thai = 1
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                GROUP BY ds.id, ds.nguoi_dung_id, ds.san_pham_id, ds.ngay_them,
                         sp.ten_san_pham, sp.thuong_hieu, sp.dung_tich
                ORDER BY ds.ngay_them DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // PHƯƠNG PHÁP THAY THẾ: Lấy danh sách với subquery (tránh GROUP BY)
    static async getByUserIdAlternative(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    ds.id,
                    ds.nguoi_dung_id,
                    ds.san_pham_id,
                    ds.ngay_them,
                    sp.ten_san_pham, 
                    sp.thuong_hieu, 
                    sp.dung_tich,
                    (SELECT MIN(btsp2.gia_ban) 
                     FROM bien_the_san_pham btsp2 
                     WHERE btsp2.san_pham_id = sp.id AND btsp2.trang_thai = 1) as gia_ban,
                    (SELECT btsp3.ma_sku 
                     FROM bien_the_san_pham btsp3 
                     WHERE btsp3.san_pham_id = sp.id AND btsp3.trang_thai = 1
                     ORDER BY btsp3.gia_ban ASC LIMIT 1) as ma_sku,
                    (SELECT dvb.ten_don_vi 
                     FROM bien_the_san_pham btsp4
                     JOIN don_vi_ban dvb ON btsp4.don_vi_ban_id = dvb.id
                     WHERE btsp4.san_pham_id = sp.id AND btsp4.trang_thai = 1
                     ORDER BY btsp4.gia_ban ASC LIMIT 1) as ten_don_vi
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                ORDER BY ds.ngay_them DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Đếm số lượng sản phẩm yêu thích của người dùng
    static async countByUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count 
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count);
            });
        });
    }

    // Xóa sản phẩm khỏi danh sách yêu thích
    static async removeFromFavorites(nguoi_dung_id, san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM danh_sach_ua_thich WHERE nguoi_dung_id = ? AND san_pham_id = ?';
            db.query(query, [nguoi_dung_id, san_pham_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Kiểm tra sản phẩm có trong danh sách yêu thích không
    static async isLiked(nguoi_dung_id, san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT id FROM danh_sach_ua_thich WHERE nguoi_dung_id = ? AND san_pham_id = ?';
            db.query(query, [nguoi_dung_id, san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results.length > 0);
            });
        });
    }

    // THÊM: Lấy chi tiết sản phẩm yêu thích với tất cả biến thể
    static async getProductWithVariants(nguoi_dung_id, san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    ds.id as favorite_id,
                    ds.ngay_them,
                    sp.*,
                    btsp.id as variant_id,
                    btsp.gia_ban,
                    btsp.gia_nhap,
                    btsp.ma_sku,
                    btsp.trong_luong,
                    btsp.kich_thuoc,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    kh.so_luong_ton_kho
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id AND btsp.trang_thai = 1
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE ds.nguoi_dung_id = ? AND ds.san_pham_id = ? AND sp.trang_thai = 1
                ORDER BY btsp.gia_ban ASC
            `;
            db.query(query, [nguoi_dung_id, san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Lấy danh sách yêu thích với phân trang
    static async getByUserIdWithPagination(nguoi_dung_id, limit = 10, offset = 0) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    ds.id,
                    ds.nguoi_dung_id,
                    ds.san_pham_id,
                    ds.ngay_them,
                    sp.ten_san_pham, 
                    sp.thuong_hieu, 
                    sp.dung_tich,
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as gia_ban,
                    (SELECT btsp.ma_sku 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1
                     ORDER BY btsp.gia_ban ASC LIMIT 1) as ma_sku,
                    (SELECT dvb.ten_don_vi 
                     FROM bien_the_san_pham btsp
                     JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1
                     ORDER BY btsp.gia_ban ASC LIMIT 1) as ten_don_vi
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                ORDER BY ds.ngay_them DESC
                LIMIT ? OFFSET ?
            `;
            db.query(query, [nguoi_dung_id, limit, offset], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Tìm kiếm sản phẩm yêu thích
    static async searchFavorites(nguoi_dung_id, searchTerm) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    ds.id,
                    ds.nguoi_dung_id,
                    ds.san_pham_id,
                    ds.ngay_them,
                    sp.ten_san_pham, 
                    sp.thuong_hieu, 
                    sp.dung_tich,
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as gia_ban,
                    (SELECT btsp.ma_sku 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1
                     ORDER BY btsp.gia_ban ASC LIMIT 1) as ma_sku,
                    (SELECT dvb.ten_don_vi 
                     FROM bien_the_san_pham btsp
                     JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1
                     ORDER BY btsp.gia_ban ASC LIMIT 1) as ten_don_vi
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? 
                  AND sp.trang_thai = 1
                  AND (sp.ten_san_pham LIKE ? OR sp.thuong_hieu LIKE ?)
                ORDER BY ds.ngay_them DESC
            `;
            const searchPattern = `%${searchTerm}%`;
            db.query(query, [nguoi_dung_id, searchPattern, searchPattern], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Lấy các sản phẩm yêu thích phổ biến
    static async getPopularFavorites(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    sp.dung_tich,
                    COUNT(ds.id) as luot_yeu_thich,
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as gia_ban
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE sp.trang_thai = 1
                GROUP BY sp.id, sp.ten_san_pham, sp.thuong_hieu, sp.dung_tich
                ORDER BY luot_yeu_thich DESC
                LIMIT ?
            `;
            db.query(query, [limit], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Lấy thống kê yêu thích theo danh mục
    static async getFavoritesByCategory(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    dm.ten_danh_muc,
                    COUNT(ds.id) as so_luong_yeu_thich
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                GROUP BY dm.id, dm.ten_danh_muc
                ORDER BY so_luong_yeu_thich DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Lấy gợi ý sản phẩm dựa trên yêu thích
    static async getRecommendations(nguoi_dung_id, limit = 5) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT DISTINCT
                    sp.id,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    sp.dung_tich,
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as gia_ban
                FROM san_pham sp
                WHERE sp.trang_thai = 1
                  AND sp.id NOT IN (
                      SELECT san_pham_id 
                      FROM danh_sach_ua_thich 
                      WHERE nguoi_dung_id = ?
                  )
                  AND (
                      sp.danh_muc_id IN (
                          SELECT DISTINCT sp2.danh_muc_id
                          FROM danh_sach_ua_thich ds
                          JOIN san_pham sp2 ON ds.san_pham_id = sp2.id
                          WHERE ds.nguoi_dung_id = ?
                      )
                      OR sp.thuong_hieu IN (
                          SELECT DISTINCT sp3.thuong_hieu
                          FROM danh_sach_ua_thich ds
                          JOIN san_pham sp3 ON ds.san_pham_id = sp3.id
                          WHERE ds.nguoi_dung_id = ?
                      )
                  )
                ORDER BY RAND()
                LIMIT ?
            `;
            db.query(query, [nguoi_dung_id, nguoi_dung_id, nguoi_dung_id, limit], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Xóa tất cả sản phẩm yêu thích của user - HOÀN THIỆN
    static async clearAllFavorites(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM danh_sach_ua_thich WHERE nguoi_dung_id = ?';
            db.query(query, [nguoi_dung_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // THÊM: Lấy danh sách user đã yêu thích sản phẩm
    static async getUsersWhoLikedProduct(san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.id,
                    nd.ho_ten,
                    nd.email,
                    ds.ngay_them
                FROM danh_sach_ua_thich ds
                JOIN nguoi_dung nd ON ds.nguoi_dung_id = nd.id
                WHERE ds.san_pham_id = ?
                ORDER BY ds.ngay_them DESC
            `;
            db.query(query, [san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Thống kê tổng quan
    static async getOverallStats() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(DISTINCT nguoi_dung_id) as total_users,
                    COUNT(DISTINCT san_pham_id) as total_products,
                    COUNT(*) as total_favorites,
                    AVG(daily_favorites.favorites_per_day) as avg_favorites_per_day
                FROM danh_sach_ua_thich ds
                JOIN (
                    SELECT 
                        DATE(ngay_them) as date,
                        COUNT(*) as favorites_per_day
                    FROM danh_sach_ua_thich
                    WHERE ngay_them >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                    GROUP BY DATE(ngay_them)
                ) daily_favorites ON DATE(ds.ngay_them) = daily_favorites.date
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0] || {});
            });
        });
    }

    // THÊM: Kiểm tra và xóa các yêu thích của sản phẩm đã bị xóa
    static async cleanupInvalidFavorites() {
        return new Promise((resolve, reject) => {
            const query = `
                DELETE ds FROM danh_sach_ua_thich ds
                LEFT JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE sp.id IS NULL OR sp.trang_thai = 0
            `;
            db.query(query, (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // THÊM: Lấy trending sản phẩm yêu thích (7 ngày gần nhất)
    static async getTrendingFavorites(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    sp.dung_tich,
                    COUNT(ds.id) as luot_yeu_thich_gan_day,
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as gia_ban
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE sp.trang_thai = 1 
                  AND ds.ngay_them >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                GROUP BY sp.id, sp.ten_san_pham, sp.thuong_hieu, sp.dung_tich
                ORDER BY luot_yeu_thich_gan_day DESC
                LIMIT ?
            `;
            db.query(query, [limit], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Lấy thống kê yêu thích theo thương hiệu
    static async getFavoritesByBrand(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.thuong_hieu,
                    COUNT(ds.id) as so_luong_yeu_thich,
                    AVG((SELECT MIN(btsp.gia_ban) 
                         FROM bien_the_san_pham btsp 
                         WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1)) as gia_trung_binh
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                GROUP BY sp.thuong_hieu
                ORDER BY so_luong_yeu_thich DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Lấy sản phẩm yêu thích mới nhất
    static async getRecentFavorites(nguoi_dung_id, limit = 5) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    ds.id,
                    ds.san_pham_id,
                    ds.ngay_them,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as gia_ban
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                ORDER BY ds.ngay_them DESC
                LIMIT ?
            `;
            db.query(query, [nguoi_dung_id, limit], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Thống kê yêu thích theo tháng
    static async getFavoritesByMonth(nguoi_dung_id, year = null) {
        return new Promise((resolve, reject) => {
            const currentYear = year || new Date().getFullYear();
            const query = `
                SELECT 
                    MONTH(ds.ngay_them) as thang,
                    COUNT(ds.id) as so_luong_yeu_thich,
                    GROUP_CONCAT(sp.ten_san_pham SEPARATOR ', ') as san_pham_yeu_thich
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? 
                  AND YEAR(ds.ngay_them) = ?
                  AND sp.trang_thai = 1
                GROUP BY MONTH(ds.ngay_them)
                ORDER BY thang
            `;
            db.query(query, [nguoi_dung_id, currentYear], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // THÊM: Export danh sách yêu thích cho user
    static async exportUserFavorites(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.ten_san_pham as 'Tên sản phẩm',
                    sp.thuong_hieu as 'Thương hiệu',
                    sp.dung_tich as 'Dung tích',
                    dm.ten_danh_muc as 'Danh mục',
                    (SELECT MIN(btsp.gia_ban) 
                     FROM bien_the_san_pham btsp 
                     WHERE btsp.san_pham_id = sp.id AND btsp.trang_thai = 1) as 'Giá (VNĐ)',
                    DATE_FORMAT(ds.ngay_them, '%d/%m/%Y %H:%i:%s') as 'Ngày thêm'
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                ORDER BY ds.ngay_them DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

  // Cập nhật method getByUserIdWithImages
static async getByUserIdWithImages(nguoi_dung_id) {
    return new Promise(async (resolve, reject) => {
        try {
            // Bước 1: Lấy danh sách sản phẩm yêu thích cơ bản
            const basicQuery = `
                SELECT 
                    ds.id,
                    ds.nguoi_dung_id,
                    ds.san_pham_id,
                    ds.ngay_them,
                    sp.ten_san_pham, 
                    sp.thuong_hieu, 
                    sp.dung_tich,
                    (SELECT MIN(btsp2.gia_ban) 
                     FROM bien_the_san_pham btsp2 
                     WHERE btsp2.san_pham_id = sp.id AND btsp2.trang_thai = 1) as gia_ban,
                    (SELECT btsp3.ma_sku 
                     FROM bien_the_san_pham btsp3 
                     WHERE btsp3.san_pham_id = sp.id AND btsp3.trang_thai = 1
                     ORDER BY btsp3.gia_ban ASC LIMIT 1) as ma_sku,
                    (SELECT dvb.ten_don_vi 
                     FROM bien_the_san_pham btsp4
                     JOIN don_vi_ban dvb ON btsp4.don_vi_ban_id = dvb.id
                     WHERE btsp4.san_pham_id = sp.id AND btsp4.trang_thai = 1
                     ORDER BY btsp4.gia_ban ASC LIMIT 1) as ten_don_vi
                FROM danh_sach_ua_thich ds
                JOIN san_pham sp ON ds.san_pham_id = sp.id
                WHERE ds.nguoi_dung_id = ? AND sp.trang_thai = 1
                ORDER BY ds.ngay_them DESC
            `;
            
            console.log('🔍 Executing getByUserIdWithImages for user:', nguoi_dung_id);
            
            db.query(basicQuery, [nguoi_dung_id], async (err, results) => {
                if (err) {
                    console.error('❌ Database error in getByUserIdWithImages:', err);
                    reject(err);
                    return;
                }
                
                console.log(`✅ Found ${results.length} favorite items`);
                
                if (results.length === 0) {
                    resolve([]);
                    return;
                }
                
                // Bước 2: Sử dụng HinhSanPham model để lấy TẤT CẢ hình ảnh
                try {
                    const HinhSanPham = require('./HinhSanPham');
                    const productIds = results.map(item => item.san_pham_id);
                    
                    // Lấy tất cả hình ảnh cho tất cả sản phẩm (không chỉ hình chính)
                    const allImagesQuery = `
                        SELECT 
                            hsp.san_pham_id,
                            hsp.duong_dan_hinh,
                            hsp.ten_hinh,
                            hsp.la_hinh_chinh,
                            hsp.thu_tu_hien_thi
                        FROM hinh_san_pham hsp
                        WHERE hsp.san_pham_id IN (${productIds.map(() => '?').join(',')})
                        ORDER BY hsp.san_pham_id, hsp.la_hinh_chinh DESC, hsp.thu_tu_hien_thi ASC
                    `;
                    
                    const allImages = await new Promise((resolveImages, rejectImages) => {
                        db.query(allImagesQuery, productIds, (err, imageResults) => {
                            if (err) rejectImages(err);
                            else resolveImages(imageResults);
                        });
                    });
                    
                    // Nhóm hình ảnh theo san_pham_id
                    const imageMap = {};
                    allImages.forEach(img => {
                        if (!imageMap[img.san_pham_id]) {
                            imageMap[img.san_pham_id] = [];
                        }
                        
                        // Xử lý đường dẫn hình ảnh
                        let imagePath = img.duong_dan_hinh;
                        if (imagePath && !imagePath.startsWith('/') && !imagePath.startsWith('http')) {
                            imagePath = '/uploads/products/' + imagePath;
                        }
                        
                        imageMap[img.san_pham_id].push({
                            duong_dan_hinh: imagePath || '/images/products/default.jpg',
                            ten_hinh: img.ten_hinh || 'Hình ảnh sản phẩm',
                            la_hinh_chinh: img.la_hinh_chinh,
                            thu_tu_hien_thi: img.thu_tu_hien_thi
                        });
                    });
                    
                    // Bước 3: Kết hợp dữ liệu và xử lý hình ảnh
                    const processedResults = results.map(item => {
                        const productImages = imageMap[item.san_pham_id] || [];
                        
                        // Tìm hình chính
                        const mainImage = productImages.find(img => img.la_hinh_chinh === 1) || productImages[0];
                        
                        // Nếu không có hình nào, tạo hình mặc định
                        if (productImages.length === 0) {
                            productImages.push({
                                duong_dan_hinh: '/images/products/default.jpg',
                                ten_hinh: 'Hình ảnh mặc định',
                                la_hinh_chinh: 1,
                                thu_tu_hien_thi: 1
                            });
                        }
                        
                        console.log(`   📸 SP ${item.san_pham_id}: ${productImages.length} hình`);
                        
                        return {
                            ...item,
                            hinh_anh_chinh: mainImage ? mainImage.duong_dan_hinh : '/images/products/default.jpg',
                            ten_hinh_chinh: mainImage ? mainImage.ten_hinh : 'Hình ảnh mặc định',
                            tat_ca_hinh_anh: productImages, // Thêm tất cả hình ảnh
                            so_luong_hinh: productImages.length
                        };
                    });
                    
                    resolve(processedResults);
                    
                } catch (imageError) {
                    console.error('❌ Error fetching images:', imageError);
                    
                    // Fallback: trả về kết quả với hình ảnh mặc định
                    const fallbackResults = results.map(item => ({
                        ...item,
                        hinh_anh_chinh: '/images/products/default.jpg',
                        ten_hinh_chinh: 'Hình ảnh mặc định',
                        tat_ca_hinh_anh: [{
                            duong_dan_hinh: '/images/products/default.jpg',
                            ten_hinh: 'Hình ảnh mặc định',
                            la_hinh_chinh: 1,
                            thu_tu_hien_thi: 1
                        }],
                        so_luong_hinh: 1
                    }));
                    
                    resolve(fallbackResults);
                }
            });
            
        } catch (error) {
            console.error('❌ Error in getByUserIdWithImages:', error);
            reject(error);
        }
    });
}
}

module.exports = DanhSachUaThich;