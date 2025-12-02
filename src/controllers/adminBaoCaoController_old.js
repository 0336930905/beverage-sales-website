const DonHang = require('../models/DonHang');
const ChiTietDonHang = require('../models/ChiTietDonHang');
const SanPham = require('../models/SanPham');
const BienTheSanPham = require('../models/BienTheSanPham');
const NguoiDung = require('../models/NguoiDung');
const db = require('../config/database');

class AdminBaoCaoController {
    constructor() {
        this.doanhThu = this.doanhThu.bind(this);
        this.sanPham = this.sanPham.bind(this);
        this.khachHang = this.khachHang.bind(this);
        this.kho = this.kho.bind(this);
        this.tongQuan = this.tongQuan.bind(this);
    }

    // Báo cáo doanh thu
    async doanhThu(req, res) {
        try {
            const { tu_ngay, den_ngay, thoi_gian } = req.query;
            
            // Lấy dữ liệu doanh thu
            const [
                doanhThuTheoNgay,
                doanhThuTheoThang,
                doanhThuTheoNam,
                donHangMoi,
                tongDoanhThu,
                soSanhKyTruoc
            ] = await Promise.all([
                this.getDoanhThuTheoNgay(tu_ngay, den_ngay),
                this.getDoanhThuTheoThang(),
                this.getDoanhThuTheoNam(),
                this.getDonHangMoiHomNay(),
                this.getTongDoanhThu(),
                this.getSoSanhDoanhThuKyTruoc(thoi_gian)
            ]);

            res.render('admin/bao_cao/doanh_thu', {
                title: 'Báo cáo doanh thu',
                layout: 'layouts/admin',
                doanhThuTheoNgay,
                doanhThuTheoThang,
                doanhThuTheoNam,
                donHangMoi,
                tongDoanhThu,
                soSanhKyTruoc,
                tu_ngay: tu_ngay || '',
                den_ngay: den_ngay || '',
                thoi_gian: thoi_gian || 'thang'
            });
        } catch (error) {
            console.error('Báo cáo doanh thu error:', error);
            res.render('admin/bao_cao/doanh_thu', {
                title: 'Báo cáo doanh thu',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải báo cáo doanh thu',
                doanhThuTheoNgay: [],
                doanhThuTheoThang: [],
                doanhThuTheoNam: [],
                donHangMoi: 0,
                tongDoanhThu: 0,
                soSanhKyTruoc: { tang_truong: 0, phan_tram: 0 }
            });
        }
    }

    // Thống kê sản phẩm
    async sanPham(req, res) {
        try {
            const [
                sanPhamBanChay,
                sanPhamTonKho,
                sanPhamHetHang,
                thongKeDanhMuc,
                thongKeThuongHieu,
                bienDongGia
            ] = await Promise.all([
                this.getSanPhamBanChay(),
                this.getSanPhamTonKho(),
                this.getSanPhamHetHang(),
                this.getThongKeDanhMuc(),
                this.getThongKeThuongHieu(),
                this.getBienDongGiaSanPham()
            ]);

            res.render('admin/bao_cao/san_pham', {
                title: 'Thống kê sản phẩm',
                layout: 'layouts/admin',
                sanPhamBanChay,
                sanPhamTonKho,
                sanPhamHetHang,
                thongKeDanhMuc,
                thongKeThuongHieu,
                bienDongGia
            });
        } catch (error) {
            console.error('Thống kê sản phẩm error:', error);
            res.render('admin/bao_cao/san_pham', {
                title: 'Thống kê sản phẩm',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải thống kê sản phẩm',
                sanPhamBanChay: [],
                sanPhamTonKho: [],
                sanPhamHetHang: [],
                thongKeDanhMuc: [],
                thongKeThuongHieu: [],
                bienDongGia: []
            });
        }
    }

    // Phân tích khách hàng
    async khachHang(req, res) {
        try {
            const [
                khachHangMoi,
                khachHangThanThiet,
                phanTichMuaHang,
                doTuoiKhachHang,
                khuVucKhachHang,
                lichSuMuaHang
            ] = await Promise.all([
                this.getKhachHangMoi(),
                this.getKhachHangThanThiet(),
                this.getPhanTichMuaHang(),
                this.getDoTuoiKhachHang(),
                this.getKhuVucKhachHang(),
                this.getLichSuMuaHang()
            ]);

            res.render('admin/bao_cao/khach_hang', {
                title: 'Phân tích khách hàng',
                layout: 'layouts/admin',
                khachHangMoi,
                khachHangThanThiet,
                phanTichMuaHang,
                doTuoiKhachHang,
                khuVucKhachHang,
                lichSuMuaHang
            });
        } catch (error) {
            console.error('Phân tích khách hàng error:', error);
            res.render('admin/bao_cao/khach_hang', {
                title: 'Phân tích khách hàng',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải phân tích khách hàng',
                khachHangMoi: [],
                khachHangThanThiet: [],
                phanTichMuaHang: {},
                doTuoiKhachHang: [],
                khuVucKhachHang: [],
                lichSuMuaHang: []
            });
        }
    }

    // Báo cáo tồn kho
    async kho(req, res) {
        try {
            const [
                tonKhoHienTai,
                sanPhamSapHet,
                lichSuXuatNhap,
                giaTriTonKho,
                thongKeNhapXuat,
                duBaoNhuCau
            ] = await Promise.all([
                this.getTonKhoHienTai(),
                this.getSanPhamSapHet(),
                this.getLichSuXuatNhap(),
                this.getGiaTriTonKho(),
                this.getThongKeNhapXuat(),
                this.getDuBaoNhuCau()
            ]);

            res.render('admin/bao_cao/kho', {
                title: 'Báo cáo tồn kho',
                layout: 'layouts/admin',
                tonKhoHienTai,
                sanPhamSapHet,
                lichSuXuatNhap,
                giaTriTonKho,
                thongKeNhapXuat,
                duBaoNhuCau
            });
        } catch (error) {
            console.error('Báo cáo tồn kho error:', error);
            res.render('admin/bao_cao/kho', {
                title: 'Báo cáo tồn kho',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải báo cáo tồn kho',
                tonKhoHienTai: [],
                sanPhamSapHet: [],
                lichSuXuatNhap: [],
                giaTriTonKho: 0,
                thongKeNhapXuat: {},
                duBaoNhuCau: []
            });
        }
    }

    // Tổng quan hệ thống
    async tongQuan(req, res) {
        try {
            const [
                thongKeTongQuan,
                bieuDoDoanhThu,
                topSanPham,
                topKhachHang,
                hoatDongGanDay,
                canhBaoHeThong
            ] = await Promise.all([
                this.getThongKeTongQuan(),
                this.getBieuDoDoanhThu(),
                this.getTopSanPham(),
                this.getTopKhachHang(),
                this.getHoatDongGanDay(),
                this.getCanhBaoHeThong()
            ]);

            res.render('admin/bao_cao/tong_quan', {
                title: 'Tổng quan hệ thống',
                layout: 'layouts/admin',
                thongKeTongQuan,
                bieuDoDoanhThu,
                topSanPham,
                topKhachHang,
                hoatDongGanDay,
                canhBaoHeThong
            });
        } catch (error) {
            console.error('Tổng quan hệ thống error:', error);
            res.render('admin/bao_cao/tong_quan', {
                title: 'Tổng quan hệ thống',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải tổng quan hệ thống',
                thongKeTongQuan: {},
                bieuDoDoanhThu: [],
                topSanPham: [],
                topKhachHang: [],
                hoatDongGanDay: [],
                canhBaoHeThong: []
            });
        }
    }

    // Helper methods cho báo cáo doanh thu
    async getDoanhThuTheoNgay(tu_ngay, den_ngay) {
        return new Promise((resolve, reject) => {
            let dateCondition = '';
            const params = [];

            if (tu_ngay && den_ngay) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) BETWEEN ? AND ?';
                params.push(tu_ngay, den_ngay);
            } else {
                dateCondition = 'AND dh.ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
            }

            const query = `
                SELECT 
                    DATE(dh.ngay_dat_hang) as ngay,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as doanh_thu,
                    COALESCE(SUM(dh.tong_gia_tri_don_hang), 0) as gia_tri_don_hang,
                    COALESCE(SUM(dh.phi_van_chuyen), 0) as phi_van_chuyen,
                    COALESCE(AVG(dh.tong_thanh_toan), 0) as don_hang_trung_binh
                FROM don_hang dh
                WHERE dh.trang_thai_don_hang >= 3 ${dateCondition}
                GROUP BY DATE(dh.ngay_dat_hang)
                ORDER BY ngay DESC
                LIMIT 30
            `;

            db.query(query, params, (err, results) => {
                if (err) {
                    console.error('Error in getDoanhThuTheoNgay:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    async getDoanhThuTheoThang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    DATE_FORMAT(dh.ngay_dat_hang, '%Y-%m') as thang,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as doanh_thu,
                    COALESCE(AVG(dh.tong_thanh_toan), 0) as don_hang_trung_binh,
                    COALESCE(SUM(dh.phi_van_chuyen), 0) as phi_van_chuyen
                FROM don_hang dh
                WHERE dh.trang_thai_don_hang >= 3
                AND dh.ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
                GROUP BY DATE_FORMAT(dh.ngay_dat_hang, '%Y-%m')
                ORDER BY thang DESC
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getDoanhThuTheoThang:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    async getDoanhThuTheoNam() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    YEAR(dh.ngay_dat_hang) as nam,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as doanh_thu
                FROM don_hang dh
                WHERE dh.trang_thai_don_hang = 4
                GROUP BY YEAR(dh.ngay_dat_hang)
                ORDER BY nam DESC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getDonHangMoiHomNay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count
                FROM don_hang 
                WHERE DATE(ngay_dat_hang) = CURDATE()
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0]?.count || 0);
            });
        });
    }

    async getTongDoanhThu() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COALESCE(SUM(tong_thanh_toan), 0) as total
                FROM don_hang 
                WHERE trang_thai_don_hang = 4
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0]?.total || 0);
            });
        });
    }

    async getSoSanhDoanhThuKyTruoc(thoi_gian = 'thang') {
        return new Promise((resolve, reject) => {
            let currentPeriod, previousPeriod;

            switch (thoi_gian) {
                case 'tuan':
                    currentPeriod = 'WEEK(NOW())';
                    previousPeriod = 'WEEK(DATE_SUB(NOW(), INTERVAL 1 WEEK))';
                    break;
                case 'nam':
                    currentPeriod = 'YEAR(NOW())';
                    previousPeriod = 'YEAR(DATE_SUB(NOW(), INTERVAL 1 YEAR))';
                    break;
                default: // thang
                    currentPeriod = 'MONTH(NOW())';
                    previousPeriod = 'MONTH(DATE_SUB(NOW(), INTERVAL 1 MONTH))';
            }

            const query = `
                SELECT 
                    SUM(CASE WHEN ${currentPeriod} = ${currentPeriod} THEN tong_thanh_toan ELSE 0 END) as ky_nay,
                    SUM(CASE WHEN ${previousPeriod} = ${previousPeriod} THEN tong_thanh_toan ELSE 0 END) as ky_truoc
                FROM don_hang 
                WHERE trang_thai_don_hang = 4
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else {
                    const data = results[0] || { ky_nay: 0, ky_truoc: 0 };
                    const tang_truong = data.ky_nay - data.ky_truoc;
                    const phan_tram = data.ky_truoc > 0 ? (tang_truong / data.ky_truoc * 100) : 0;
                    
                    resolve({
                        ky_nay: data.ky_nay,
                        ky_truoc: data.ky_truoc,
                        tang_truong,
                        phan_tram: Math.round(phan_tram * 100) / 100
                    });
                }
            });
        });
    }

    // Báo cáo thống kê đơn hàng
    async getThongKeDonHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as tong_don_hang,
                    COUNT(CASE WHEN trang_thai_don_hang = 1 THEN 1 END) as cho_xac_nhan,
                    COUNT(CASE WHEN trang_thai_don_hang = 2 THEN 1 END) as da_xac_nhan,
                    COUNT(CASE WHEN trang_thai_don_hang = 3 THEN 1 END) as dang_giao,
                    COUNT(CASE WHEN trang_thai_don_hang = 4 THEN 1 END) as da_giao,
                    COUNT(CASE WHEN trang_thai_don_hang = 5 THEN 1 END) as da_huy,
                    COUNT(CASE WHEN DATE(ngay_dat_hang) = CURDATE() THEN 1 END) as don_hang_hom_nay,
                    COUNT(CASE WHEN DATE(ngay_dat_hang) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as don_hang_tuan_nay,
                    COUNT(CASE WHEN DATE(ngay_dat_hang) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as don_hang_thang_nay,
                    COALESCE(AVG(tong_thanh_toan), 0) as gia_tri_don_hang_trung_binh
                FROM don_hang
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getThongKeDonHang:', err);
                    reject(err);
                } else {
                    resolve(results[0] || {});
                }
            });
        });
    }

    // Báo cáo sản phẩm bán chạy
    async getSanPhamBanChay(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    sp.gia_ban,
                    dm.ten_danh_muc,
                    COALESCE(SUM(ctdh.so_luong), 0) as tong_so_luong_ban,
                    COALESCE(SUM(ctdh.so_luong * ctdh.don_gia), 0) as tong_doanh_thu,
                    COUNT(DISTINCT dh.id) as so_don_hang,
                    COALESCE(AVG(dg.diem_danh_gia), 0) as diem_danh_gia_tb
                FROM san_pham sp
                LEFT JOIN chi_tiet_don_hang ctdh ON sp.id = ctdh.san_pham_id
                LEFT JOIN don_hang dh ON ctdh.don_hang_id = dh.id AND dh.trang_thai_don_hang >= 3
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                LEFT JOIN danh_gia dg ON sp.id = dg.san_pham_id
                WHERE sp.trang_thai = 1
                GROUP BY sp.id, sp.ten_san_pham, sp.gia_ban, dm.ten_danh_muc
                ORDER BY tong_so_luong_ban DESC
                LIMIT ?
            `;

            db.query(query, [limit], (err, results) => {
                if (err) {
                    console.error('Error in getSanPhamBanChay:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    // Báo cáo tồn kho
    async getSanPhamTonKho() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    sp.gia_ban,
                    dm.ten_danh_muc,
                    btsp.ten_bien_the,
                    btsp.gia_ban as gia_bien_the,
                    COALESCE(kh.so_luong_ton, 0) as so_luong_ton,
                    kh.so_luong_toi_thieu,
                    CASE 
                        WHEN COALESCE(kh.so_luong_ton, 0) <= kh.so_luong_toi_thieu THEN 'Sắp hết'
                        WHEN COALESCE(kh.so_luong_ton, 0) = 0 THEN 'Hết hàng'
                        ELSE 'Còn hàng'
                    END as trang_thai_kho
                FROM san_pham sp
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE sp.trang_thai = 1
                ORDER BY kh.so_luong_ton ASC, sp.ten_san_pham
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getSanPhamTonKho:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    // Báo cáo khách hàng
    async getThongKeKhachHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(DISTINCT kh.id) as tong_khach_hang,
                    COUNT(DISTINCT CASE WHEN dh.id IS NOT NULL THEN kh.id END) as khach_hang_co_don_hang,
                    COUNT(DISTINCT CASE WHEN DATE(kh.ngay_tao) = CURDATE() THEN kh.id END) as khach_hang_moi_hom_nay,
                    COUNT(DISTINCT CASE WHEN DATE(kh.ngay_tao) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN kh.id END) as khach_hang_moi_tuan_nay,
                    COUNT(DISTINCT CASE WHEN DATE(kh.ngay_tao) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN kh.id END) as khach_hang_moi_thang_nay
                FROM khach_hang kh
                LEFT JOIN don_hang dh ON kh.id = dh.khach_hang_id
                WHERE kh.trang_thai = 1
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getThongKeKhachHang:', err);
                    reject(err);
                } else {
                    resolve(results[0] || {});
                }
            });
        });
    }

    // Khách hàng mua nhiều nhất
    async getKhachHangMuaNhieu(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    kh.id,
                    kh.ten_khach_hang,
                    kh.email,
                    kh.so_dien_thoai,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as tong_chi_tieu,
                    COALESCE(AVG(dh.tong_thanh_toan), 0) as chi_tieu_trung_binh,
                    MAX(dh.ngay_dat_hang) as don_hang_gan_nhat
                FROM khach_hang kh
                INNER JOIN don_hang dh ON kh.id = dh.khach_hang_id
                WHERE kh.trang_thai = 1 AND dh.trang_thai_don_hang >= 3
                GROUP BY kh.id, kh.ten_khach_hang, kh.email, kh.so_dien_thoai
                ORDER BY tong_chi_tieu DESC
                LIMIT ?
            `;

            db.query(query, [limit], (err, results) => {
                if (err) {
                    console.error('Error in getKhachHangMuaNhieu:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getThongKeDonHang:', err);
                    reject(err);
                } else {
                    resolve(results[0] || {});
                }
            });
        });
    }

    // Báo cáo sản phẩm
    async getSanPhamBanChay(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    sp.gia_ban,
                    dm.ten_danh_muc,
                    COALESCE(SUM(ctdh.so_luong), 0) as tong_so_luong_ban,
                    COALESCE(SUM(ctdh.so_luong * ctdh.don_gia), 0) as tong_doanh_thu,
                    COUNT(DISTINCT dh.id) as so_don_hang,
                    COALESCE(AVG(dg.diem_danh_gia), 0) as diem_danh_gia_tb
                FROM san_pham sp
                LEFT JOIN chi_tiet_don_hang ctdh ON sp.id = ctdh.san_pham_id
                LEFT JOIN don_hang dh ON ctdh.don_hang_id = dh.id AND dh.trang_thai_don_hang >= 3
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                LEFT JOIN danh_gia dg ON sp.id = dg.san_pham_id
                WHERE sp.trang_thai = 1
                GROUP BY sp.id, sp.ten_san_pham, sp.gia_ban, dm.ten_danh_muc
                ORDER BY tong_so_luong_ban DESC
                LIMIT ?
            `;

            db.query(query, [limit], (err, results) => {
                if (err) {
                    console.error('Error in getSanPhamBanChay:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    sp.thuong_hieu,
                    btsp.ma_sku,
                    COALESCE(SUM(ctdh.so_luong), 0) as da_ban,
                    COALESCE(SUM(ctdh.thanh_tien), 0) as doanh_thu,
                    hsp.duong_dan_hinh
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN chi_tiet_don_hang ctdh ON btsp.id = ctdh.bien_the_san_pham_id
                LEFT JOIN don_hang dh ON ctdh.don_hang_id = dh.id AND dh.trang_thai_don_hang = 4
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1
                WHERE sp.trang_thai = 1
                GROUP BY sp.id, sp.ten_san_pham, sp.thuong_hieu, btsp.ma_sku, hsp.duong_dan_hinh
                ORDER BY da_ban DESC
                LIMIT 10
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getSanPhamTonKho() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    COALESCE(kh.so_luong_ton_kho, 0) as ton_kho,
                    btsp.gia_ban,
                    (COALESCE(kh.so_luong_ton_kho, 0) * btsp.gia_ban) as gia_tri_ton_kho
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = 1 AND btsp.trang_thai = 1
                ORDER BY ton_kho DESC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getSanPhamHetHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    COALESCE(kh.so_luong_ton_kho, 0) as ton_kho,
                    COALESCE(kh.so_luong_toi_thieu, 10) as toi_thieu
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = 1 AND btsp.trang_thai = 1
                AND COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10)
                ORDER BY ton_kho ASC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getThongKeDanhMuc() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    dm.ten_danh_muc,
                    COUNT(sp.id) as so_luong_san_pham,
                    COALESCE(SUM(kh.so_luong_ton_kho), 0) as tong_ton_kho
                FROM danh_muc dm
                LEFT JOIN san_pham sp ON dm.id = sp.danh_muc_id AND sp.trang_thai = 1
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id AND btsp.trang_thai = 1
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE dm.trang_thai = 1
                GROUP BY dm.id, dm.ten_danh_muc
                ORDER BY so_luong_san_pham DESC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getThongKeThuongHieu() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.thuong_hieu,
                    COUNT(sp.id) as so_luong_san_pham,
                    COALESCE(SUM(ctdh.so_luong), 0) as da_ban,
                    COALESCE(SUM(ctdh.thanh_tien), 0) as doanh_thu
                FROM san_pham sp
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN chi_tiet_don_hang ctdh ON btsp.id = ctdh.bien_the_san_pham_id
                LEFT JOIN don_hang dh ON ctdh.don_hang_id = dh.id AND dh.trang_thai_don_hang = 4
                WHERE sp.trang_thai = 1
                GROUP BY sp.thuong_hieu
                ORDER BY doanh_thu DESC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getBienDongGiaSanPham() {
        return new Promise((resolve, reject) => {
            // Giả lập dữ liệu biến động giá (có thể implement sau)
            resolve([]);
        });
    }

    // Helper methods cho phân tích khách hàng
    async getKhachHangMoi() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    DATE(ngay_tao) as ngay,
                    COUNT(*) as so_luong
                FROM nguoi_dung 
                WHERE loai_nguoi_dung = 3 
                AND ngay_tao >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY DATE(ngay_tao)
                ORDER BY ngay DESC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getKhachHangThanThiet() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.ho_ten,
                    nd.email,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as tong_chi_tieu
                FROM nguoi_dung nd
                JOIN don_hang dh ON nd.id = dh.nguoi_dung_id
                WHERE nd.loai_nguoi_dung = 3 AND dh.trang_thai_don_hang = 4
                GROUP BY nd.id, nd.ho_ten, nd.email
                HAVING so_don_hang >= 5
                ORDER BY tong_chi_tieu DESC
                LIMIT 20
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getPhanTichMuaHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    AVG(dh.tong_thanh_toan) as gia_tri_trung_binh,
                    COUNT(DISTINCT dh.nguoi_dung_id) as so_khach_hang_mua,
                    COUNT(dh.id) as tong_don_hang
                FROM don_hang dh
                WHERE dh.trang_thai_don_hang = 4
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0] || {});
            });
        });
    }

    async getDoTuoiKhachHang() {
        return new Promise((resolve, reject) => {
            // Giả lập dữ liệu độ tuổi (cần thêm trường ngày sinh)
            resolve([
                { nhom_tuoi: '18-25', so_luong: 150 },
                { nhom_tuoi: '26-35', so_luong: 320 },
                { nhom_tuoi: '36-45', so_luong: 180 },
                { nhom_tuoi: '46-55', so_luong: 90 },
                { nhom_tuoi: '55+', so_luong: 60 }
            ]);
        });
    }

    async getKhuVucKhachHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    dc.tinh_thanh,
                    COUNT(DISTINCT dh.nguoi_dung_id) as so_khach_hang
                FROM don_hang dh
                JOIN dia_chi dc ON dh.dia_chi_giao_hang_id = dc.id
                WHERE dh.trang_thai_don_hang = 4
                GROUP BY dc.tinh_thanh
                ORDER BY so_khach_hang DESC
                LIMIT 10
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getLichSuMuaHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    HOUR(dh.ngay_dat_hang) as gio,
                    COUNT(*) as so_don_hang
                FROM don_hang dh
                WHERE dh.ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY HOUR(dh.ngay_dat_hang)
                ORDER BY gio
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    // Helper methods cho báo cáo kho
    async getTonKhoHienTai() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    COALESCE(kh.so_luong_ton_kho, 0) as ton_kho,
                    btsp.gia_nhap,
                    (COALESCE(kh.so_luong_ton_kho, 0) * btsp.gia_nhap) as gia_tri_ton_kho
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = 1 AND btsp.trang_thai = 1
                ORDER BY gia_tri_ton_kho DESC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getSanPhamSapHet() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    COALESCE(kh.so_luong_ton_kho, 0) as ton_kho,
                    COALESCE(kh.so_luong_toi_thieu, 10) as toi_thieu,
                    CASE 
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) = 0 THEN 'Hết hàng'
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10) THEN 'Sắp hết'
                        ELSE 'Bình thường'
                    END as trang_thai
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = 1 AND btsp.trang_thai = 1
                AND COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10)
                ORDER BY ton_kho ASC
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getLichSuXuatNhap() {
        return new Promise((resolve, reject) => {
            // Giả lập dữ liệu lịch sử xuất nhập (cần implement bảng lịch sử)
            resolve([]);
        });
    }

    async getGiaTriTonKho() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COALESCE(SUM(kh.so_luong_ton_kho * btsp.gia_nhap), 0) as gia_tri_ton_kho
                FROM bien_the_san_pham btsp
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE btsp.trang_thai = 1
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results[0]?.gia_tri_ton_kho || 0);
            });
        });
    }

    async getThongKeNhapXuat() {
        return new Promise((resolve, reject) => {
            // Giả lập dữ liệu thống kê nhập xuất
            resolve({
                nhap_trong_thang: 0,
                xuat_trong_thang: 0,
                gia_tri_nhap: 0,
                gia_tri_xuat: 0
            });
        });
    }

    async getDuBaoNhuCau() {
        return new Promise((resolve, reject) => {
            // Giả lập dữ liệu dự báo nhu cầu
            resolve([]);
        });
    }

    // Helper methods cho tổng quan hệ thống
    async getThongKeTongQuan() {
        return new Promise((resolve, reject) => {
            const queries = [
                'SELECT COUNT(*) as tong_don_hang FROM don_hang',
                'SELECT COUNT(*) as tong_san_pham FROM san_pham WHERE trang_thai = 1',
                'SELECT COUNT(*) as tong_khach_hang FROM nguoi_dung WHERE loai_nguoi_dung = 3',
                'SELECT COALESCE(SUM(tong_thanh_toan), 0) as tong_doanh_thu FROM don_hang WHERE trang_thai_don_hang = 4'
            ];

            Promise.all(queries.map(query => {
                return new Promise((resolve, reject) => {
                    db.query(query, (err, results) => {
                        if (err) reject(err);
                        else resolve(results[0]);
                    });
                });
            }))
            .then(results => {
                resolve({
                    tong_don_hang: results[0].tong_don_hang,
                    tong_san_pham: results[1].tong_san_pham,
                    tong_khach_hang: results[2].tong_khach_hang,
                    tong_doanh_thu: results[3].tong_doanh_thu
                });
            })
            .catch(reject);
        });
    }

    async getBieuDoDoanhThu() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    DATE_FORMAT(ngay_dat_hang, '%Y-%m') as thang,
                    COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu
                FROM don_hang 
                WHERE trang_thai_don_hang = 4 
                AND ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
                GROUP BY DATE_FORMAT(ngay_dat_hang, '%Y-%m')
                ORDER BY thang
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getTopSanPham() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.ten_san_pham,
                    COALESCE(SUM(ctdh.so_luong), 0) as da_ban,
                    COALESCE(SUM(ctdh.thanh_tien), 0) as doanh_thu
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN chi_tiet_don_hang ctdh ON btsp.id = ctdh.bien_the_san_pham_id
                LEFT JOIN don_hang dh ON ctdh.don_hang_id = dh.id AND dh.trang_thai_don_hang = 4
                WHERE sp.trang_thai = 1
                GROUP BY sp.id, sp.ten_san_pham
                ORDER BY da_ban DESC
                LIMIT 5
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getTopKhachHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.ho_ten,
                    nd.email,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as tong_chi_tieu
                FROM nguoi_dung nd
                JOIN don_hang dh ON nd.id = dh.nguoi_dung_id
                WHERE nd.loai_nguoi_dung = 3 AND dh.trang_thai_don_hang = 4
                GROUP BY nd.id, nd.ho_ten, nd.email
                ORDER BY tong_chi_tieu DESC
                LIMIT 5
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getHoatDongGanDay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    'Đơn hàng mới' as loai,
                    CONCAT('Đơn hàng #', ma_don_hang) as noi_dung,
                    ngay_dat_hang as thoi_gian
                FROM don_hang 
                WHERE ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                ORDER BY ngay_dat_hang DESC
                LIMIT 10
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }

    async getCanhBaoHeThong() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    CONCAT('Sản phẩm ', sp.ten_san_pham, ' sắp hết hàng') as canh_bao,
                    'warning' as muc_do,
                    NOW() as thoi_gian
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE sp.trang_thai = 1 AND btsp.trang_thai = 1
                AND COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10)
                LIMIT 5
            `;

            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results || []);
            });
        });
    }
}

module.exports = new AdminBaoCaoController();