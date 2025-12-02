const db = require('../config/database');

class SanPham {
    constructor(ten_san_pham, mo_ta, danh_muc_id, thuong_hieu, dung_tich, nha_cung_cap = null, nha_san_xuat = null) {
        this.ten_san_pham = ten_san_pham;
        this.mo_ta = mo_ta;
        this.danh_muc_id = danh_muc_id;
        this.thuong_hieu = thuong_hieu;
        this.dung_tich = dung_tich;
        this.nha_cung_cap = nha_cung_cap;
        this.nha_san_xuat = nha_san_xuat;
        this.trang_thai = 1;
    }

    // Lấy tất cả sản phẩm với biến thể (chỉ lấy sản phẩm và biến thể đang hoạt động)
    static async getAllWithVariants() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.*,
                    dm.ten_danh_muc,
                    btsp.id as variant_id,
                    btsp.gia_ban,
                    btsp.gia_nhap,
                    btsp.ma_sku,
                    btsp.trong_luong,
                    btsp.kich_thuoc,
                    btsp.trang_thai as variant_trang_thai,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    kh.so_luong_ton_kho,
                    kh.so_luong_da_ban,
                    kh.so_luong_toi_thieu
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = b'1' AND btsp.trang_thai = b'1'
                ORDER BY sp.id DESC, btsp.id
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy sản phẩm theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT sp.*, dm.ten_danh_muc
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE sp.id = ? AND sp.trang_thai = b'1'
            `;
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Tạo sản phẩm mới
    static async create(sanPhamData) {
        const { ten_san_pham, mo_ta, danh_muc_id, thuong_hieu, dung_tich } = sanPhamData;
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO san_pham (ten_san_pham, mo_ta, danh_muc_id, thuong_hieu, dung_tich, trang_thai)
                VALUES (?, ?, ?, ?, ?, 1)
            `;
            db.query(query, [ten_san_pham, mo_ta, danh_muc_id, thuong_hieu, dung_tich], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Cập nhật sản phẩm
    static async update(id, sanPhamData) {
        const { ten_san_pham, mo_ta, danh_muc_id, thuong_hieu, dung_tich, trang_thai } = sanPhamData;
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE san_pham 
                SET ten_san_pham = ?, mo_ta = ?, danh_muc_id = ?, thuong_hieu = ?, 
                    dung_tich = ?, trang_thai = ?
                WHERE id = ?
            `;
            db.query(query, [ten_san_pham, mo_ta, danh_muc_id, thuong_hieu, dung_tich, trang_thai, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Cập nhật chỉ trạng thái sản phẩm
    static async updateStatus(id, trang_thai) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE san_pham SET trang_thai = ? WHERE id = ?';
            db.query(query, [trang_thai, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Xóa sản phẩm (soft delete)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE san_pham SET trang_thai = 0 WHERE id = ?';
            db.query(query, [id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy tất cả sản phẩm (không kèm biến thể)
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT sp.id, sp.ten_san_pham, sp.danh_muc_id, sp.thuong_hieu, sp.dung_tich, sp.trang_thai,
                       dm.ten_danh_muc
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                ORDER BY sp.ten_san_pham
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy tất cả sản phẩm đang hoạt động (cho dropdown select)
    static async getAllActive() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT sp.id, sp.ten_san_pham, sp.danh_muc_id, sp.thuong_hieu, sp.dung_tich, sp.trang_thai,
                       dm.ten_danh_muc
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE sp.trang_thai = b'1'
                ORDER BY sp.ten_san_pham
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }
}

module.exports = SanPham;