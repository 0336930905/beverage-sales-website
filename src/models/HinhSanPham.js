const db = require('../config/database');

class HinhSanPham {
    constructor(san_pham_id, duong_dan_hinh, ten_hinh, la_hinh_chinh, thu_tu_hien_thi) {
        this.san_pham_id = san_pham_id;
        this.duong_dan_hinh = duong_dan_hinh;
        this.ten_hinh = ten_hinh || null;
        this.la_hinh_chinh = la_hinh_chinh || 0;
        this.thu_tu_hien_thi = thu_tu_hien_thi || 1;
    }

    // Tạo hình ảnh sản phẩm mới
    static async create(imageData) {
        const { san_pham_id, duong_dan_hinh, ten_hinh, la_hinh_chinh, thu_tu_hien_thi } = imageData;
        
        return new Promise((resolve, reject) => {
            // Nếu đây là hình chính, đặt tất cả hình khác của sản phẩm thành không phái hình chính
            if (la_hinh_chinh == 1) {
                db.query('UPDATE hinh_san_pham SET la_hinh_chinh = 0 WHERE san_pham_id = ?', [san_pham_id], (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    // Tiếp tục thêm hình mới
                    insertImage();
                });
            } else {
                // Thêm hình mới
                insertImage();
            }
            
            function insertImage() {
                const query = `
                    INSERT INTO hinh_san_pham 
                    (san_pham_id, duong_dan_hinh, ten_hinh, la_hinh_chinh, thu_tu_hien_thi) 
                    VALUES (?, ?, ?, ?, ?)
                `;
                
                db.query(
                    query, 
                    [san_pham_id, duong_dan_hinh, ten_hinh, la_hinh_chinh, thu_tu_hien_thi], 
                    (err, result) => {
                        if (err) reject(err);
                        else resolve(result.insertId);
                    }
                );
            }
        });
    }
    
    // Lấy tất cả hình ảnh của sản phẩm
    static async getByProductId(san_pham_id) {
        return new Promise((resolve, reject) => {
            const checkTableQuery = "SHOW TABLES LIKE 'hinh_san_pham'";
            
            db.query(checkTableQuery, (err, tables) => {
                if (err) {
                    resolve([]);
                    return;
                }
                
                if (tables.length === 0) {
                    resolve([]);
                    return;
                }
                
                const query = 'SELECT * FROM hinh_san_pham WHERE san_pham_id = ? ORDER BY la_hinh_chinh DESC';
                db.query(query, [san_pham_id], (err, results) => {
                    if (err) {
                        resolve([]);
                    } else {
                        resolve(results);
                    }
                });
            });
        });
    }
    
    // Lấy hình ảnh theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM hinh_san_pham WHERE id = ?';
            
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }
    
    // Cập nhật thông tin hình ảnh
    static async update(id, imageData) {
        const { san_pham_id, ten_hinh, la_hinh_chinh, thu_tu_hien_thi } = imageData;
        
        return new Promise((resolve, reject) => {
            // Nếu đây là hình chính, đặt tất cả hình KHÁC của sản phẩm thành không phải hình chính
            if (la_hinh_chinh == 1) {
                db.query('UPDATE hinh_san_pham SET la_hinh_chinh = 0 WHERE san_pham_id = ? AND id != ?', [san_pham_id, id], (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    // Tiếp tục cập nhật hình này
                    updateImage();
                });
            } else {
                // Cập nhật hình
                updateImage();
            }
            
            function updateImage() {
                const query = `
                    UPDATE hinh_san_pham 
                    SET ten_hinh = ?, la_hinh_chinh = ?, thu_tu_hien_thi = ?
                    WHERE id = ?
                `;
                
                db.query(query, [ten_hinh, la_hinh_chinh, thu_tu_hien_thi, id], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            }
        });
    }
    
    // Xóa hình ảnh
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM hinh_san_pham WHERE id = ?';
            
            db.query(query, [id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }
    
    // Lấy hình ảnh chính của sản phẩm
    static async getMainImageByProductId(san_pham_id) {
        return new Promise((resolve, reject) => {
            // Kiểm tra xem có bảng hinh_san_pham không
            const checkTableQuery = "SHOW TABLES LIKE 'hinh_san_pham'";
            
            db.query(checkTableQuery, (err, tables) => {
                if (err) {
                    resolve(null);
                    return;
                }
                
                if (tables.length === 0) {
                    // Nếu không có bảng, trả về null
                    resolve(null);
                    return;
                }
                
                // Nếu có bảng, thực hiện query
                const query = 'SELECT * FROM hinh_san_pham WHERE san_pham_id = ? AND la_hinh_chinh = 1 LIMIT 1';
                db.query(query, [san_pham_id], (err, results) => {
                    if (err) {
                        resolve(null);
                    } else {
                        resolve(results[0] || null);
                    }
                });
            });
        });
    }
    
    // Cập nhật thứ tự hiển thị của nhiều hình ảnh
    static async updateOrder(imageOrders) {
        return new Promise((resolve, reject) => {
            if (!Array.isArray(imageOrders) || imageOrders.length === 0) {
                resolve();
                return;
            }
            
            const promises = imageOrders.map(item => {
                return new Promise((resolveUpdate, rejectUpdate) => {
                    const query = 'UPDATE hinh_san_pham SET thu_tu_hien_thi = ? WHERE id = ?';
                    db.query(query, [item.order, item.id], (err, result) => {
                        if (err) rejectUpdate(err);
                        else resolveUpdate(result);
                    });
                });
            });
            
            Promise.all(promises)
                .then(() => resolve())
                .catch(err => reject(err));
        });
    }
    
    // Lấy thống kê về hình ảnh
    static async getStatistics() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as totalImages,
                    SUM(la_hinh_chinh = 1) as mainImages,
                    COUNT(DISTINCT san_pham_id) as productsWithImages,
                    (
                        SELECT COUNT(*) FROM san_pham
                        WHERE id NOT IN (
                            SELECT DISTINCT san_pham_id FROM hinh_san_pham
                        ) AND trang_thai = 1
                    ) as productsWithoutImages
                FROM hinh_san_pham
            `;
            
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }
    
    // Lấy tất cả hình ảnh kèm thông tin sản phẩm
    static async getAllWithProductInfo() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT sp.id, sp.ten_san_pham, COUNT(hinh.id) as image_count
                FROM san_pham sp
                LEFT JOIN hinh_san_pham hinh ON sp.id = hinh.san_pham_id
                WHERE sp.trang_thai = 1
                GROUP BY sp.id, sp.ten_san_pham
                ORDER BY sp.id DESC
            `;
            
            db.query(query, async (err, results) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                try {
                    // Lấy thêm danh sách hình ảnh cho mỗi sản phẩm
                    for (let i = 0; i < results.length; i++) {
                        if (results[i].image_count > 0) {
                            const images = await this.getByProductId(results[i].id);
                            results[i].images = images;
                        } else {
                            results[i].images = [];
                        }
                    }
                    
                    resolve(results);
                } catch (error) {
                    reject(error);
                }
            });
        });
    }

    // Thêm method để lấy hình ảnh chính của nhiều sản phẩm
    static async getMainImagesForProducts(productIds) {
        return new Promise((resolve, reject) => {
            if (!productIds || productIds.length === 0) {
                resolve([]);
                return;
            }
            
            const placeholders = productIds.map(() => '?').join(',');
            const query = `
                SELECT san_pham_id, duong_dan_hinh, ten_hinh
                FROM hinh_san_pham 
                WHERE san_pham_id IN (${placeholders}) AND la_hinh_chinh = 1
            `;
            
            db.query(query, productIds, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Thêm method để lấy tất cả hình ảnh của nhiều sản phẩm với thông tin đầy đủ
    static async getAllImagesForProducts(productIds) {
        return new Promise((resolve, reject) => {
            if (!productIds || productIds.length === 0) {
                resolve([]);
                return;
            }
            
            const placeholders = productIds.map(() => '?').join(',');
            const query = `
                SELECT 
                    hsp.san_pham_id,
                    hsp.duong_dan_hinh,
                    hsp.ten_hinh,
                    hsp.la_hinh_chinh,
                    hsp.thu_tu_hien_thi,
                    sp.ten_san_pham
                FROM hinh_san_pham hsp
                JOIN san_pham sp ON hsp.san_pham_id = sp.id
                WHERE hsp.san_pham_id IN (${placeholders}) AND sp.trang_thai = 1
                ORDER BY hsp.san_pham_id, hsp.la_hinh_chinh DESC, hsp.thu_tu_hien_thi ASC
            `;
            
            db.query(query, productIds, (err, results) => {
                if (err) reject(err);
                else {
                    // Nhóm hình ảnh theo sản phẩm
                    const groupedImages = {};
                    results.forEach(image => {
                        if (!groupedImages[image.san_pham_id]) {
                            groupedImages[image.san_pham_id] = [];
                        }
                        groupedImages[image.san_pham_id].push(image);
                    });
                    resolve(groupedImages);
                }
            });
        });
    }

    // Thêm method để kiểm tra và thêm hình ảnh mặc định cho sản phẩm
    static async ensureDefaultImages(productIds) {
        return new Promise((resolve, reject) => {
            if (!productIds || productIds.length === 0) {
                resolve([]);
                return;
            }
            
            const placeholders = productIds.map(() => '?').join(',');
            const query = `
                SELECT sp.id, sp.ten_san_pham,
                       CASE 
                           WHEN hsp.san_pham_id IS NULL THEN '/images/products/default.jpg'
                           ELSE hsp.duong_dan_hinh
                       END as hinh_anh_chinh
                FROM san_pham sp
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                WHERE sp.id IN (${placeholders}) AND sp.trang_thai = 1
            `;
            
            db.query(query, productIds, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Cập nhật đường dẫn hình ảnh
    static async updateImagePath(id, newPath) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE hinh_san_pham SET duong_dan_hinh = ? WHERE id = ?';
            
            db.query(query, [newPath, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Reset tất cả ảnh của sản phẩm về không phải ảnh chính
    static async resetMainImages(san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE hinh_san_pham SET la_hinh_chinh = 0 WHERE san_pham_id = ?';
            db.query(query, [san_pham_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }
}

module.exports = HinhSanPham;