const db = require('../config/database');

class LichSuKhoHang {
    constructor(bien_the_san_pham_id, loai, so_luong, ghi_chu, nguoi_thuc_hien) {
        this.bien_the_san_pham_id = bien_the_san_pham_id;
        this.loai = loai; // 'nhap' hoặc 'xuat'
        this.so_luong = so_luong;
        this.ghi_chu = ghi_chu;
        this.nguoi_thuc_hien = nguoi_thuc_hien;
        this.ngay_thuc_hien = new Date();
    }

    // Tạo mới lịch sử kho hàng
    static async create(historyData) {
        const { bien_the_san_pham_id, loai, so_luong, ghi_chu, nguoi_thuc_hien } = historyData;
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO lich_su_kho_hang 
                (bien_the_san_pham_id, loai, so_luong, ghi_chu, nguoi_thuc_hien, ngay_thuc_hien)
                VALUES (?, ?, ?, ?, ?, NOW())
            `;
            db.query(query, [bien_the_san_pham_id, loai, so_luong, ghi_chu, nguoi_thuc_hien], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Lấy lịch sử nhập kho
    static async getNhapKhoHistory(limit = 20) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ls.*, 
                       btsp.ma_sku,
                       btsp.trang_thai,
                       sp.ten_san_pham,
                       dvb.ten_don_vi,
                       vl.ten_vat_lieu,
                       nd.ho_ten as ten_nguoi_thuc_hien
                FROM lich_su_kho_hang ls
                JOIN bien_the_san_pham btsp ON ls.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN nguoi_dung nd ON ls.nguoi_thuc_hien = nd.id
                WHERE ls.loai = 'nhap'
                ORDER BY ls.ngay_thuc_hien DESC
                LIMIT ?
            `;
            db.query(query, [limit], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy lịch sử xuất kho
    static async getXuatKhoHistory(limit = 20) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ls.*, 
                       btsp.ma_sku,
                       btsp.trang_thai,
                       sp.ten_san_pham,
                       dvb.ten_don_vi,
                       vl.ten_vat_lieu,
                       nd.ho_ten as ten_nguoi_thuc_hien
                FROM lich_su_kho_hang ls
                JOIN bien_the_san_pham btsp ON ls.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN nguoi_dung nd ON ls.nguoi_thuc_hien = nd.id
                WHERE ls.loai = 'xuat'
                ORDER BY ls.ngay_thuc_hien DESC
                LIMIT ?
            `;
            db.query(query, [limit], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy lịch sử theo biến thể sản phẩm
    static async getHistoryByVariantId(bien_the_san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ls.*, 
                       nd.ho_ten as ten_nguoi_thuc_hien,
                       sp.ten_san_pham,
                       btsp.gia_ban,
                       btsp.trang_thai,
                       dvb.ten_don_vi,
                       vl.ten_vat_lieu
                FROM lich_su_kho_hang ls
                LEFT JOIN nguoi_dung nd ON ls.nguoi_thuc_hien = nd.id
                LEFT JOIN bien_the_san_pham btsp ON ls.bien_the_san_pham_id = btsp.id
                LEFT JOIN san_pham sp ON btsp.san_pham_id = sp.id
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                WHERE ls.bien_the_san_pham_id = ?
                ORDER BY ls.ngay_thuc_hien DESC
            `;
            db.query(query, [bien_the_san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy lịch sử kho hàng theo filter
    static async getHistory({filter = 'all', fromDate = '', toDate = '', productId = '', limit = 100}) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT ls.*, 
                       btsp.ma_sku,
                       btsp.trang_thai,
                       sp.ten_san_pham,
                       dvb.ten_don_vi,
                       vl.ten_vat_lieu,
                       nd.ho_ten as ten_nguoi_thuc_hien
                FROM lich_su_kho_hang ls
                JOIN bien_the_san_pham btsp ON ls.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN nguoi_dung nd ON ls.nguoi_thuc_hien = nd.id
                WHERE 1=1
            `;
            
            const queryParams = [];
            
            // Filter theo loại
            if (filter !== 'all') {
                query += ` AND ls.loai = ?`;
                queryParams.push(filter);
            }
            
            // Filter theo ngày
            if (fromDate) {
                query += ` AND ls.ngay_thuc_hien >= ?`;
                queryParams.push(fromDate + ' 00:00:00');
            }
            
            if (toDate) {
                query += ` AND ls.ngay_thuc_hien <= ?`;
                queryParams.push(toDate + ' 23:59:59');
            }
            
            // Filter theo sản phẩm
            if (productId) {
                query += ` AND ls.bien_the_san_pham_id = ?`;
                queryParams.push(productId);
            }
            
            // Sắp xếp và giới hạn
            query += ` ORDER BY ls.ngay_thuc_hien DESC LIMIT ?`;
            queryParams.push(limit);
            
            db.query(query, queryParams, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }
}

module.exports = LichSuKhoHang;