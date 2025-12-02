const db = require('../config/database');

class BienTheSanPham {
    constructor(san_pham_id, don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap, ma_sku, trong_luong, kich_thuoc) {
        this.san_pham_id = san_pham_id;
        this.don_vi_ban_id = don_vi_ban_id;
        this.vat_lieu_id = vat_lieu_id;
        this.gia_ban = gia_ban;
        this.gia_nhap = gia_nhap;
        this.ma_sku = ma_sku;
        this.trong_luong = trong_luong;
        this.kich_thuoc = kich_thuoc;
        this.trang_thai = 1; // Default active status
    }

    // Tạo biến thể sản phẩm mới
    static async create(variantData) {
        const { san_pham_id, don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap, ma_sku, trong_luong, kich_thuoc } = variantData;
        
        // Kiểm tra vat_lieu_id bắt buộc
        if (!vat_lieu_id) {
            throw new Error('Vật liệu là trường bắt buộc');
        }
        
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO bien_the_san_pham 
                (san_pham_id, don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap, ma_sku, trong_luong, kich_thuoc, trang_thai)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `;
            db.query(query, [san_pham_id, don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap, ma_sku, trong_luong, kich_thuoc], (err, result) => {
                if (err) {
                    if (err.code === 'ER_DUP_ENTRY') {
                        if (err.sqlMessage.includes('UNIQUE')) {
                            reject(new Error('Biến thể với sản phẩm, đơn vị bán và vật liệu này đã tồn tại'));
                        } else if (err.sqlMessage.includes('ma_sku')) {
                            reject(new Error('Mã SKU đã tồn tại'));
                        } else {
                            reject(new Error('Dữ liệu trùng lặp'));
                        }
                    } else {
                        reject(err);
                    }
                } else {
                    resolve(result.insertId);
                }
            });
        });
    }

    // Lấy biến thể sản phẩm theo ID
    static async getById(id) {
        return new Promise((resolve, reject) => {
            const query = `SELECT * FROM bien_the_san_pham WHERE id = ? AND trang_thai = b'1'`;
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Cập nhật biến thể sản phẩm
    static async update(id, variantData) {
        const { don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap, ma_sku, trong_luong, kich_thuoc } = variantData;
        return new Promise((resolve, reject) => {
            const query = `UPDATE bien_the_san_pham SET don_vi_ban_id = ?, vat_lieu_id = ?, gia_ban = ?, gia_nhap = ?, ma_sku = ?, trong_luong = ?, kich_thuoc = ? 
                           WHERE id = ?`;
            db.query(query, [don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap, ma_sku, trong_luong, kich_thuoc, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Xóa biến thể sản phẩm (soft delete)
    static async delete(id) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE bien_the_san_pham SET trang_thai = 0 WHERE id = ?';
            db.query(query, [id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy tất cả biến thể sản phẩm
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM bien_the_san_pham WHERE trang_thai = b\'1\'';
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy biến thể theo sản phẩm
    static async getByProductId(san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT btsp.*, dvb.ten_don_vi, vl.ten_vat_lieu, kh.so_luong_ton_kho, kh.so_luong_da_ban
                FROM bien_the_san_pham btsp
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE btsp.san_pham_id = ? AND btsp.trang_thai = b'1'
                ORDER BY btsp.id
            `;
            db.query(query, [san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Cập nhật trạng thái biến thể
    static async updateStatus(id, trang_thai) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE bien_the_san_pham SET trang_thai = ? WHERE id = ?';
            db.query(query, [trang_thai, id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Lấy tất cả biến thể với thông tin sản phẩm và tồn kho
    static async getAllWithProductInfo() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    btsp.id,
                    btsp.trang_thai,
                    btsp.ma_sku,
                    btsp.gia_ban,
                    btsp.gia_nhap,
                    sp.id as san_pham_id,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    hsp.duong_dan_hinh as hinh_anh_chinh,
                    dm.ten_danh_muc,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    IFNULL(kh.so_luong_ton_kho, 0) as so_luong_ton_kho,
                    IFNULL(kh.so_luong_da_ban, 0) as so_luong_da_ban,
                    IFNULL(kh.so_luong_toi_thieu, 10) as so_luong_toi_thieu
                FROM bien_the_san_pham btsp
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                WHERE sp.trang_thai = b'1' AND btsp.trang_thai = b'1'
                ORDER BY sp.ten_san_pham, btsp.ma_sku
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

    // Lấy chi tiết biến thể theo ID
    static async getDetailById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    btsp.*,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    sp.danh_muc_id,
                    dm.ten_danh_muc,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu
                FROM bien_the_san_pham btsp
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                WHERE btsp.id = ?
            `;
            db.query(query, [id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }
}

module.exports = BienTheSanPham;