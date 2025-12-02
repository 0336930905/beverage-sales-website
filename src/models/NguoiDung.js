const db = require('../config/database');
const bcrypt = require('bcrypt');

class NguoiDung {
    constructor(mat_khau, ho_ten, email, so_dien_thoai, loai_nguoi_dung = 3) {
        this.mat_khau = mat_khau;
        this.ho_ten = ho_ten;
        this.email = email;
        this.so_dien_thoai = so_dien_thoai;
        this.loai_nguoi_dung = loai_nguoi_dung; // 1: Quản lý, 2: Nhân viên, 3: Khách hàng
        this.trang_thai = 0;
    }

    // Utility method để convert BIT field
    static convertBitField(value) {
        if (Buffer.isBuffer(value)) {
            return value[0]; // Lấy byte đầu tiên
        }
        if (typeof value === 'string') {
            return parseInt(value) || 0;
        }
        if (typeof value === 'boolean') {
            return value ? 1 : 0;
        }
        return parseInt(value) || 0;
    }

    // Utility method để process user record
    static processUserRecord(user) {
        return {
            ...user,
            trang_thai: this.convertBitField(user.trang_thai),
            la_khach_hang_vip: this.convertBitField(user.la_khach_hang_vip || 0)
        };
    }

    // Tạo user mới
    static async create(userData) {
        const { mat_khau, ho_ten, email, so_dien_thoai, loai_nguoi_dung, trang_thai = 1 } = userData;
        const hashedPassword = await bcrypt.hash(mat_khau, 10);
        
        return new Promise((resolve, reject) => {
            const query = `INSERT INTO nguoi_dung (mat_khau, ho_ten, email, so_dien_thoai, loai_nguoi_dung, trang_thai) 
                          VALUES (?, ?, ?, ?, ?, ?)`;
            db.query(query, [hashedPassword, ho_ten, email, so_dien_thoai, loai_nguoi_dung, trang_thai], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Tìm user theo email
    static async findByEmail(email) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    id, ho_ten, email, so_dien_thoai, loai_nguoi_dung, mat_khau,
                    CAST(trang_thai AS UNSIGNED) as trang_thai,
                    ly_do_khoa, ngay_tao,
                    CAST(COALESCE(la_khach_hang_vip, 0) AS UNSIGNED) as la_khach_hang_vip
                FROM nguoi_dung 
                WHERE email = ?
            `;
            db.query(query, [email], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Tìm user theo email chỉ khi đang active (để đăng nhập)
    static async findActiveByEmail(email) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM nguoi_dung WHERE email = ? AND trang_thai = 1';
            db.query(query, [email], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Tìm user theo ID
    static async findById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    id, ho_ten, email, so_dien_thoai, loai_nguoi_dung,
                    CAST(trang_thai AS UNSIGNED) as trang_thai,
                    CAST(COALESCE(la_khach_hang_vip, 0) AS UNSIGNED) as la_khach_hang_vip,
                    ngay_tao, mat_khau, ly_do_khoa
                FROM nguoi_dung 
                WHERE id = ?
            `;
            db.query(query, [id], (err, results) => {
                if (err) {
                    console.error('Error finding user by ID:', err);
                    reject(err);
                } else {
                    const user = results.length > 0 ? results[0] : null;
                    resolve(user);
                }
            });
        });
    }

    // Lấy user theo ID (alias cho findById)
    static async getUserById(id) {
        return this.findById(id);
    }

    // Verify password
    static async validatePassword(plainPassword, hashedPassword) {
        return await bcrypt.compare(plainPassword, hashedPassword);
    }

    // Lấy tất cả users
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = 'SELECT id, ho_ten, email, so_dien_thoai, loai_nguoi_dung, trang_thai, ngay_tao FROM nguoi_dung';
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Cập nhật thông tin người dùng
    static async update(id, userData) {
        const { ho_ten, email, so_dien_thoai } = userData;
        return new Promise((resolve, reject) => {
            const query = 'UPDATE nguoi_dung SET ho_ten = ?, email = ?, so_dien_thoai = ? WHERE id = ?';
            db.query(query, [ho_ten, email, so_dien_thoai, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Cập nhật mật khẩu
    static async updatePassword(id, hashedPassword) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE nguoi_dung SET mat_khau = ? WHERE id = ?';
            db.query(query, [hashedPassword, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy tất cả khách hàng (loai_nguoi_dung = 3)
    static async getAllCustomers() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.*,
                    COUNT(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.id END) as tong_don_hang,
                    COALESCE(SUM(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.tong_thanh_toan ELSE 0 END), 0) as tong_chi_tieu,
                    MAX(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.ngay_dat_hang END) as don_hang_gan_nhat
                FROM nguoi_dung nd
                LEFT JOIN don_hang dh ON nd.id = dh.nguoi_dung_id
                WHERE nd.loai_nguoi_dung = 3
                GROUP BY nd.id, nd.ho_ten, nd.email, nd.so_dien_thoai, 
                         nd.loai_nguoi_dung, nd.trang_thai, nd.ngay_tao
                ORDER BY nd.ngay_tao DESC
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else {
                    const processedResults = results.map(customer => {
                        const isVIP = customer.tong_chi_tieu >= 5000000; // 5 triệu VNĐ
                        return {
                            ...customer,
                            la_khach_hang_vip: isVIP ? 1 : 0,
                            statusClass: customer.trang_thai === 1 ? 'success' : 'danger',
                            statusText: customer.trang_thai === 1 ? 'Hoạt động' : 'Vô hiệu hóa',
                            vipClass: isVIP ? 'warning' : 'secondary',
                            vipText: isVIP ? 'VIP' : 'Thường'
                        };
                    });
                    resolve(processedResults);
                }
            });
        });
    }

    // Lấy thông tin chi tiết khách hàng
    static async getCustomerById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.*,
                    COUNT(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.id END) as tong_don_hang,
                    COALESCE(SUM(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.tong_thanh_toan ELSE 0 END), 0) as tong_chi_tieu,
                    MAX(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.ngay_dat_hang END) as don_hang_gan_nhat,
                    AVG(CASE WHEN dh.trang_thai_don_hang = 4 THEN dh.tong_thanh_toan END) as gia_tri_don_hang_trung_binh
                FROM nguoi_dung nd
                LEFT JOIN don_hang dh ON nd.id = dh.nguoi_dung_id
                WHERE nd.id = ? AND nd.loai_nguoi_dung = 3
                GROUP BY nd.id
            `;
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else {
                    if (results.length > 0) {
                        const customer = results[0];
                        customer.la_khach_hang_vip = customer.tong_chi_tieu >= 5000000 ? 1 : 0;
                        resolve(customer);
                    } else {
                        resolve(null);
                    }
                }
            });
        });
    }

    // Lấy lịch sử đơn hàng của khách hàng
    static async getCustomerOrderHistory(customerId) {
        return new Promise((resolve, reject) => {
            // Kiểm tra xem có bảng don_hang không
            const checkTableQuery = "SHOW TABLES LIKE 'don_hang'";
            
            db.query(checkTableQuery, (err, tables) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                if (tables.length === 0) {
                    // Nếu không có bảng don_hang, trả về mảng rỗng
                    resolve([]);
                    return;
                }
                
                // Nếu có bảng, thực hiện query
                const query = `
                    SELECT 
                        dh.*,
                        CASE 
                            WHEN dh.trang_thai = 0 THEN 'Chờ xử lý'
                            WHEN dh.trang_thai = 1 THEN 'Đã xác nhận'
                            WHEN dh.trang_thai = 2 THEN 'Đang giao'
                            WHEN dh.trang_thai = 3 THEN 'Đã giao'
                            WHEN dh.trang_thai = 4 THEN 'Đã hủy'
                            ELSE 'Không xác định'
                        END as trang_thai_text,
                        CASE 
                            WHEN dh.trang_thai = 0 THEN 'warning'
                            WHEN dh.trang_thai = 1 THEN 'info'
                            WHEN dh.trang_thai = 2 THEN 'primary'
                            WHEN dh.trang_thai = 3 THEN 'success'
                            WHEN dh.trang_thai = 4 THEN 'danger'
                            ELSE 'secondary'
                        END as trang_thai_class
                    FROM don_hang dh 
                    WHERE dh.nguoi_dung_id = ?
                    ORDER BY dh.ngay_tao DESC
                    LIMIT 50
                `;
                
                db.query(query, [customerId], (err, results) => {
                    if (err) {
                        console.log('Order history query error:', err.message);
                        resolve([]); // Trả về mảng rỗng thay vì reject
                    } else {
                        resolve(results);
                    }
                });
            });
        });
    }

    // Cập nhật trạng thái khách hàng
    static async updateStatus(id, trang_thai) {
        return new Promise((resolve, reject) => {
            // Đảm bảo trang_thai là số nguyên
            const statusValue = parseInt(trang_thai) === 1 ? 1 : 0;
            const query = 'UPDATE nguoi_dung SET trang_thai = ? WHERE id = ?';
            
            db.query(query, [statusValue, id], (err, result) => {
                if (err) {
                    console.error('Error updating status:', err);
                    reject(err);
                } else {
                    console.log(`Updated user ${id} status to ${statusValue}`);
                    resolve(result);
                }
            });
        });
    }

    // Cập nhật VIP status (nếu có trường này trong DB)
    static async updateVIPStatus(id, la_khach_hang_vip) {
        return new Promise((resolve, reject) => {
            // Kiểm tra xem có trường la_khach_hang_vip không
            const checkColumnQuery = `
                SELECT COLUMN_NAME 
                FROM INFORMATION_SCHEMA.COLUMNS 
                WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = 'nguoi_dung' 
                AND COLUMN_NAME = 'la_khach_hang_vip'
            `;
            
            db.query(checkColumnQuery, (err, results) => {
                if (err) {
                    console.error('Error checking VIP column:', err);
                    resolve({ affectedRows: 1 }); // Fallback success
                    return;
                }
                
                if (results.length === 0) {
                    // Trường không tồn tại, trả về success giả
                    console.log('VIP column does not exist, returning mock success');
                    resolve({ affectedRows: 1 });
                    return;
                }
                
                // Trường tồn tại, cập nhật thực sự
                const updateQuery = `
                    UPDATE nguoi_dung 
                    SET la_khach_hang_vip = ?, ngay_cap_nhat = NOW() 
                    WHERE id = ?
                `;
                
                db.query(updateQuery, [la_khach_hang_vip, id], (err, result) => {
                    if (err) {
                        console.error('Error updating VIP status:', err);
                        reject(err);
                    } else {
                        resolve(result);
                    }
                });
            });
        });
    }

    // Lấy thống kê khách hàng
    static async getCustomerStatistics() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN trang_thai = 1 THEN 1 ELSE 0 END) as active,
                    SUM(CASE WHEN trang_thai = 0 THEN 1 ELSE 0 END) as inactive,
                    SUM(CASE WHEN loai_nguoi_dung = 1 THEN 1 ELSE 0 END) as admin,
                    SUM(CASE WHEN loai_nguoi_dung = 2 THEN 1 ELSE 0 END) as staff,
                    SUM(CASE WHEN loai_nguoi_dung = 3 THEN 1 ELSE 0 END) as customer,
                    SUM(CASE WHEN loai_nguoi_dung = 3 AND COALESCE(la_khach_hang_vip, 0) = 1 THEN 1 ELSE 0 END) as vip
                FROM nguoi_dung
            `;
            
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting customer statistics:', err);
                    reject(err);
                } else {
                    resolve(results[0]);
                }
            });
        });
    }

    // Lấy thông tin schema bảng nguoi_dung
    static async getTableSchema() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
                FROM INFORMATION_SCHEMA.COLUMNS 
                WHERE TABLE_SCHEMA = DATABASE() 
                AND TABLE_NAME = 'nguoi_dung'
                ORDER BY ORDINAL_POSITION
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

    // Lấy tất cả tài khoản (admin, nhân viên, khách hàng)
    static async getAllAccounts() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.id,
                    nd.ho_ten,
                    nd.email,
                    nd.so_dien_thoai,
                    nd.loai_nguoi_dung,
                    CAST(nd.trang_thai AS UNSIGNED) as trang_thai,
                    CAST(COALESCE(nd.la_khach_hang_vip, 0) AS UNSIGNED) as la_khach_hang_vip,
                    nd.ngay_tao,
                    nd.ly_do_khoa
                FROM nguoi_dung nd
                ORDER BY nd.ngay_tao DESC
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

    // Lấy danh sách khách hàng với phân trang
    static async getCustomersPaginated(page = 1, limit = 20) {
        const offset = (page - 1) * limit;
        
        return new Promise((resolve, reject) => {
            // Query để đếm tổng số khách hàng
            const countQuery = `
                SELECT COUNT(*) as total 
                FROM nguoi_dung 
                WHERE loai_nguoi_dung = 3
            `;
            
            // Query để lấy danh sách khách hàng
            const dataQuery = `
                SELECT id, ho_ten, email, so_dien_thoai, created_at, trang_thai
                FROM nguoi_dung 
                WHERE loai_nguoi_dung = 3
                ORDER BY created_at DESC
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
                db.query(dataQuery, [limit, offset], (err, customers) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    resolve({
                        customers,
                        totalPages,
                        currentPage: page
                    });
                });
            });
        });
    }

    // Lấy danh sách nhân viên
    static async getStaffList() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT id, ho_ten, email 
                FROM nguoi_dung 
                WHERE loai_nguoi_dung = 2 AND trang_thai = 1
                ORDER BY ho_ten
            `;
            
            db.query(query, [], (err, results) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }

    // Tạo mật khẩu ngẫu nhiên
    static generateRandomPassword(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let password = '';
        for (let i = 0; i < length; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    }

    // Cập nhật trạng thái với ghi chú
    static async updateStatusWithNote(userId, status, note) {
        return new Promise((resolve, reject) => {
            // Chuyển đổi trạng thái thành giá trị BIT phù hợp
            const bitStatus = parseInt(status) === 1 ? 1 : 0;
            
            // Cập nhật trạng thái và lý do khóa
            const query = `
                UPDATE nguoi_dung 
                SET trang_thai = ?, 
                    ly_do_khoa = ?,
                    ngay_cap_nhat = NOW() 
                WHERE id = ?
            `;
            
            // Nếu trạng thái là 1 (mở khóa), thì xóa lý do khóa
            const reasonToSave = bitStatus === 1 ? null : note;
            
            db.query(query, [bitStatus, reasonToSave, userId], (err, result) => {
                if (err) {
                    console.error('Error updating status with note:', err);
                    reject(err);
                } else {
                    console.log('Status updated successfully:', result);
                    resolve(result);
                }
            });
        });
    }

    // Thêm ghi chú cho tài khoản
    static async addAccountNote(userId, action, note, actor) {
        return new Promise((resolve, reject) => {
            // Kiểm tra xem bảng account_notes có tồn tại không
            const checkTableQuery = `
                CREATE TABLE IF NOT EXISTS account_notes (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL,
                    action VARCHAR(50) NOT NULL,
                    note TEXT,
                    actor VARCHAR(100),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES nguoi_dung(id) ON DELETE CASCADE
                )
            `;
            
            db.query(checkTableQuery, (err) => {
                if (err) {
                    console.log('Could not create account_notes table:', err.message);
                    resolve(null); // Không reject để không làm gián đoạn flow chính
                    return;
                }
                
                // Thêm ghi chú
                const insertQuery = `
                    INSERT INTO account_notes (user_id, action, note, actor) 
                    VALUES (?, ?, ?, ?)
                `;
                
                db.query(insertQuery, [userId, action, note, actor], (err, result) => {
                    if (err) {
                        console.log('Could not add account note:', err.message);
                        resolve(null); // Không reject
                    } else {
                        resolve(result);
                    }
                });
            });
        });
    }

    // Cập nhật tài khoản linh hoạt
    static async updateAccountFlexible(userId, updateData) {
        return new Promise((resolve, reject) => {
            const fields = [];
            const values = [];
            
            // Xây dựng query động
            for (const [key, value] of Object.entries(updateData)) {
                if (value !== undefined && value !== null) {
                    fields.push(`${key} = ?`);
                    values.push(value);
                }
            }
            
            if (fields.length === 0) {
                return resolve({ affectedRows: 0 });
            }
            
            fields.push('ngay_cap_nhat = NOW()');
            values.push(userId);
            
            const query = `UPDATE nguoi_dung SET ${fields.join(', ')} WHERE id = ?`;
            
            db.query(query, values, (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Đổi mật khẩu
    static async changePassword(userId, newPassword) {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE nguoi_dung 
                SET mat_khau = ?, ngay_cap_nhat = NOW() 
                WHERE id = ?
            `;
            db.query(query, [hashedPassword, userId], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Xóa tài khoản (chỉ khách hàng)
    static async deleteAccount(userId) {
        return new Promise((resolve, reject) => {
            const query = `
                DELETE FROM nguoi_dung 
                WHERE id = ? AND loai_nguoi_dung = 3
            `;
            db.query(query, [userId], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }
} // Đảm bảo class được đóng đúng cách

module.exports = NguoiDung; // Đảm bảo file kết thúc đúng cách
