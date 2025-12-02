const db = require('../config/database');

class DiaChi {
    constructor(nguoi_dung_id, ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, la_dia_chi_mac_dinh = 0) {
        this.nguoi_dung_id = nguoi_dung_id;
        this.ten_nguoi_nhan = ten_nguoi_nhan;
        this.so_dien_thoai = so_dien_thoai;
        this.dia_chi_chi_tiet = dia_chi_chi_tiet;
        this.phuong_xa = phuong_xa;
        this.quan_huyen = quan_huyen;
        this.tinh_thanh = tinh_thanh;
        this.la_dia_chi_mac_dinh = la_dia_chi_mac_dinh;
    }

    // Tạo địa chỉ mới
    static async create(addressData) {
        const { nguoi_dung_id, ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, la_dia_chi_mac_dinh } = addressData;
        
        return new Promise(async (resolve, reject) => {
            try {
                // Nếu là địa chỉ mặc định, bỏ mặc định các địa chỉ khác
                if (la_dia_chi_mac_dinh == 1) {
                    await this.unsetDefaultForUser(nguoi_dung_id);
                }
                
                const query = `INSERT INTO dia_chi (nguoi_dung_id, ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, la_dia_chi_mac_dinh) 
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
                const isDefault = la_dia_chi_mac_dinh == 1 ? 1 : 0;
                db.query(query, [nguoi_dung_id, ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, isDefault], (err, result) => {
                    if (err) reject(err);
                    else resolve(result.insertId);
                });
            } catch (error) {
                reject(error);
            }
        });
    }

    // Lấy địa chỉ theo user ID
    static async getByUserId(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM dia_chi WHERE nguoi_dung_id = ? ORDER BY la_dia_chi_mac_dinh DESC, id DESC';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy địa chỉ theo user ID (alias cho getByUserId)
    static async getByUser(nguoi_dung_id) {
        return this.getByUserId(nguoi_dung_id);
    }

    // Lấy địa chỉ mặc định của người dùng
    static async getDefaultByUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM dia_chi WHERE nguoi_dung_id = ? AND la_dia_chi_mac_dinh = b\'1\' LIMIT 1';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0] || null);
            });
        });
    }

    // Lấy địa chỉ theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM dia_chi WHERE id = ?';
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Cập nhật địa chỉ
    static async update(id, addressData) {
        const { ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, la_dia_chi_mac_dinh } = addressData;
        
        return new Promise(async (resolve, reject) => {
            try {
                // Nếu là địa chỉ mặc định, bỏ mặc định các địa chỉ khác
                if (la_dia_chi_mac_dinh == 1) {
                    const address = await this.getById(id);
                    if (address) {
                        await this.unsetDefaultForUser(address.nguoi_dung_id);
                    }
                }
                
                const query = `UPDATE dia_chi SET ten_nguoi_nhan = ?, so_dien_thoai = ?, dia_chi_chi_tiet = ?, phuong_xa = ?, quan_huyen = ?, tinh_thanh = ?, la_dia_chi_mac_dinh = ? 
                               WHERE id = ?`;
                const isDefault = la_dia_chi_mac_dinh == 1 ? 1 : 0;
                
                db.query(query, [ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, isDefault, id], (err, result) => {
                    if (err) {
                        console.error('Database error in DiaChi.update:', err);
                        reject(err);
                    } else {
                        resolve(result);
                    }
                });
            } catch (error) {
                console.error('Error in DiaChi.update:', error);
                reject(error);
            }
        });
    }

    // Xóa địa chỉ
    static async delete(id) {
        return new Promise((resolve, reject) => {
            // First check if this address is being used by any orders
            const checkQuery = 'SELECT COUNT(*) as count FROM don_hang WHERE dia_chi_giao_hang_id = ?';
            db.query(checkQuery, [id], (err, results) => {
                if (err) {
                    console.error('Error checking address usage:', err);
                    reject(err);
                    return;
                }
                
                const usageCount = results[0].count;
                if (usageCount > 0) {
                    const error = new Error(`Không thể xóa địa chỉ này vì đang được sử dụng bởi ${usageCount} đơn hàng`);
                    error.code = 'ADDRESS_IN_USE';
                    reject(error);
                    return;
                }
                
                // If not used, proceed with deletion
                const deleteQuery = 'DELETE FROM dia_chi WHERE id = ?';
                db.query(deleteQuery, [id], (err, result) => {
                    if (err) {
                        console.error('Error deleting address:', err);
                        reject(err);
                    } else {
                        resolve(result);
                    }
                });
            });
        });
    }

    // Bỏ mặc định tất cả địa chỉ của user
    static async unsetDefaultForUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE dia_chi SET la_dia_chi_mac_dinh = b\'0\' WHERE nguoi_dung_id = ?';
            db.query(query, [nguoi_dung_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Đặt địa chỉ làm mặc định
    static async setDefault(id) {
        return new Promise(async (resolve, reject) => {
            try {
                const address = await this.getById(id);
                if (address) {
                    await this.unsetDefaultForUser(address.nguoi_dung_id);
                    const query = 'UPDATE dia_chi SET la_dia_chi_mac_dinh = b\'1\' WHERE id = ?';
                    db.query(query, [id], (err, result) => {
                        if (err) reject(err);
                        else resolve(result);
                    });
                } else {
                    reject(new Error('Address not found'));
                }
            } catch (error) {
                reject(error);
            }
        });
    }

    // Lấy địa chỉ đầy đủ (formatted)
    static getFullAddress(address) {
        if (!address) return '';
        return `${address.dia_chi_chi_tiet}, ${address.phuong_xa}, ${address.quan_huyen}, ${address.tinh_thanh}`;
    }

    // Đếm số lượng địa chỉ của user
    static async countByUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT COUNT(*) as count FROM dia_chi WHERE nguoi_dung_id = ?';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count);
            });
        });
    }

    // Kiểm tra xem địa chỉ có thể xóa được không
    static async canDelete(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT COUNT(*) as count FROM don_hang WHERE dia_chi_giao_hang_id = ?';
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count === 0);
            });
        });
    }

    // Lấy số lượng đơn hàng sử dụng địa chỉ
    static async getOrderCount(id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT COUNT(*) as count FROM don_hang WHERE dia_chi_giao_hang_id = ?';
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count);
            });
        });
    }
}

module.exports = DiaChi;