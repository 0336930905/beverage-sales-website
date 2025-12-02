const db = require('../config/database');

class DanhMuc {
    constructor(ten_danh_muc, mo_ta) {
        this.ten_danh_muc = ten_danh_muc;
        this.mo_ta = mo_ta;
        this.trang_thai = 1;
    }

    // Helper method để convert BIT to number
    static convertBitToNumber(results) {
        return results.map(row => {
            // Convert BIT field to number
            if (row.trang_thai && typeof row.trang_thai === 'object') {
                row.trang_thai = row.trang_thai[0] === 1 ? 1 : 0;
            } else if (typeof row.trang_thai === 'boolean') {
                row.trang_thai = row.trang_thai ? 1 : 0;
            }
            return row;
        });
    }

    // Lấy tất cả danh mục
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dm.id, dm.ten_danh_muc, dm.mo_ta, 
                       CAST(dm.trang_thai AS UNSIGNED) as trang_thai,
                       COUNT(sp.id) as so_luong_san_pham
                FROM danh_muc dm
                LEFT JOIN san_pham sp ON dm.id = sp.danh_muc_id AND CAST(sp.trang_thai AS UNSIGNED) = 1
                WHERE CAST(dm.trang_thai AS UNSIGNED) = 1
                GROUP BY dm.id, dm.ten_danh_muc, dm.mo_ta, dm.trang_thai
                ORDER BY dm.ten_danh_muc
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy danh mục theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dm.id, dm.ten_danh_muc, dm.mo_ta, 
                       CAST(dm.trang_thai AS UNSIGNED) as trang_thai,
                       COUNT(sp.id) as so_luong_san_pham
                FROM danh_muc dm
                LEFT JOIN san_pham sp ON dm.id = sp.danh_muc_id AND CAST(sp.trang_thai AS UNSIGNED) = 1
                WHERE dm.id = ?
                GROUP BY dm.id, dm.ten_danh_muc, dm.mo_ta, dm.trang_thai
            `;
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Tìm kiếm danh mục
    static async search(keyword) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dm.id, dm.ten_danh_muc, dm.mo_ta, 
                       CAST(dm.trang_thai AS UNSIGNED) as trang_thai,
                       COUNT(sp.id) as so_luong_san_pham
                FROM danh_muc dm
                LEFT JOIN san_pham sp ON dm.id = sp.danh_muc_id AND CAST(sp.trang_thai AS UNSIGNED) = 1
                WHERE CAST(dm.trang_thai AS UNSIGNED) = 1 AND (
                    dm.ten_danh_muc LIKE ? OR 
                    dm.mo_ta LIKE ?
                )
                GROUP BY dm.id, dm.ten_danh_muc, dm.mo_ta, dm.trang_thai
                ORDER BY dm.ten_danh_muc
            `;
            const searchPattern = `%${keyword}%`;
            db.query(query, [searchPattern, searchPattern], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Tạo danh mục mới
    static async create(categoryData) {
        const { ten_danh_muc, mo_ta } = categoryData;
        return new Promise((resolve, reject) => {
            // Kiểm tra tên danh mục đã tồn tại chưa
            const checkQuery = 'SELECT id FROM danh_muc WHERE ten_danh_muc = ? AND CAST(trang_thai AS UNSIGNED) = 1';
            db.query(checkQuery, [ten_danh_muc], (err, results) => {
                if (err) {
                    reject(err);
                    return;
                }

                if (results.length > 0) {
                    reject(new Error('Tên danh mục đã tồn tại'));
                    return;
                }

                // Tạo danh mục mới
                const insertQuery = `
                    INSERT INTO danh_muc (ten_danh_muc, mo_ta, trang_thai) 
                    VALUES (?, ?, 1)
                `;
                db.query(insertQuery, [ten_danh_muc, mo_ta], (err, result) => {
                    if (err) reject(err);
                    else resolve(result.insertId);
                });
            });
        });
    }

    // Cập nhật danh mục
    static async update(id, categoryData) {
        const { ten_danh_muc, mo_ta } = categoryData;
        return new Promise((resolve, reject) => {
            // Kiểm tra danh mục tồn tại
            const checkQuery = 'SELECT id FROM danh_muc WHERE id = ?';
            db.query(checkQuery, [id], (err, results) => {
                if (err) {
                    reject(err);
                    return;
                }

                if (results.length === 0) {
                    reject(new Error('Danh mục không tồn tại'));
                    return;
                }

                // Kiểm tra tên danh mục trùng lặp (trừ chính nó)
                const duplicateQuery = `
                    SELECT id FROM danh_muc 
                    WHERE ten_danh_muc = ? AND id != ? AND CAST(trang_thai AS UNSIGNED) = 1
                `;
                db.query(duplicateQuery, [ten_danh_muc, id], (err, duplicateResults) => {
                    if (err) {
                        reject(err);
                        return;
                    }

                    if (duplicateResults.length > 0) {
                        reject(new Error('Tên danh mục đã tồn tại'));
                        return;
                    }

                    // Cập nhật danh mục
                    const updateQuery = `
                        UPDATE danh_muc 
                        SET ten_danh_muc = ?, mo_ta = ?
                        WHERE id = ?
                    `;
                    db.query(updateQuery, [ten_danh_muc, mo_ta, id], (err, result) => {
                        if (err) reject(err);
                        else resolve(result);
                    });
                });
            });
        });
    }

    // Xóa danh mục (soft delete)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            // Kiểm tra danh mục có sản phẩm không
            const checkProductQuery = 'SELECT COUNT(*) as count FROM san_pham WHERE danh_muc_id = ? AND CAST(trang_thai AS UNSIGNED) = 1';
            db.query(checkProductQuery, [id], (err, productResults) => {
                if (err) {
                    reject(err);
                    return;
                }

                if (productResults[0].count > 0) {
                    reject(new Error('Không thể xóa danh mục có sản phẩm'));
                    return;
                }

                // Xóa danh mục
                const deleteQuery = 'UPDATE danh_muc SET trang_thai = 0 WHERE id = ?';
                db.query(deleteQuery, [id], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });
        });
    }

    // Khôi phục danh mục
    static async restore(id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE danh_muc SET trang_thai = 1 WHERE id = ?';
            db.query(query, [id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy danh mục đã xóa
    static async getDeleted() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dm.id, dm.ten_danh_muc, dm.mo_ta, 
                       CAST(dm.trang_thai AS UNSIGNED) as trang_thai,
                       COUNT(sp.id) as so_luong_san_pham
                FROM danh_muc dm
                LEFT JOIN san_pham sp ON dm.id = sp.danh_muc_id
                WHERE CAST(dm.trang_thai AS UNSIGNED) = 0
                GROUP BY dm.id, dm.ten_danh_muc, dm.mo_ta, dm.trang_thai
                ORDER BY dm.id DESC
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Thống kê danh mục
    static async getStatistics() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(CASE WHEN CAST(trang_thai AS UNSIGNED) = 1 THEN 1 END) as tong_danh_muc,
                    COUNT(CASE WHEN CAST(trang_thai AS UNSIGNED) = 0 THEN 1 END) as danh_muc_da_xoa
                FROM danh_muc
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve({
                    tong_danh_muc: results[0].tong_danh_muc,
                    danh_muc_cha: results[0].tong_danh_muc,
                    danh_muc_con: 0,
                    danh_muc_da_xoa: results[0].danh_muc_da_xoa
                });
            });
        });
    }

    // Sắp xếp thứ tự danh mục
    static async updateOrder(categoryOrders) {
        return new Promise((resolve, reject) => {
            if (!Array.isArray(categoryOrders) || categoryOrders.length === 0) {
                resolve();
                return;
            }

            let updatePromises = categoryOrders.map((item, index) => {
                return new Promise((resolveUpdate, rejectUpdate) => {
                    const query = 'UPDATE danh_muc SET thu_tu = ? WHERE id = ?';
                    db.query(query, [index + 1, item.id], (err, result) => {
                        if (err) rejectUpdate(err);
                        else resolveUpdate(result);
                    });
                });
            });

            Promise.all(updatePromises)
                .then(() => resolve())
                .catch(err => reject(err));
        });
    }

    // Kiểm tra slug tồn tại
    static async checkSlugExists(slug, excludeId = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT id FROM danh_muc WHERE slug = ? AND CAST(trang_thai AS UNSIGNED) = 1';
            let params = [slug];

            if (excludeId) {
                query += ' AND id != ?';
                params.push(excludeId);
            }

            db.query(query, params, (err, results) => {
                if (err) reject(err);
                else resolve(results.length > 0);
            });
        });
    }

    // Generate slug từ tên danh mục
    static generateSlug(name) {
        return name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Bỏ dấu tiếng Việt
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9\s-]/g, '') // Chỉ giữ lại chữ, số, space và dấu gạch ngang
            .replace(/\s+/g, '-') // Thay space bằng dấu gạch ngang
            .replace(/-+/g, '-') // Loại bỏ dấu gạch ngang liên tiếp
            .trim('-'); // Loại bỏ dấu gạch ngang ở đầu và cuối
    }

    // Lấy tất cả danh mục cho dropdown (không phân trang)
    static async getAllForSelect() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT id, ten_danh_muc
                FROM danh_muc 
                WHERE CAST(trang_thai AS UNSIGNED) = 1
                ORDER BY ten_danh_muc
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Kiểm tra danh mục có tồn tại và đang hoạt động
    static async exists(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT id FROM danh_muc WHERE id = ? AND CAST(trang_thai AS UNSIGNED) = 1';
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results.length > 0);
            });
        });
    }
} // <-- Đóng class DanhMuc

module.exports = DanhMuc; // <-- Xuất class để sử dụng ở nơi khác