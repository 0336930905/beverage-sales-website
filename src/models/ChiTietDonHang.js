const db = require('../config/database');

class ChiTietDonHang {
    constructor(don_hang_id, bien_the_san_pham_id, so_luong, gia_ban, gia_giam = 0) {
        this.don_hang_id = don_hang_id;
        this.bien_the_san_pham_id = bien_the_san_pham_id;
        this.so_luong = so_luong;
        this.gia_ban = gia_ban;
        this.gia_giam = gia_giam;
        this.thanh_tien = (gia_ban - gia_giam) * so_luong;
    }

    // Tạo chi tiết đơn hàng
    static async create(orderDetailData) {
        const { don_hang_id, bien_the_san_pham_id, so_luong, gia_ban, gia_giam } = orderDetailData;
        const thanh_tien = (gia_ban - (gia_giam || 0)) * so_luong;
        
        return new Promise((resolve, reject) => {
            const query = 'INSERT INTO chi_tiet_don_hang (don_hang_id, bien_the_san_pham_id, so_luong, gia_ban, gia_giam, thanh_tien) VALUES (?, ?, ?, ?, ?, ?)';
            db.query(query, [don_hang_id, bien_the_san_pham_id, so_luong, gia_ban, gia_giam, thanh_tien], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Lấy chi tiết đơn hàng theo order ID
    static async getByOrderId(don_hang_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT ctdh.*, sp.ten_san_pham, btsp.ma_sku,
                       dvb.ten_don_vi, vl.ten_vat_lieu
                FROM chi_tiet_don_hang ctdh
                JOIN bien_the_san_pham btsp ON ctdh.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                WHERE ctdh.don_hang_id = ?
            `;
            db.query(query, [don_hang_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }
}

module.exports = ChiTietDonHang;