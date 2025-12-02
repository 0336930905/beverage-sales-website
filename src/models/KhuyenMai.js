const db = require('../config/database');
const ArrayHelper = require('../utils/arrayHelper');

class KhuyenMai {
    constructor(ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc) {
        this.ten_khuyen_mai = ten_khuyen_mai;
        this.gia_tri_giam = gia_tri_giam;
        this.ngay_bat_dau = ngay_bat_dau;
        this.ngay_ket_thuc = ngay_ket_thuc;
        this.trang_thai = 1;
    }

    // Tạo khuyến mãi mới với sản phẩm
    static async create(promotionData) {
        const { ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc, san_pham_ids } = promotionData;
        
        return new Promise((resolve, reject) => {
            // Tạo khuyến mãi trước
            const query = `INSERT INTO khuyen_mai (ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc) 
                           VALUES (?, ?, ?, ?)`;
            
            db.query(query, [ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc], (err, result) => {
                if (err) {
                    return reject(err);
                }

                const khuyenMaiId = result.insertId;

                // Xử lý san_pham_ids để đảm bảo nó là array
                const productIds = ArrayHelper.filterAndParseIds(san_pham_ids);

                // Thêm sản phẩm vào khuyến mãi nếu có
                if (productIds.length > 0) {
                    // Tạo bulk insert query
                    const values = productIds.map(productId => [khuyenMaiId, productId]);
                    const insertProductQuery = 'INSERT INTO khuyen_mai_san_pham (khuyen_mai_id, bien_the_san_pham_id) VALUES ?';
                    
                    db.query(insertProductQuery, [values], (err, productResult) => {
                        if (err) {
                            console.error('Error inserting products:', err);
                            // Nếu lỗi, xóa khuyến mãi đã tạo
                            db.query('DELETE FROM khuyen_mai WHERE id = ?', [khuyenMaiId], () => {
                                reject(err);
                            });
                        } else {
                            resolve(khuyenMaiId);
                        }
                    });
                } else {
                    resolve(khuyenMaiId);
                }
            });
        });
    }

    // Cập nhật khuyến mãi
    static async update(id, data) {
        const { ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc, san_pham_ids } = data;
        
        return new Promise((resolve, reject) => {
            // Cập nhật thông tin khuyến mãi trước
            const updateQuery = `UPDATE khuyen_mai SET 
                               ten_khuyen_mai = ?, 
                               gia_tri_giam = ?, 
                               ngay_bat_dau = ?, 
                               ngay_ket_thuc = ?
                               WHERE id = ?`;
            
            db.query(updateQuery, [ten_khuyen_mai, gia_tri_giam, ngay_bat_dau, ngay_ket_thuc, id], (err, result) => {
                if (err) {
                    return reject(err);
                }

                // Xóa các sản phẩm cũ
                const deleteQuery = 'DELETE FROM khuyen_mai_san_pham WHERE khuyen_mai_id = ?';
                db.query(deleteQuery, [id], (err) => {
                    if (err) {
                        return reject(err);
                    }

                    // Xử lý san_pham_ids để đảm bảo nó là array
                    const productIds = ArrayHelper.filterAndParseIds(san_pham_ids);

                    // Thêm sản phẩm mới nếu có
                    if (productIds.length > 0) {
                        const values = productIds.map(productId => [id, productId]);
                        const insertQuery = 'INSERT INTO khuyen_mai_san_pham (khuyen_mai_id, bien_the_san_pham_id) VALUES ?';
                        
                        db.query(insertQuery, [values], (err, insertResult) => {
                            if (err) {
                                console.error('Error inserting products on update:', err);
                                reject(err);
                            } else {
                                resolve(result);
                            }
                        });
                    } else {
                        resolve(result);
                    }
                });
            });
        });
    }

    // Lấy tất cả khuyến mãi với số lượng sản phẩm
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT km.*, 
                       COUNT(kmsp.bien_the_san_pham_id) as so_luong_san_pham
                FROM khuyen_mai km
                LEFT JOIN khuyen_mai_san_pham kmsp ON km.id = kmsp.khuyen_mai_id AND kmsp.trang_thai = 1
                WHERE km.trang_thai = 1
                GROUP BY km.id
                ORDER BY km.ngay_tao DESC
            `;
            db.query(query, (err, results) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }

    // Lấy khuyến mãi theo ID với danh sách sản phẩm
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM khuyen_mai WHERE id = ? AND trang_thai = 1';
            db.query(query, [id], (err, results) => {
                if (err) {
                    reject(err);
                } else if (results.length === 0) {
                    resolve(null);
                } else {
                    const promotion = results[0];
                    
                    // Lấy danh sách sản phẩm của khuyến mãi với hình ảnh
                    const productQuery = `
                        SELECT 
                            kmsp.bien_the_san_pham_id, 
                            btsp.ma_sku, 
                            sp.ten_san_pham, 
                            btsp.gia_ban,
                            hsp.duong_dan_hinh as hinh_anh_chinh,
                            IFNULL(kh.so_luong_ton_kho, 0) as so_luong_ton
                        FROM khuyen_mai_san_pham kmsp
                        JOIN bien_the_san_pham btsp ON kmsp.bien_the_san_pham_id = btsp.id
                        JOIN san_pham sp ON btsp.san_pham_id = sp.id
                        LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                        LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                        WHERE kmsp.khuyen_mai_id = ? AND kmsp.trang_thai = 1
                    `;
                    db.query(productQuery, [id], (err, products) => {
                        if (err) {
                            reject(err);
                        } else {
                            promotion.san_pham_list = products;
                            resolve(promotion);
                        }
                    });
                }
            });
        });
    }

    // Xóa khuyến mãi (soft delete)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE khuyen_mai SET trang_thai = 0 WHERE id = ?';
            db.query(query, [id], (err, results) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }

    // Lấy khuyến mãi đang hoạt động cho sản phẩm cụ thể
    static async getActivePromotionForProduct(bienTheSanPhamId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    km.id,
                    km.ten_khuyen_mai,
                    km.gia_tri_giam,
                    km.ngay_bat_dau,
                    km.ngay_ket_thuc,
                    km.trang_thai,
                    kmsp.trang_thai as kmsp_trang_thai
                FROM khuyen_mai km
                JOIN khuyen_mai_san_pham kmsp ON km.id = kmsp.khuyen_mai_id
                WHERE kmsp.bien_the_san_pham_id = ? 
                AND km.trang_thai = 1
                AND kmsp.trang_thai = 1
                AND km.ngay_bat_dau <= NOW()
                AND km.ngay_ket_thuc >= NOW()
                ORDER BY km.gia_tri_giam DESC
                LIMIT 1
            `;
            
            console.log('Checking promotion for variant ID:', bienTheSanPhamId);
            
            db.query(query, [bienTheSanPhamId], (err, results) => {
                if (err) {
                    console.error('Error in getActivePromotionForProduct:', err);
                    reject(err);
                } else {
                    console.log('Promotion query results:', results);
                    resolve(results[0] || null);
                }
            });
        });
    }

    // Lấy tất cả sản phẩm có khuyến mãi đang hoạt động
    static async getAllProductsWithActivePromotions() {
        return new Promise((resolve, reject) => {
            const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            const query = `
                SELECT 
                    btsp.*, 
                    sp.ten_san_pham, 
                    km.ten_khuyen_mai, 
                    km.gia_tri_giam,
                    hsp.duong_dan_hinh as hinh_anh_chinh,
                    ROUND(btsp.gia_ban * (1 - km.gia_tri_giam / 100), 0) as gia_sau_giam
                FROM bien_the_san_pham btsp
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN khuyen_mai_san_pham kmsp ON btsp.id = kmsp.bien_the_san_pham_id
                JOIN khuyen_mai km ON kmsp.khuyen_mai_id = km.id
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                WHERE km.trang_thai = 1
                AND kmsp.trang_thai = 1
                AND sp.trang_thai = 1
                AND btsp.trang_thai = 1
                AND km.ngay_bat_dau <= ?
                AND km.ngay_ket_thuc >= ?
                ORDER BY km.gia_tri_giam DESC
            `;
            db.query(query, [now, now], (err, results) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }
}

module.exports = KhuyenMai;