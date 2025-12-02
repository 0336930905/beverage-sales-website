const db = require('../config/database');

class GioHang {
    constructor(nguoi_dung_id, bien_the_san_pham_id, so_luong) {
        this.nguoi_dung_id = nguoi_dung_id;
        this.bien_the_san_pham_id = bien_the_san_pham_id;
        this.so_luong = so_luong;
    }

    // Thêm sản phẩm vào giỏ hàng
    static async addToCart(cartData) {
        const { nguoi_dung_id, bien_the_san_pham_id, so_luong } = cartData;
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO gio_hang (nguoi_dung_id, bien_the_san_pham_id, so_luong) 
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE so_luong = so_luong + VALUES(so_luong)
            `;
            db.query(query, [nguoi_dung_id, bien_the_san_pham_id, so_luong], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy giỏ hàng theo user ID với thông tin đầy đủ
    static async getByUserId(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT gh.*, sp.ten_san_pham, sp.id as san_pham_id,
                       btsp.gia_ban, btsp.ma_sku,
                       dvb.ten_don_vi, dvb.so_luong_quy_doi,
                       vl.ten_vat_lieu,
                       (gh.so_luong * btsp.gia_ban) as thanh_tien,
                       COALESCE(hsp.duong_dan_hinh, '/images/default-product.png') as hinh_anh,
                       hsp.ten_hinh
                FROM gio_hang gh
                JOIN bien_the_san_pham btsp ON gh.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                WHERE gh.nguoi_dung_id = ?
                ORDER BY gh.ngay_them DESC
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy giỏ hàng đơn giản (chỉ từ bảng gio_hang)
    static async getCartItemsOnly(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM gio_hang WHERE nguoi_dung_id = ? ORDER BY ngay_them DESC';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Xóa sản phẩm khỏi giỏ hàng
    static async removeFromCart(nguoi_dung_id, bien_the_san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM gio_hang WHERE nguoi_dung_id = ? AND bien_the_san_pham_id = ?';
            db.query(query, [nguoi_dung_id, bien_the_san_pham_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Cập nhật số lượng trong giỏ hàng
    static async updateQuantity(nguoi_dung_id, bien_the_san_pham_id, so_luong) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE gio_hang SET so_luong = ? WHERE nguoi_dung_id = ? AND bien_the_san_pham_id = ?';
            db.query(query, [so_luong, nguoi_dung_id, bien_the_san_pham_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Xóa toàn bộ giỏ hàng của user
    static async clearCart(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM gio_hang WHERE nguoi_dung_id = ?';
            db.query(query, [nguoi_dung_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Kiểm tra sản phẩm đã có trong giỏ hàng chưa
    static async checkItemExists(nguoi_dung_id, bien_the_san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM gio_hang WHERE nguoi_dung_id = ? AND bien_the_san_pham_id = ?';
            db.query(query, [nguoi_dung_id, bien_the_san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0] || null);
            });
        });
    }

    // Đếm tổng số item trong giỏ hàng
    static async getCartCount(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT SUM(so_luong) as total FROM gio_hang WHERE nguoi_dung_id = ?';
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]?.total || 0);
            });
        });
    }

    // Tính tổng giá trị giỏ hàng
    static async getCartTotal(nguoi_dung_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT SUM(gh.so_luong * btsp.gia_ban) as total
                FROM gio_hang gh
                JOIN bien_the_san_pham btsp ON gh.bien_the_san_pham_id = btsp.id
                WHERE gh.nguoi_dung_id = ?
            `;
            db.query(query, [nguoi_dung_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]?.total || 0);
            });
        });
    }
}

module.exports = GioHang;