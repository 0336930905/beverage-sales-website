const db = require('../config/database');

class HoTro {
    // Mapping loại hỗ trợ
    static SUPPORT_TYPES = {
        1: 'Khiếu nại',
        2: 'Góp ý', 
        3: 'Hỏi đáp'
    };

    // Mapping trạng thái
    static STATUS_TYPES = {
        1: 'Mới',
        2: 'Đang xử lý',
        3: 'Đã xử lý', 
        4: 'Đóng'
    };

    // THÊM: Mapping class cho trạng thái
    static STATUS_CLASSES = {
        1: 'warning',    // Mới
        2: 'info',       // Đang xử lý  
        3: 'success',    // Đã xử lý
        4: 'secondary'   // Đóng
    };

    // Lấy tất cả yêu cầu hỗ trợ
    static async getAll(limit = null, offset = 0) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       nd_xu_ly.ho_ten as ten_nguoi_xu_ly
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                LEFT JOIN nguoi_dung nd_xu_ly ON ht.nguoi_xu_ly_id = nd_xu_ly.id
                ORDER BY ht.ngay_tao DESC
            `;
            
            const params = [];
            if (limit) {
                query += ` LIMIT ? OFFSET ?`;
                params.push(limit, offset);
            }
            
            db.query(query, params, (err, results) => {
                if (err) {
                    console.error('HoTro getAll error:', err);
                    reject(err);
                } else {
                    const processedResults = results.map(item => ({
                        ...item,
                        loai_ho_tro_text: HoTro.SUPPORT_TYPES[item.loai_ho_tro],
                        trang_thai_text: HoTro.STATUS_TYPES[item.trang_thai],
                        trang_thai_class: HoTro.STATUS_CLASSES[item.trang_thai]
                    }));
                    resolve(processedResults);
                }
            });
        });
    }

    // Lấy theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       nd_xu_ly.ho_ten as ten_nguoi_xu_ly,
                       nd_xu_ly.email as email_nguoi_xu_ly
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                LEFT JOIN nguoi_dung nd_xu_ly ON ht.nguoi_xu_ly_id = nd_xu_ly.id
                WHERE ht.id = ?
            `;
            
            db.query(query, [id], (err, results) => {
                if (err) {
                    console.error('HoTro getById error:', err);
                    reject(err);
                } else {
                    if (results.length > 0) {
                        const result = results[0];
                        result.loai_ho_tro_text = HoTro.SUPPORT_TYPES[result.loai_ho_tro];
                        result.trang_thai_text = HoTro.STATUS_TYPES[result.trang_thai];
                        result.trang_thai_class = HoTro.STATUS_CLASSES[result.trang_thai];
                        resolve(result);
                    } else {
                        resolve(null);
                    }
                }
            });
        });
    }

    // Lấy với filter
    static async getFiltered(status = null, type = null, search = null, limit = 20, offset = 0) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       nd_xu_ly.ho_ten as ten_nguoi_xu_ly
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                LEFT JOIN nguoi_dung nd_xu_ly ON ht.nguoi_xu_ly_id = nd_xu_ly.id
                WHERE 1=1
            `;
            const params = [];

            if (status) {
                query += ' AND ht.trang_thai = ?';
                params.push(parseInt(status));
            }

            if (type) {
                query += ' AND ht.loai_ho_tro = ?';
                params.push(parseInt(type));
            }

            if (search) {
                query += ' AND (ht.tieu_de LIKE ? OR ht.noi_dung LIKE ? OR nd.ho_ten LIKE ? OR nd.email LIKE ?)';
                const searchPattern = `%${search}%`;
                params.push(searchPattern, searchPattern, searchPattern, searchPattern);
            }

            query += ' ORDER BY ht.ngay_tao DESC LIMIT ? OFFSET ?';
            params.push(limit, offset);

            db.query(query, params, (err, results) => {
                if (err) {
                    console.error('HoTro getFiltered error:', err);
                    reject(err);
                } else {
                    const processedResults = results.map(item => ({
                        ...item,
                        loai_ho_tro_text: HoTro.SUPPORT_TYPES[item.loai_ho_tro],
                        trang_thai_text: HoTro.STATUS_TYPES[item.trang_thai],
                        trang_thai_class: HoTro.STATUS_CLASSES[item.trang_thai]
                    }));
                    resolve(processedResults);
                }
            });
        });
    }

    // Đếm với filter
    static async countFiltered(status = null, type = null, search = null) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT COUNT(*) as count
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                WHERE 1=1
            `;
            const params = [];

            if (status) {
                query += ' AND ht.trang_thai = ?';
                params.push(parseInt(status));
            }

            if (type) {
                query += ' AND ht.loai_ho_tro = ?';
                params.push(parseInt(type));
            }

            if (search) {
                query += ' AND (ht.tieu_de LIKE ? OR ht.noi_dung LIKE ? OR nd.ho_ten LIKE ? OR nd.email LIKE ?)';
                const searchPattern = `%${search}%`;
                params.push(searchPattern, searchPattern, searchPattern, searchPattern);
            }

            db.query(query, params, (err, results) => {
                if (err) {
                    console.error('HoTro countFiltered error:', err);
                    reject(err);
                } else {
                    resolve(results[0].count);
                }
            });
        });
    }

    // Lấy thống kê
    static async getStatistics() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN trang_thai = 1 THEN 1 ELSE 0 END) as new_requests,
                    SUM(CASE WHEN trang_thai = 2 THEN 1 ELSE 0 END) as processing,
                    SUM(CASE WHEN trang_thai = 3 THEN 1 ELSE 0 END) as resolved,
                    SUM(CASE WHEN trang_thai = 4 THEN 1 ELSE 0 END) as closed,
                    SUM(CASE WHEN loai_ho_tro = 1 THEN 1 ELSE 0 END) as complaints,
                    SUM(CASE WHEN loai_ho_tro = 2 THEN 1 ELSE 0 END) as suggestions,
                    SUM(CASE WHEN loai_ho_tro = 3 THEN 1 ELSE 0 END) as inquiries
                FROM ho_tro
            `;
            
            db.query(query, (err, results) => {
                if (err) {
                    console.error('HoTro getStatistics error:', err);
                    reject(err);
                } else {
                    resolve(results[0]);
                }
            });
        });
    }

    // Cập nhật trạng thái
    static async updateStatus(id, trang_thai, nguoi_xu_ly_id = null, phan_hoi = null) {
        return new Promise((resolve, reject) => {
            let query = `UPDATE ho_tro SET trang_thai = ?`;
            let params = [trang_thai];

            if (nguoi_xu_ly_id) {
                query += `, nguoi_xu_ly_id = ?`;
                params.push(nguoi_xu_ly_id);
            }

            if (phan_hoi) {
                query += `, phan_hoi_nhan_vien = ?`;
                params.push(phan_hoi);
            }

            if (trang_thai === 3) { // Đã xử lý
                query += `, ngay_xu_ly = NOW()`;
            }

            query += ` WHERE id = ?`;
            params.push(id);

            db.query(query, params, (err, result) => {
                if (err) {
                    console.error('HoTro updateStatus error:', err);
                    reject(err);
                } else {
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Cập nhật phản hồi
    static async updateResponse(id, nguoi_xu_ly_id, phan_hoi) {
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE ho_tro 
                SET trang_thai = 3, nguoi_xu_ly_id = ?, phan_hoi_nhan_vien = ?, ngay_xu_ly = NOW()
                WHERE id = ?
            `;

            db.query(query, [nguoi_xu_ly_id, phan_hoi, id], (err, result) => {
                if (err) {
                    console.error('HoTro updateResponse error:', err);
                    reject(err);
                } else {
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Lấy theo User ID
    static async getByUserId(userId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       nd_xu_ly.ho_ten as ten_nguoi_xu_ly
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                LEFT JOIN nguoi_dung nd_xu_ly ON ht.nguoi_xu_ly_id = nd_xu_ly.id
                WHERE ht.nguoi_dung_id = ?
                ORDER BY ht.ngay_tao DESC
            `;
            
            db.query(query, [userId], (err, results) => {
                if (err) {
                    console.error('HoTro getByUserId error:', err);
                    reject(err);
                } else {
                    const processedResults = results.map(item => ({
                        ...item,
                        loai_ho_tro_text: HoTro.SUPPORT_TYPES[item.loai_ho_tro],
                        trang_thai_text: HoTro.STATUS_TYPES[item.trang_thai],
                        trang_thai_class: HoTro.STATUS_CLASSES[item.trang_thai]
                    }));
                    resolve(processedResults);
                }
            });
        });
    }

    // Lấy yêu cầu hỗ trợ theo ID và User ID (bảo mật)
    static async getByIdAndUser(id, userId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       nd_xu_ly.ho_ten as ten_nguoi_xu_ly,
                       nd_xu_ly.email as email_nguoi_xu_ly
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                LEFT JOIN nguoi_dung nd_xu_ly ON ht.nguoi_xu_ly_id = nd_xu_ly.id
                WHERE ht.id = ? AND ht.nguoi_dung_id = ?
            `;
            
            db.query(query, [id, userId], (err, results) => {
                if (err) {
                    console.error('HoTro getByIdAndUser error:', err);
                    reject(err);
                } else {
                    if (results.length > 0) {
                        const result = results[0];
                        result.loai_ho_tro_text = HoTro.SUPPORT_TYPES[result.loai_ho_tro];
                        result.trang_thai_text = HoTro.STATUS_TYPES[result.trang_thai];
                        result.trang_thai_class = HoTro.STATUS_CLASSES[result.trang_thai];
                        resolve(result);
                    } else {
                        resolve(null);
                    }
                }
            });
        });
    }

    // Thêm đánh giá cho yêu cầu hỗ trợ
    static async addRating(supportId, rating, comment) {
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE ho_tro 
                SET danh_gia = ?, binh_luan_danh_gia = ?, ngay_danh_gia = NOW()
                WHERE id = ?
            `;
            
            db.query(query, [rating, comment, supportId], (err, results) => {
                if (err) {
                    console.error('HoTro addRating error:', err);
                    reject(err);
                } else {
                    resolve(results.affectedRows > 0);
                }
            });
        });
    }

    // Tạo yêu cầu hỗ trợ mới
    static async create(data) {
        return new Promise((resolve, reject) => {
            const { nguoi_dung_id, tieu_de, noi_dung, loai_ho_tro } = data;
            
            const query = `
                INSERT INTO ho_tro (nguoi_dung_id, tieu_de, noi_dung, loai_ho_tro, trang_thai, ngay_tao)
                VALUES (?, ?, ?, ?, 1, NOW())
            `;
            
            db.query(query, [nguoi_dung_id, tieu_de, noi_dung, loai_ho_tro], (err, results) => {
                if (err) {
                    console.error('HoTro create error:', err);
                    reject(err);
                } else {
                    resolve(results.insertId);
                }
            });
        });
    }

    // Lấy danh sách hỗ trợ với phân trang
    static async getPaginated(page = 1, limit = 20) {
        const offset = (page - 1) * limit;
        
        return new Promise((resolve, reject) => {
            // Query để đếm tổng số yêu cầu hỗ trợ
            const countQuery = `
                SELECT COUNT(*) as total 
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
            `;
            
            // Query để lấy danh sách hỗ trợ
            const dataQuery = `
                SELECT ht.*, 
                       nd.ho_ten as ten_nguoi_dung,
                       nd.email as email_nguoi_dung,
                       nd_xu_ly.ho_ten as ten_nguoi_xu_ly
                FROM ho_tro ht
                JOIN nguoi_dung nd ON ht.nguoi_dung_id = nd.id
                LEFT JOIN nguoi_dung nd_xu_ly ON ht.nguoi_xu_ly_id = nd_xu_ly.id
                ORDER BY ht.ngay_tao DESC
                LIMIT ? OFFSET ?
            `;
            
            // Thực hiện query đếm
            db.query(countQuery, [], (err, countResult) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                const totalCount = countResult[0].total;
                const totalPages = Math.ceil(totalCount / limit);
                
                // Thực hiện query lấy dữ liệu
                db.query(dataQuery, [limit, offset], (err, supportTickets) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    resolve({
                        supportTickets,
                        totalPages,
                        currentPage: page
                    });
                });
            });
        });
    }
}

module.exports = HoTro;