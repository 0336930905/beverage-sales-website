const db = require('../config/database');

class KhoHang {
    constructor(bien_the_san_pham_id, so_luong_ton_kho, so_luong_da_ban, so_luong_toi_thieu) {
        this.bien_the_san_pham_id = bien_the_san_pham_id;
        this.so_luong_ton_kho = so_luong_ton_kho;
        this.so_luong_da_ban = so_luong_da_ban || 0;
        this.so_luong_toi_thieu = so_luong_toi_thieu || 10;
    }

    // Lấy thông tin kho hàng theo biến thể sản phẩm ID
    static async getByVariantId(bien_the_san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT kh.*, 
                       sp.ten_san_pham,
                       btsp.gia_ban,
                       btsp.trang_thai,
                       dvb.ten_don_vi,
                       vl.ten_vat_lieu
                FROM kho_hang kh
                LEFT JOIN bien_the_san_pham btsp ON kh.bien_the_san_pham_id = btsp.id
                LEFT JOIN san_pham sp ON btsp.san_pham_id = sp.id
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                WHERE kh.bien_the_san_pham_id = ?
            `;
            db.query(query, [bien_the_san_pham_id], (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Cập nhật số lượng tồn kho
    static async updateStock(bien_the_san_pham_id, so_luong_ton_kho, so_luong_da_ban) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE kho_hang SET so_luong_ton_kho = ?, so_luong_da_ban = ? WHERE bien_the_san_pham_id = ?';
            db.query(query, [so_luong_ton_kho, so_luong_da_ban, bien_the_san_pham_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Cập nhật số lượng tối thiểu
    static async updateMinimumStock(bien_the_san_pham_id, so_luong_toi_thieu) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE kho_hang SET so_luong_toi_thieu = ? WHERE bien_the_san_pham_id = ?';
            db.query(query, [so_luong_toi_thieu, bien_the_san_pham_id], (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
    }

    // Tạo mới thông tin kho hàng
    static async create(stockData) {
        const { bien_the_san_pham_id, so_luong_ton_kho, so_luong_da_ban = 0, so_luong_toi_thieu = 10 } = stockData;
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO kho_hang 
                (bien_the_san_pham_id, so_luong_ton_kho, so_luong_da_ban, so_luong_toi_thieu)
                VALUES (?, ?, ?, ?)
            `;
            db.query(query, [bien_the_san_pham_id, so_luong_ton_kho, so_luong_da_ban, so_luong_toi_thieu], (err, result) => {
                if (err) reject(err);
                else resolve(result.insertId);
            });
        });
    }

    // Lấy tất cả thông tin kho hàng
    static async getAll() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT kh.*, 
                       btsp.ma_sku, btsp.gia_ban, btsp.trang_thai,
                       btsp.kich_thuoc, btsp.trong_luong,
                       sp.ten_san_pham, sp.id as san_pham_id,
                       dvb.ten_don_vi,
                       vl.ten_vat_lieu,
                       dm.ten_danh_muc as danh_muc,
                       hsp.duong_dan_hinh as hinh_anh
                FROM kho_hang kh
                JOIN bien_the_san_pham btsp ON kh.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                WHERE btsp.trang_thai = 1 AND sp.trang_thai = 1
                ORDER BY sp.ten_san_pham, btsp.ma_sku
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy thống kê tồn kho
    static async getStatistics() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total_items,
                    SUM(CASE WHEN so_luong_ton_kho <= so_luong_toi_thieu THEN 1 ELSE 0 END) as low_stock_items,
                    SUM(CASE WHEN so_luong_ton_kho = 0 THEN 1 ELSE 0 END) as out_of_stock_items,
                    SUM(so_luong_ton_kho * btsp.gia_ban) as total_inventory_value
                FROM kho_hang kh
                JOIN bien_the_san_pham btsp ON kh.bien_the_san_pham_id = btsp.id
                WHERE btsp.trang_thai = 1
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0]);
            });
        });
    }

    // Nhập thêm hàng vào kho
    static async nhapKho(bien_the_san_pham_id, so_luong) {
        return new Promise(async (resolve, reject) => {
            try {
                // Lấy thông tin kho hiện tại
                const stock = await this.getByVariantId(bien_the_san_pham_id);
                
                if (!stock) {
                    // Nếu chưa có thông tin kho, tạo mới
                    await this.create({
                        bien_the_san_pham_id,
                        so_luong_ton_kho: so_luong,
                        so_luong_da_ban: 0,
                        so_luong_toi_thieu: 10
                    });
                } else {
                    // Cộng thêm số lượng vào tồn kho hiện tại
                    const newQuantity = parseInt(stock.so_luong_ton_kho) + parseInt(so_luong);
                    await this.updateStock(bien_the_san_pham_id, newQuantity, stock.so_luong_da_ban);
                    
                    // QUAN TRỌNG: Nếu sản phẩm từ hết hàng có hàng trở lại, tự động kích hoạt lại
                    if (parseInt(stock.so_luong_ton_kho) <= 0 && newQuantity > 0) {
                        console.log(`🔄 Sản phẩm ID ${bien_the_san_pham_id} có hàng trở lại - Tự động kích hoạt lại`);
                        await this.reactivateVariantWhenInStock(bien_the_san_pham_id);
                    }
                }
                
                resolve(true);
            } catch (error) {
                reject(error);
            }
        });
    }

    // Xuất hàng ra khỏi kho
    static async xuatKho(bien_the_san_pham_id, so_luong, is_sale = false) {
        return new Promise(async (resolve, reject) => {
            try {
                // Lấy thông tin kho hiện tại
                const stock = await this.getByVariantId(bien_the_san_pham_id);
                
                if (!stock) {
                    reject(new Error('Không tìm thấy thông tin tồn kho'));
                    return;
                }
                
                // Kiểm tra số lượng tồn kho
                if (parseInt(stock.so_luong_ton_kho) < parseInt(so_luong)) {
                    reject(new Error('Số lượng xuất vượt quá số lượng tồn kho'));
                    return;
                }
                
                // Trừ số lượng từ tồn kho
                const newQuantity = parseInt(stock.so_luong_ton_kho) - parseInt(so_luong);
                
                // Cập nhật số lượng đã bán nếu là bán hàng
                let soldQuantity = parseInt(stock.so_luong_da_ban);
                if (is_sale) {
                    soldQuantity += parseInt(so_luong);
                }
                
                // Cập nhật tồn kho
                await this.updateStock(bien_the_san_pham_id, newQuantity, soldQuantity);
                
                // QUAN TRỌNG: Nếu số lượng tồn kho về 0, tự động ngừng bán sản phẩm
                if (newQuantity <= 0) {
                    console.log(`⚠️  Sản phẩm ID ${bien_the_san_pham_id} hết hàng - Tự động ngừng bán`);
                    await this.deactivateVariantWhenOutOfStock(bien_the_san_pham_id);
                }
                
                resolve(true);
            } catch (error) {
                reject(error);
            }
        });
    }

    // Lấy tất cả biến thể sản phẩm với thông tin kho
    static async getAllVariantsWithStock() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    btsp.id as bien_the_san_pham_id,
                    sp.id as san_pham_id,
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    btsp.gia_ban,
                    btsp.gia_nhap,
                    btsp.trang_thai,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    IFNULL(kh.so_luong_ton_kho, 0) as so_luong_ton_kho,
                    IFNULL(kh.so_luong_da_ban, 0) as so_luong_da_ban,
                    IFNULL(kh.so_luong_toi_thieu, 10) as so_luong_toi_thieu
                FROM bien_the_san_pham btsp
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE btsp.trang_thai = 1 AND sp.trang_thai = 1
                ORDER BY sp.ten_san_pham, btsp.ma_sku
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Lấy tất cả biến thể sản phẩm bao gồm cả những bị ngừng bán (dành cho nhập kho)
    static async getAllVariantsIncludingDeactivated() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    btsp.id as bien_the_san_pham_id,
                    sp.id as san_pham_id,
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    btsp.gia_ban,
                    btsp.gia_nhap,
                    btsp.trang_thai,
                    btsp.deactivation_reason,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    IFNULL(kh.so_luong_ton_kho, 0) as so_luong_ton_kho,
                    IFNULL(kh.so_luong_da_ban, 0) as so_luong_da_ban,
                    IFNULL(kh.so_luong_toi_thieu, 10) as so_luong_toi_thieu
                FROM bien_the_san_pham btsp
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = 1
                ORDER BY btsp.trang_thai DESC, sp.ten_san_pham, btsp.ma_sku
            `;
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
    }

    // Tự động ngừng bán biến thể khi hết hàng
    static async deactivateVariantWhenOutOfStock(bien_the_san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE bien_the_san_pham 
                SET trang_thai = 0, 
                    updated_at = NOW(),
                    deactivation_reason = 'Tự động ngừng bán do hết hàng'
                WHERE id = ? AND trang_thai = 1
            `;
            db.query(query, [bien_the_san_pham_id], (err, result) => {
                if (err) {
                    console.error('❌ Lỗi khi ngừng bán sản phẩm:', err);
                    reject(err);
                } else {
                    if (result.affectedRows > 0) {
                        console.log(`✅ Đã ngừng bán biến thể ID ${bien_the_san_pham_id} do hết hàng`);
                    }
                    resolve(result);
                }
            });
        });
    }

    // Tự động kích hoạt lại biến thể khi có hàng trở lại
    static async reactivateVariantWhenInStock(bien_the_san_pham_id) {
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE bien_the_san_pham 
                SET trang_thai = 1, 
                    updated_at = NOW(),
                    deactivation_reason = NULL
                WHERE id = ? AND trang_thai = 0 AND deactivation_reason = 'Tự động ngừng bán do hết hàng'
            `;
            db.query(query, [bien_the_san_pham_id], (err, result) => {
                if (err) {
                    console.error('❌ Lỗi khi kích hoạt lại sản phẩm:', err);
                    reject(err);
                } else {
                    if (result.affectedRows > 0) {
                        console.log(`✅ Đã kích hoạt lại biến thể ID ${bien_the_san_pham_id} do có hàng trở lại`);
                    }
                    resolve(result);
                }
            });
        });
    }
}

module.exports = KhoHang;