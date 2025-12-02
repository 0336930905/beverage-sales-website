const db = require('../config/database');
const ChiTietDonHang = require('./ChiTietDonHang');
const KhoHang = require('./KhoHang');
const LichSuKhoHang = require('./LichSuKhoHang');

class DonHang {
    // Mapping phương thức thanh toán
    static PAYMENT_METHODS = {
        'cod': 1,        // Cash on Delivery
        'vnpay': 2,      // VNPay
        'momo': 3,       // MoMo
        'bank': 4        // Banking/Chuyển khoản
    };

    static PAYMENT_METHOD_NAMES = {
        1: 'Thanh toán khi nhận hàng (COD)',
        2: 'VNPay',
        3: 'MoMo', 
        4: 'Chuyển khoản ngân hàng'
    };

    constructor(ma_don_hang, nguoi_dung_id, dia_chi_giao_hang_id, tong_tien, tien_giam_gia = 0, phi_van_chuyen = 0) {
        this.ma_don_hang = ma_don_hang;
        this.nguoi_dung_id = nguoi_dung_id;
        this.dia_chi_giao_hang_id = dia_chi_giao_hang_id;
        this.tong_tien = tong_tien;
        this.tien_giam_gia = tien_giam_gia;
        this.phi_van_chuyen = phi_van_chuyen;
        this.tong_thanh_toan = tong_tien - tien_giam_gia + phi_van_chuyen;
        this.trang_thai_don_hang = 1; // Chờ xử lý
        this.phuong_thuc_thanh_toan = null; // Chưa xác định
        this.trang_thai_thanh_toan = 0; // Chưa thanh toán
        this.ghi_chu = null;
        this.ngay_dat_hang = new Date();
        this.ngay_giao_hang = null;
    }

    // Tạo đơn hàng mới
    static async create(orderData) {
        const { nguoi_dung_id, dia_chi_giao_hang_id, tong_tien, tien_giam_gia, phi_van_chuyen, phuong_thuc_thanh_toan, ghi_chu } = orderData;
        const tong_thanh_toan = tong_tien - (tien_giam_gia || 0) + (phi_van_chuyen || 0);
        
        // Tự động tạo mã đơn hàng
        const ma_don_hang = orderData.ma_don_hang || this.generateOrderCode();
        
        // Chuyển đổi phương thức thanh toán từ string sang int
        const paymentMethodId = this.PAYMENT_METHODS[phuong_thuc_thanh_toan] || 1;
        
        return new Promise((resolve, reject) => {
            const query = `INSERT INTO don_hang (ma_don_hang, nguoi_dung_id, dia_chi_giao_hang_id, tong_tien, tien_giam_gia, phi_van_chuyen, tong_thanh_toan, phuong_thuc_thanh_toan, ghi_chu) 
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
            db.query(query, [ma_don_hang, nguoi_dung_id, dia_chi_giao_hang_id, tong_tien, tien_giam_gia, phi_van_chuyen, tong_thanh_toan, paymentMethodId, ghi_chu], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Tạo mã đơn hàng tự động
    static generateOrderCode() {
        const now = new Date();
        const year = now.getFullYear().toString().slice(-2);
        const month = (now.getMonth() + 1).toString().padStart(2, '0');
        const day = now.getDate().toString().padStart(2, '0');
        const timestamp = now.getTime().toString().slice(-6);
        return `DH${year}${month}${day}${timestamp}`;
    }

    // Lấy đơn hàng theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dh.*, nd.ho_ten, nd.email, nd.so_dien_thoai,
                       dc.ten_nguoi_nhan, dc.so_dien_thoai as sdt_nhan_hang, 
                       dc.dia_chi_chi_tiet, dc.phuong_xa, dc.quan_huyen, dc.tinh_thanh
                FROM don_hang dh
                LEFT JOIN nguoi_dung nd ON dh.nguoi_dung_id = nd.id
                LEFT JOIN dia_chi dc ON dh.dia_chi_giao_hang_id = dc.id
                WHERE dh.id = ?
            `;
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else {
                    const result = results[0];
                    if (result) {
                        // Thêm tên phương thức thanh toán
                        result.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[result.phuong_thuc_thanh_toan];
                    }
                    resolve(result);
                }
            });
        });
    }

    // Lấy tất cả đơn hàng
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dh.*, nd.ho_ten, nd.email
                FROM don_hang dh
                LEFT JOIN nguoi_dung nd ON dh.nguoi_dung_id = nd.id
                ORDER BY dh.ngay_dat_hang DESC
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else {
                    // Thêm tên phương thức thanh toán cho mỗi đơn hàng
                    results.forEach(order => {
                        order.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[order.phuong_thuc_thanh_toan];
                    });
                    resolve(results);
                }
            });
        });
    }

    // Lấy đơn hàng theo user ID
    static async getByUserId(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dh.*, nd.ho_ten
                FROM don_hang dh
                LEFT JOIN nguoi_dung nd ON dh.nguoi_dung_id = nd.id
                WHERE dh.nguoi_dung_id = ?
                ORDER BY dh.ngay_dat_hang DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else {
                    // Thêm tên phương thức thanh toán
                    results.forEach(order => {
                        order.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[order.phuong_thuc_thanh_toan];
                    });
                    resolve(results);
                }
            });
        });
    }

    // Lấy đơn hàng theo ID và người dùng
    static async getByIdAndUser(id, nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM don_hang WHERE id = ? AND nguoi_dung_id = ?';
            db.query(query, [id, nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else {
                    const result = results[0];
                    if (result) {
                        result.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[result.phuong_thuc_thanh_toan];
                    }
                    resolve(result);
                }
            });
        });
    }

    // Cập nhật trạng thái đơn hàng (cải tiến)
    static async updateStatus(id, trang_thai, ly_do = null) {
        return new Promise((resolve, reject) => {
            // SỬA: Đây là đơn hàng, không phải đánh giá
            const query = `UPDATE don_hang SET trang_thai_don_hang = ? WHERE id = ?`;
            
            console.log(`Updating order ${id} to status: ${trang_thai}`);
            
            db.query(query, [trang_thai, id], (err, result) => {
                if (err) {
                    console.error('Update order status error:', err);
                    reject(err);
                } else {
                    console.log(`Update result: ${result.affectedRows} rows affected`);
                    resolve(result.affectedRows > 0);
                }
            });
        });
    }

    // Cập nhật trạng thái đơn hàng với xử lý kho hàng và thanh toán
    static async updateStatusWithInventory(id, trang_thai, staff_id, ly_do = null) {
        return new Promise(async (resolve, reject) => {
            try {
                // 1. Lấy thông tin đơn hàng hiện tại
                const currentOrder = await this.getById(id);
                if (!currentOrder) {
                    throw new Error('Không tìm thấy đơn hàng');
                }

                const oldStatus = parseInt(currentOrder.trang_thai_don_hang);
                const newStatus = parseInt(trang_thai);

                // 2. Kiểm tra logic trạng thái
                if (oldStatus === newStatus) {
                    throw new Error('Trạng thái đơn hàng không thay đổi');
                }

                // 3. Lấy chi tiết đơn hàng
                const orderDetails = await ChiTietDonHang.getByOrderId(id);
                if (!orderDetails || orderDetails.length === 0) {
                    throw new Error('Không tìm thấy chi tiết đơn hàng');
                }

                // 4. Xử lý theo trạng thái mới
                switch (newStatus) {
                    case 2: // Đã xác nhận - Trừ kho
                        if (oldStatus !== 1) {
                            throw new Error('Chỉ có thể xác nhận đơn hàng ở trạng thái "Chờ xử lý"');
                        }
                        await this._processInventoryDeduction(orderDetails, staff_id, id);
                        break;

                    case 4: // Hoàn thành - Cập nhật trạng thái thanh toán
                        if (![2, 3].includes(oldStatus)) {
                            throw new Error('Chỉ có thể hoàn thành đơn hàng đã được xác nhận hoặc đang giao');
                        }
                        await this._updatePaymentStatus(id);
                        break;

                    case 5: // Hủy đơn hàng - Hoàn kho
                        if (oldStatus >= 3) {
                            throw new Error('Không thể hủy đơn hàng đang giao hoặc đã hoàn thành');
                        }
                        if (oldStatus === 2) {
                            // Nếu đã xác nhận thì cần hoàn kho
                            await this._processInventoryRestore(orderDetails, staff_id, id, ly_do);
                        }
                        break;
                }

                // 5. Cập nhật trạng thái đơn hàng
                const updateQuery = ly_do ? 
                    'UPDATE don_hang SET trang_thai_don_hang = ?, ly_do_huy = ? WHERE id = ?' :
                    'UPDATE don_hang SET trang_thai_don_hang = ? WHERE id = ?';
                
                const updateParams = ly_do ? [trang_thai, ly_do, id] : [trang_thai, id];

                db.query(updateQuery, updateParams, (err, result) => {
                    if (err) {
                        console.error('Update order status error:', err);
                        reject(err);
                    } else {
                        console.log(`Order ${id} status updated from ${oldStatus} to ${newStatus}`);
                        resolve({
                            success: true,
                            oldStatus,
                            newStatus,
                            affectedRows: result.affectedRows
                        });
                    }
                });

            } catch (error) {
                console.error('Update order status with inventory error:', error);
                reject(error);
            }
        });
    }

    // Private method: Trừ kho khi xác nhận đơn hàng
    static async _processInventoryDeduction(orderDetails, staff_id, order_id) {
        for (const detail of orderDetails) {
            const bien_the_san_pham_id = detail.bien_the_san_pham_id;
            const so_luong = detail.so_luong;

            // Kiểm tra tồn kho
            const stockInfo = await KhoHang.getByVariantId(bien_the_san_pham_id);
            if (!stockInfo) {
                throw new Error(`Không tìm thấy thông tin kho cho sản phẩm ${detail.ten_san_pham}`);
            }

            if (parseInt(stockInfo.so_luong_ton_kho) < parseInt(so_luong)) {
                throw new Error(`Không đủ hàng trong kho cho sản phẩm ${detail.ten_san_pham}. Tồn kho: ${stockInfo.so_luong_ton_kho}, Yêu cầu: ${so_luong}`);
            }

            // Trừ kho
            await KhoHang.xuatKho(bien_the_san_pham_id, so_luong, true);

            // Ghi lịch sử kho
            await LichSuKhoHang.create({
                bien_the_san_pham_id,
                loai: 'xuat',
                so_luong,
                ghi_chu: `Xuất kho cho đơn hàng #${order_id} - Xác nhận đơn hàng`,
                nguoi_thuc_hien: staff_id
            });
        }
    }

    // Private method: Hoàn kho khi hủy đơn hàng
    static async _processInventoryRestore(orderDetails, staff_id, order_id, ly_do) {
        for (const detail of orderDetails) {
            const bien_the_san_pham_id = detail.bien_the_san_pham_id;
            const so_luong = detail.so_luong;

            // Hoàn kho
            await KhoHang.nhapKho(bien_the_san_pham_id, so_luong);

            // Ghi lịch sử kho
            await LichSuKhoHang.create({
                bien_the_san_pham_id,
                loai: 'nhap',
                so_luong,
                ghi_chu: `Hoàn kho do hủy đơn hàng #${order_id}. Lý do: ${ly_do || 'Không có'}`,
                nguoi_thuc_hien: staff_id
            });
        }
    }

    // Private method: Cập nhật trạng thái thanh toán khi hoàn thành
    static async _updatePaymentStatus(order_id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE don_hang SET trang_thai_thanh_toan = 1 WHERE id = ?';
            db.query(query, [order_id], (err, result) => {
                if (err) {
                    reject(err);
                } else {
                    console.log(`Payment status updated for order ${order_id}`);
                    resolve(result);
                }
            });
        });
    }

    // Generate order code
    static generateOrderCode() {
        const timestamp = Date.now().toString();
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `DH${timestamp}${random}`;
    }

    // Đếm tổng số đơn hàng của người dùng
    static async countByUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT COUNT(*) as count FROM don_hang WHERE nguoi_dung_id = ?';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count);
            });
        });
    }

    // Đếm đơn hàng theo người dùng và trạng thái
    static async countByUserAndStatus(nguoi_dung_id, trang_thai_don_hang) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT COUNT(*) as count FROM don_hang WHERE nguoi_dung_id = ? AND trang_thai_don_hang = ?';
            db.query(query, [nguoi_dung_id, trang_thai_don_hang], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count);
            });
        });
    }

    // Lấy đơn hàng gần đây của người dùng
    static async getRecentByUser(nguoi_dung_id, limit = 5) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT * FROM don_hang 
                WHERE nguoi_dung_id = ? 
                ORDER BY ngay_dat_hang DESC 
                LIMIT ?
            `;
            db.query(query, [nguoi_dung_id, limit], (err, results) => {
                if (err) reject(err);
                else {
                    results.forEach(order => {
                        order.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[order.phuong_thuc_thanh_toan];
                    });
                    resolve(results);
                }
            });
        });
    }

    // Lấy đơn hàng của một người dùng với phân trang
    static async getByUser(nguoi_dung_id, limit = 10, offset = 0) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT * FROM don_hang 
                WHERE nguoi_dung_id = ? 
                ORDER BY ngay_dat_hang DESC 
                LIMIT ? OFFSET ?
            `;
            db.query(query, [nguoi_dung_id, limit, offset], (err, results) => {
                if (err) reject(err);
                else {
                    results.forEach(order => {
                        order.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[order.phuong_thuc_thanh_toan];
                    });
                    resolve(results);
                }
            });
        });
    }

    // Hủy đơn hàng với lý do (cập nhật)
    static async cancelWithReason(id, ly_do_huy) {
        return new Promise((resolve, reject) => {
            // Kiểm tra xem cột ngay_cap_nhat có tồn tại không
            const checkColumnQuery = `
                SELECT COLUMN_NAME 
                FROM INFORMATION_SCHEMA.COLUMNS 
                WHERE TABLE_NAME = 'don_hang' 
                AND COLUMN_NAME = 'ngay_cap_nhat'
                AND TABLE_SCHEMA = DATABASE()
            `;
            
            db.query(checkColumnQuery, (err, results) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                let updateQuery;
                if (results.length > 0) {
                    // Cột ngay_cap_nhat tồn tại
                    updateQuery = `
                        UPDATE don_hang 
                        SET trang_thai_don_hang = 5, 
                            ly_do_huy = ?,
                            ngay_cap_nhat = CURRENT_TIMESTAMP
                        WHERE id = ?
                    `;
                } else {
                    // Cột ngay_cap_nhat không tồn tại
                    updateQuery = `
                        UPDATE don_hang 
                        SET trang_thai_don_hang = 5, 
                            ly_do_huy = ?
                        WHERE id = ?
                    `;
                }
                
                db.query(updateQuery, [ly_do_huy, id], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });
        });
    }

    // Phương thức đơn giản hơn (không cần ngay_cap_nhat)
    static async cancelOrder(id, ly_do_huy) {
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE don_hang 
                SET trang_thai_don_hang = 5, 
                    ly_do_huy = ?
                WHERE id = ?
            `;
            db.query(query, [ly_do_huy, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // THÊM: Method mới để đếm chỉ đơn hàng hoàn thành
    static async countCompletedByUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT COUNT(*) as count FROM don_hang WHERE nguoi_dung_id = ? AND trang_thai_don_hang = 4';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].count);
            });
        });
    }

    // THÊM: Method mới để lấy tổng chi tiêu chỉ từ đơn hàng hoàn thành
    static async getTotalSpentByUser(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COALESCE(SUM(tong_thanh_toan), 0) as totalSpent 
                FROM don_hang 
                WHERE nguoi_dung_id = ? AND trang_thai_don_hang = 4
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0].totalSpent);
            });
        });
    }

    // THÊM: Method mới để lấy thống kê đơn hàng hoàn thành
    static async getCompletedOrderStats(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as totalOrders,
                    COALESCE(SUM(tong_thanh_toan), 0) as totalSpent,
                    COALESCE(AVG(tong_thanh_toan), 0) as avgOrderValue,
                    MAX(ngay_dat_hang) as lastOrderDate
                FROM don_hang 
                WHERE nguoi_dung_id = ? AND trang_thai_don_hang = 4
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0] || { totalOrders: 0, totalSpent: 0, avgOrderValue: 0, lastOrderDate: null });
            });
        });
    }

    // THÊM: Method để lấy thống kê theo trạng thái
    static async getOrderStatsByStatus(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    trang_thai_don_hang,
                    COUNT(*) as count,
                    COALESCE(SUM(tong_thanh_toan), 0) as total_amount
                FROM don_hang 
                WHERE nguoi_dung_id = ?
                GROUP BY trang_thai_don_hang
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else {
                    // Convert to object for easier access
                    const stats = {
                        pending: 0,      // Chờ xử lý (1)
                        confirmed: 0,    // Đã xác nhận (2)
                        shipping: 0,     // Đang giao (3)
                        completed: 0,    // Hoàn thành (4)
                        cancelled: 0     // Đã hủy (5)
                    };
                    
                    results.forEach(row => {
                        switch(row.trang_thai_don_hang) {
                            case 1: stats.pending = row.count; break;
                            case 2: stats.confirmed = row.count; break;
                            case 3: stats.shipping = row.count; break;
                            case 4: stats.completed = row.count; break;
                            case 5: stats.cancelled = row.count; break;
                        }
                    });
                    
                    resolve(stats);
                }
            });
        });
    }

    // THÊM: Method để lấy đơn hàng theo trạng thái
    static async getByUserAndStatus(nguoi_dung_id, trang_thai_don_hang, limit = 10, offset = 0) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT * FROM don_hang 
                WHERE nguoi_dung_id = ? AND trang_thai_don_hang = ?
                ORDER BY ngay_dat_hang DESC 
                LIMIT ? OFFSET ?
            `;
            db.query(query, [nguoi_dung_id, trang_thai_don_hang, limit, offset], (err, results) => {
                if (err) reject(err);
                else {
                    results.forEach(order => {
                        order.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[order.phuong_thuc_thanh_toan];
                    });
                    resolve(results);
                }
            });
        });
    }

  static async canCancelOrder(id, nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT trang_thai_don_hang 
                FROM don_hang 
                WHERE id = ? AND nguoi_dung_id = ?
            `;
            db.query(query, [id, nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else {
                    if (results.length === 0) {
                        resolve(false); // Đơn hàng không tồn tại hoặc không thuộc về user
                    } else {
                        // Chỉ được hủy khi đơn hàng ở trạng thái chờ xử lý (1) hoặc đã xác nhận (2)
                        const status = results[0].trang_thai_don_hang;
                        resolve(status === 1 || status === 2);
                    }
                }
            });
        });
    }

    // THÊM: Method để lấy trạng thái readable
    static getStatusText(status) {
        const statusMap = {
            1: 'Chờ xử lý',
            2: 'Đã xác nhận',
            3: 'Đang giao hàng',
            4: 'Hoàn thành',
            5: 'Đã hủy'
        };
        return statusMap[status] || 'Không xác định';
    }

    // THÊM: Method để lấy class CSS cho trạng thái
    static getStatusClass(status) {
        const classMap = {
            1: 'warning',     // Chờ xử lý - màu vàng
            2: 'info',        // Đã xác nhận - màu xanh nhạt
            3: 'primary',     // Đang giao - màu xanh đậm
            4: 'success',     // Hoàn thành - màu xanh lá
            5: 'danger'       // Đã hủy - màu đỏ
        };
        return classMap[status] || 'secondary';
    }

    // Lấy danh sách đơn hàng với phân trang cho nhân viên
    static async getPaginated(page = 1, limit = 20, status = null) {
        const offset = (page - 1) * limit;
        
        return new Promise((resolve, reject) => {
            // Query để đếm tổng số đơn hàng
            let countQuery = `
                SELECT COUNT(*) as total 
                FROM don_hang dh
                INNER JOIN nguoi_dung nd ON dh.nguoi_dung_id = nd.id
            `;
            
            // Query để lấy danh sách đơn hàng với thông tin khách hàng
            let dataQuery = `
                SELECT 
                    dh.*,
                    nd.ho_ten,
                    nd.email,
                    nd.so_dien_thoai,
                    pt.ten_phuong_thuc as ten_phuong_thuc_thanh_toan
                FROM don_hang dh
                INNER JOIN nguoi_dung nd ON dh.nguoi_dung_id = nd.id
                LEFT JOIN phuong_thuc_thanh_toan pt ON dh.phuong_thuc_thanh_toan = pt.id
            `;
            
            let queryParams = [];
            
            // Thêm filter theo trạng thái nếu có
            if (status !== null) {
                countQuery += ` WHERE dh.trang_thai_don_hang = ?`;
                dataQuery += ` WHERE dh.trang_thai_don_hang = ?`;
                queryParams.push(status);
            }
            
            dataQuery += ` ORDER BY dh.ngay_dat_hang DESC LIMIT ? OFFSET ?`;
            
            // Thực hiện query đếm
            db.query(countQuery, queryParams, (err, countResult) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                const totalOrders = countResult[0].total;
                const totalPages = Math.ceil(totalOrders / limit);
                
                // Thực hiện query lấy dữ liệu
                const dataParams = [...queryParams, limit, offset];
                db.query(dataQuery, dataParams, (err, orders) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    resolve({
                        orders,
                        totalPages,
                        totalOrders,
                        currentPage: page
                    });
                });
            });
        });
    }

    // Lấy đơn hàng theo customer ID
    static async getByCustomerId(customerId) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT dh.*, pt.ten_phuong_thuc as ten_phuong_thuc_thanh_toan
                FROM don_hang dh
                LEFT JOIN phuong_thuc_thanh_toan pt ON dh.phuong_thuc_thanh_toan = pt.id
                WHERE dh.nguoi_dung_id = ?
                ORDER BY dh.ngay_dat_hang DESC
            `;
            db.query(query, [customerId], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy đơn hàng của khách hàng với bộ lọc thời gian
    static async getByUserWithFilter(nguoi_dung_id, filterConditions = {}, limit = 10, offset = 0) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT * FROM don_hang 
                WHERE nguoi_dung_id = ?
            `;
            let queryParams = [nguoi_dung_id];

            // Thêm filter thời gian nếu có
            if (filterConditions.dateRange) {
                query += ` AND ngay_dat_hang >= ? AND ngay_dat_hang <= ?`;
                queryParams.push(filterConditions.dateRange.start);
                queryParams.push(filterConditions.dateRange.end);
            }

            query += ` ORDER BY ngay_dat_hang DESC LIMIT ? OFFSET ?`;
            queryParams.push(limit, offset);

            console.log('🔍 [MODEL] getByUserWithFilter query:', query);
            console.log('🔍 [MODEL] getByUserWithFilter params:', queryParams);

            db.query(query, queryParams, (err, results) => {
                if (err) {
                    console.error('❌ [MODEL] Error in getByUserWithFilter:', err);
                    reject(err);
                } else {
                    console.log(`📋 [MODEL] getByUserWithFilter returned ${results.length} results`);
                    results.forEach(order => {
                        order.ten_phuong_thuc_thanh_toan = this.PAYMENT_METHOD_NAMES[order.phuong_thuc_thanh_toan];
                    });
                    resolve(results);
                }
            });
        });
    }

    // Đếm số đơn hàng của khách hàng với bộ lọc thời gian
    static async countByUserWithFilter(nguoi_dung_id, filterConditions = {}) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT COUNT(*) as count FROM don_hang 
                WHERE nguoi_dung_id = ?
            `;
            let queryParams = [nguoi_dung_id];

            // Thêm filter thời gian nếu có
            if (filterConditions.dateRange) {
                query += ` AND ngay_dat_hang >= ? AND ngay_dat_hang <= ?`;
                queryParams.push(filterConditions.dateRange.start);
                queryParams.push(filterConditions.dateRange.end);
            }

            console.log('🔍 [MODEL] countByUserWithFilter query:', query);
            console.log('🔍 [MODEL] countByUserWithFilter params:', queryParams);

            db.query(query, queryParams, (err, results) => {
                if (err) {
                    console.error('❌ [MODEL] Error in countByUserWithFilter:', err);
                    reject(err);
                } else {
                    const count = results[0].count;
                    console.log(`📊 [MODEL] countByUserWithFilter returned: ${count}`);
                    resolve(count);
                }
            });
        });
    }
}

module.exports = DonHang;