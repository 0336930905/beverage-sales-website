const db = require('../config/database');

class AdminBaoCaoController {
    // Route hiển thị trang báo cáo
    async showBaoCao(req, res) {
        try {
            // Lấy dữ liệu cho dashboard
            const [
                doanhThuHomNay,
                doanhThuThangNay,
                doanhThuNamNay,
                donHangMoi,
                khachHangMoi,
                sanPhamBanChay,
                sanPhamTonKho,
                thongKeKhachHang,
                thongKeDonHang
            ] = await Promise.all([
                this.getDoanhThuHomNay(),
                this.getDoanhThuThangNay(),
                this.getDoanhThuNamNay(),
                this.getDonHangMoiHomNay(),
                this.getKhachHangMoiHomNay(),
                this.getSanPhamBanChay(5),
                this.getSanPhamTonKho(),
                this.getThongKeKhachHang(),
                this.getThongKeDonHang()
            ]);

            res.render('admin/bao_cao/index', {
                layout: 'layouts/admin',
                title: 'Báo cáo thống kê',
                doanhThuHomNay,
                doanhThuThangNay,
                doanhThuNamNay,
                donHangMoi,
                khachHangMoi,
                sanPhamBanChay,
                sanPhamTonKho,
                thongKeKhachHang,
                thongKeDonHang
            });
        } catch (error) {
            console.error('Error in showBaoCao:', error);
            res.status(500).render('admin/error', {
                title: 'Lỗi hệ thống',
                message: 'Có lỗi xảy ra khi tải dữ liệu báo cáo'
            });
        }
    }

    // Route hiển thị trang báo cáo doanh thu
    async showDoanhThu(req, res) {
        try {
            // Lấy dữ liệu ban đầu cho trang báo cáo doanh thu
            const [
                doanhThuHomNay,
                doanhThuThangNay,
                doanhThuNamNay,
                donHangMoi,
                sanPhamBanChay,
                khachHangTiemNang,
                thongKeDonHang,
                doanhThuTheoNgay
            ] = await Promise.all([
                this.getDoanhThuHomNay(),
                this.getDoanhThuThangNay(),
                this.getDoanhThuNamNay(),
                this.getDonHangMoiHomNay(),
                this.getSanPhamBanChay(5),
                this.getKhachHangTiemNang(5),
                this.getThongKeDonHang(),
                this.getDoanhThuTheoNgayData() // Lấy dữ liệu 30 ngày gần nhất
            ]);

            // Tính toán các chỉ số
            const giaTriTrungBinh = donHangMoi > 0 ? doanhThuHomNay / donHangMoi : 0;
            const tangTruongDoanhThu = 15; // Placeholder - có thể tính toán thực tế
            const tangTruongDonHang = 8;
            const tangTruongGiaTri = 5;

            res.render('admin/bao_cao/doanh_thu_simple', {
                layout: 'layouts/admin',
                title: 'Báo cáo doanh thu',
                // Dữ liệu metrics
                doanhThuHomNay,
                doanhThuThangNay,
                doanhThuNamNay,
                donHangMoi,
                giaTriTrungBinh,
                tangTruongDoanhThu,
                tangTruongDonHang,
                tangTruongGiaTri,
                // Dữ liệu charts và tables
                sanPhamBanChay,
                khachHangTiemNang,
                thongKeDonHang,
                doanhThuTheoNgay,
                // Ngày hiện tại
                currentDate: new Date().toLocaleDateString('vi-VN')
            });
        } catch (error) {
            console.error('Error in showDoanhThu:', error);
            res.status(500).render('admin/error', {
                title: 'Lỗi hệ thống',
                message: 'Có lỗi xảy ra khi tải trang báo cáo doanh thu'
            });
        }
    }

    // Route hiển thị trang báo cáo sản phẩm
    async showSanPham(req, res) {
        try {
            res.render('admin/bao_cao/san_pham', {
                layout: 'layouts/admin',
                title: 'Thống kê sản phẩm'
            });
        } catch (error) {
            console.error('Error in showSanPham:', error);
            res.status(500).render('admin/error', {
                title: 'Lỗi hệ thống',
                message: 'Có lỗi xảy ra khi tải trang thống kê sản phẩm'
            });
        }
    }

    // Route hiển thị trang báo cáo khách hàng
    async showKhachHang(req, res) {
        try {
            res.render('admin/bao_cao/khach_hang', {
                layout: 'layouts/admin',
                title: 'Phân tích khách hàng'
            });
        } catch (error) {
            console.error('Error in showKhachHang:', error);
            res.status(500).render('admin/error', {
                title: 'Lỗi hệ thống',
                message: 'Có lỗi xảy ra khi tải trang phân tích khách hàng'
            });
        }
    }

    // Route hiển thị trang báo cáo tồn kho
    async showTonKho(req, res) {
        try {
            res.render('admin/bao_cao/ton_kho', {
                layout: 'layouts/admin',
                title: 'Báo cáo tồn kho'
            });
        } catch (error) {
            console.error('Error in showTonKho:', error);
            res.status(500).render('admin/error', {
                title: 'Lỗi hệ thống',
                message: 'Có lỗi xảy ra khi tải trang báo cáo tồn kho'
            });
        }
    }

    // API tổng quan
    async apiTongQuan(req, res) {
        try {
            console.log('apiTongQuan called - fetching real data');
            
            // Lấy dữ liệu thực từ database
            const doanhThuPromise = new Promise((resolve, reject) => {
                db.query(`
                    SELECT 
                        COALESCE(SUM(tong_thanh_toan), 0) as tongDoanhThu,
                        COUNT(*) as tongDonHang,
                        COALESCE(AVG(tong_thanh_toan), 0) as giaTriTrungBinh
                    FROM don_hang 
                    WHERE trang_thai_don_hang != 5
                    AND trang_thai_thanh_toan = 1
                `, (err, results) => {
                    if (err) reject(err);
                    else resolve(results[0]);
                });
            });
            
            const statusPromise = new Promise((resolve, reject) => {
                db.query(`
                    SELECT 
                        trang_thai_don_hang,
                        COUNT(*) as soLuong
                    FROM don_hang 
                    GROUP BY trang_thai_don_hang
                `, (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
            
            const [doanhThuResult, statusResult] = await Promise.all([doanhThuPromise, statusPromise]);
            
            // Xử lý dữ liệu trạng thái đơn hàng
            const statusData = {
                donHangHoanThanh: 0,
                donHangDangXuLy: 0,
                donHangDaHuy: 0
            };
            
            statusResult.forEach(row => {
                switch(row.trang_thai_don_hang) {
                    case 4: // Hoàn thành
                        statusData.donHangHoanThanh = row.soLuong;
                        break;
                    case 1:
                    case 2:
                    case 3: // Đang xử lý (các trạng thái 1,2,3)
                        statusData.donHangDangXuLy += row.soLuong;
                        break;
                    case 5: // Đã hủy
                        statusData.donHangDaHuy = row.soLuong;
                        break;
                }
            });
            
            const responseData = {
                tongDoanhThu: parseFloat(doanhThuResult.tongDoanhThu) || 0,
                tongDonHang: parseInt(doanhThuResult.tongDonHang) || 0,
                giaTriTrungBinh: parseFloat(doanhThuResult.giaTriTrungBinh) || 0,
                tangTruong: 0, // Tạm thời set 0, có thể tính toán sau
                tangTruongDoanhThu: 0,
                tangTruongDonHang: 0,
                tangTruongGiaTri: 0,
                ...statusData
            };
            
            console.log('Returning real data:', responseData);
            res.json(responseData);
            
            /*
            const [
                doanhThuHomNay,
                doanhThuThangNay,
                donHangMoi,
                khachHangMoi,
                thongKeDonHang
            ] = await Promise.all([
                this.getDoanhThuHomNay(),
                this.getDoanhThuThangNay(),
                this.getDonHangMoiHomNay(),
                this.getKhachHangMoiHomNay(),
                this.getThongKeDonHang()
            ]);

            const giaTriTrungBinh = donHangMoi > 0 ? doanhThuHomNay / donHangMoi : 0;
            
            res.json({
                tongDoanhThu: doanhThuHomNay,
                tongDonHang: donHangMoi,
                giaTriTrungBinh: giaTriTrungBinh,
                tangTruong: 15, // Tính toán tăng trưởng so với kỳ trước
                tangTruongDoanhThu: 12,
                tangTruongDonHang: 8,
                tangTruongGiaTri: 5,
                donHangHoanThanh: thongKeDonHang.hoanThanh || 0,
                donHangDangXuLy: thongKeDonHang.dangXuLy || 0,
                donHangDaHuy: thongKeDonHang.daHuy || 0
            });
            */
        } catch (error) {
            console.error('Error in apiTongQuan:', error);
            res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu tổng quan' });
        }
    }

    // API khách hàng tiềm năng
    async apiKhachHangTiemNang(req, res) {
        try {
            console.log('apiKhachHangTiemNang called with params:', req.query);
            
            const limit = parseInt(req.query.limit) || 5;
            const { fromDate, toDate, customerType } = req.query;
            
            // Build date filter
            let dateCondition = '';
            let params = [];
            
            if (fromDate && toDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) BETWEEN ? AND ?';
                params.push(fromDate, toDate);
            } else if (fromDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) >= ?';
                params.push(fromDate);
            } else if (toDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) <= ?';
                params.push(toDate);
            }
            
            // Build customer type filter
            let customerTypeCondition = '';
            if (customerType && customerType !== 'all') {
                if (customerType === 'active') {
                    customerTypeCondition = 'AND nd.trang_thai = 1';
                } else if (customerType === 'inactive') {
                    customerTypeCondition = 'AND nd.trang_thai = 0';
                }
            }
            
            const query = `
                SELECT 
                    nd.ho_ten,
                    nd.email,
                    nd.so_dien_thoai,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as tong_chi_tieu,
                    MAX(dh.ngay_dat_hang) as don_hang_gan_nhat
                FROM nguoi_dung nd
                LEFT JOIN don_hang dh ON nd.id = dh.nguoi_dung_id 
                    AND dh.trang_thai_don_hang != 5
                    ${dateCondition}
                WHERE nd.loai_nguoi_dung = 3
                ${customerTypeCondition}
                GROUP BY nd.id, nd.ho_ten, nd.email, nd.so_dien_thoai
                HAVING so_don_hang > 0
                ORDER BY tong_chi_tieu DESC
                LIMIT ?
            `;
            
            params.push(limit);
            
            db.query(query, params, (err, rows) => {
                if (err) {
                    console.error('Error in apiKhachHangTiemNang:', err);
                    return res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu khách hàng tiềm năng' });
                }
                
                console.log('Returning filtered customers data:', rows);
                res.json(rows);
            });
        } catch (error) {
            console.error('Error in apiKhachHangTiemNang:', error);
            res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu khách hàng tiềm năng' });
        }
    }

    // Báo cáo doanh thu theo ngày
    async getDoanhThuTheoNgay(req, res) {
        try {
            console.log('getDoanhThuTheoNgay called with params:', req.query);
            
            const { startDate, endDate } = req.query;
            let dateCondition = '';
            let params = [];
            
            if (startDate && endDate) {
                dateCondition = 'WHERE DATE(ngay_dat_hang) BETWEEN ? AND ?';
                params = [startDate, endDate];
            } else {
                // Mặc định lấy 7 ngày gần nhất
                dateCondition = 'WHERE ngay_dat_hang >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
            }
            
            const query = `
                SELECT 
                    DATE(ngay_dat_hang) as ngay,
                    COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu
                FROM don_hang 
                ${dateCondition}
                AND trang_thai_don_hang != 5
                AND trang_thai_thanh_toan = 1
                GROUP BY DATE(ngay_dat_hang)
                ORDER BY ngay DESC
                LIMIT 30
            `;
            
            db.query(query, params, (err, rows) => {
                if (err) {
                    console.error('Error in getDoanhThuTheoNgay:', err);
                    return res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu doanh thu' });
                }
                
                console.log('Returning real revenue data (paid orders only):', rows);
                res.json(rows);
            });
        } catch (error) {
            console.error('Error in getDoanhThuTheoNgay:', error);
            res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu doanh thu' });
        }
    }

    // Báo cáo doanh thu theo tháng
    async getDoanhThuTheoThang(req, res) {
        try {
            const data = await this.getDoanhThuTheoThangData();
            res.json({ success: true, data });
        } catch (error) {
            console.error('Error in getDoanhThuTheoThang:', error);
            res.status(500).json({ success: false, message: 'Lỗi khi lấy dữ liệu doanh thu' });
        }
    }

    // API để lấy dữ liệu sản phẩm bán chạy
    async apiSanPhamBanChay(req, res) {
        try {
            console.log('apiSanPhamBanChay called with limit:', req.query.limit);
            
            const limit = parseInt(req.query.limit) || 5;
            
            const query = `
                SELECT 
                    sp.ten_san_pham,
                    SUM(ctdh.so_luong) as so_luong_ban,
                    SUM(ctdh.thanh_tien) as doanh_thu
                FROM chi_tiet_don_hang ctdh
                JOIN bien_the_san_pham btsp ON ctdh.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                JOIN don_hang dh ON ctdh.don_hang_id = dh.id
                WHERE dh.trang_thai_don_hang != 5 
                    AND dh.trang_thai_thanh_toan = 1
                GROUP BY sp.id, sp.ten_san_pham
                ORDER BY so_luong_ban DESC
                LIMIT ?
            `;
            
            db.query(query, [limit], (err, rows) => {
                if (err) {
                    console.error('Error in apiSanPhamBanChay:', err);
                    return res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu sản phẩm bán chạy' });
                }
                
                console.log('Returning real products data (paid orders only):', rows);
                res.json(rows);
            });
        } catch (error) {
            console.error('Error in apiSanPhamBanChay:', error);
            res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu sản phẩm bán chạy' });
        }
    }

    // API để lấy dữ liệu doanh thu và lợi nhuận theo quý/tháng
    async apiDoanhThuLoiNhuan(req, res) {
        try {
            console.log('apiDoanhThuLoiNhuan called with period:', req.query.period);
            
            const period = req.query.period || 'quarter';
            let query;
            
            if (period === 'month') {
                query = `
                    SELECT 
                        CONCAT('Tháng ', MONTH(ngay_dat_hang), '/', YEAR(ngay_dat_hang)) as thoi_gian,
                        YEAR(ngay_dat_hang) as nam,
                        MONTH(ngay_dat_hang) as thang,
                        COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu,
                        COALESCE(SUM(tong_thanh_toan * 0.25), 0) as loi_nhuan_gop,
                        COALESCE(SUM(tong_thanh_toan * 0.15), 0) as loi_nhuan_sau_thue
                    FROM don_hang 
                    WHERE trang_thai_don_hang != 5 
                        AND trang_thai_thanh_toan = 1
                        AND ngay_dat_hang >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
                    GROUP BY YEAR(ngay_dat_hang), MONTH(ngay_dat_hang)
                    ORDER BY YEAR(ngay_dat_hang), MONTH(ngay_dat_hang)
                `;
            } else {
                query = `
                    SELECT 
                        CONCAT('Quý ', QUARTER(ngay_dat_hang), '/', YEAR(ngay_dat_hang)) as thoi_gian,
                        YEAR(ngay_dat_hang) as nam,
                        QUARTER(ngay_dat_hang) as quy,
                        COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu,
                        COALESCE(SUM(tong_thanh_toan * 0.25), 0) as loi_nhuan_gop,
                        COALESCE(SUM(tong_thanh_toan * 0.15), 0) as loi_nhuan_sau_thue
                    FROM don_hang 
                    WHERE trang_thai_don_hang != 5 
                        AND trang_thai_thanh_toan = 1
                        AND ngay_dat_hang >= DATE_SUB(CURDATE(), INTERVAL 2 YEAR)
                    GROUP BY YEAR(ngay_dat_hang), QUARTER(ngay_dat_hang)
                    ORDER BY YEAR(ngay_dat_hang), QUARTER(ngay_dat_hang)
                `;
            }
            
            db.query(query, (err, rows) => {
                if (err) {
                    console.error('Error in apiDoanhThuLoiNhuan:', err);
                    return res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu doanh thu và lợi nhuận' });
                }
                
                console.log(`Returning revenue and profit data (${period}):`, rows);
                res.json(rows);
            });
        } catch (error) {
            console.error('Error in apiDoanhThuLoiNhuan:', error);
            res.status(500).json({ error: 'Có lỗi xảy ra khi lấy dữ liệu doanh thu và lợi nhuận' });
        }
    }

    // API để lấy dữ liệu tồn kho
    async apiTonKho(req, res) {
        try {
            console.log('apiTonKho called');
            
            // Lấy thống kê tổng quan tồn kho
            const thongKePromise = new Promise((resolve, reject) => {
                const query = `
                    SELECT 
                        COUNT(DISTINCT btsp.id) as tong_bien_the,
                        COUNT(DISTINCT sp.id) as tong_san_pham,
                        SUM(COALESCE(kh.so_luong_ton_kho, 0)) as tong_ton_kho,
                        SUM(COALESCE(kh.so_luong_da_ban, 0)) as tong_da_ban,
                        SUM(CASE WHEN COALESCE(kh.so_luong_ton_kho, 0) = 0 THEN 1 ELSE 0 END) as san_pham_het_hang,
                        SUM(CASE WHEN COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10) AND COALESCE(kh.so_luong_ton_kho, 0) > 0 THEN 1 ELSE 0 END) as san_pham_sap_het,
                        SUM(COALESCE(kh.so_luong_ton_kho, 0) * btsp.gia_ban) as gia_tri_ton_kho
                    FROM bien_the_san_pham btsp
                    JOIN san_pham sp ON btsp.san_pham_id = sp.id
                    LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                    WHERE btsp.trang_thai = 1 AND sp.trang_thai = 1
                `;
                
                db.query(query, (err, results) => {
                    if (err) reject(err);
                    else resolve(results[0] || {});
                });
            });
            
            // Lấy danh sách sản phẩm tồn kho chi tiết
            const chiTietPromise = this.getSanPhamTonKho();
            
            const [thongKe, chiTiet] = await Promise.all([thongKePromise, chiTietPromise]);
            
            res.json({ 
                success: true, 
                data: {
                    thongKe,
                    chiTiet
                }
            });
        } catch (error) {
            console.error('Error in apiTonKho:', error);
            res.status(500).json({ success: false, message: 'Lỗi khi lấy dữ liệu tồn kho' });
        }
    }

    // API để lấy dữ liệu khách hàng
    async apiKhachHang(req, res) {
        try {
            const { fromDate, toDate, customerType } = req.query;
            
            const [thongKe, topKhachHang] = await Promise.all([
                this.getThongKeKhachHang(fromDate, toDate, customerType),
                this.getKhachHangMuaNhieu(10, fromDate, toDate, customerType)
            ]);
            res.json({ success: true, data: { thongKe, topKhachHang } });
        } catch (error) {
            console.error('Error in apiKhachHang:', error);
            res.status(500).json({ success: false, message: 'Lỗi khi lấy dữ liệu khách hàng' });
        }
    }

    // API để lấy lịch sử nhập xuất kho
    async apiLichSuKho(req, res) {
        try {
            console.log('apiLichSuKho called with params:', req.query);
            
            const { loai, limit = 50 } = req.query;
            let whereCondition = '';
            
            if (loai && loai !== 'all') {
                whereCondition = `AND lskh.loai = '${loai}'`;
            }
            
            const query = `
                SELECT 
                    lskh.id,
                    lskh.loai,
                    lskh.so_luong,
                    lskh.ghi_chu,
                    lskh.ngay_thuc_hien,
                    sp.ten_san_pham,
                    btsp.ma_sku,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    nd.ho_ten as nguoi_thuc_hien
                FROM lich_su_kho_hang lskh
                JOIN bien_the_san_pham btsp ON lskh.bien_the_san_pham_id = btsp.id
                JOIN san_pham sp ON btsp.san_pham_id = sp.id
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN nguoi_dung nd ON lskh.nguoi_thuc_hien = nd.id
                WHERE 1=1 ${whereCondition}
                ORDER BY lskh.ngay_thuc_hien DESC
                LIMIT ?
            `;
            
            db.query(query, [parseInt(limit)], (err, results) => {
                if (err) {
                    console.error('Error in apiLichSuKho:', err);
                    res.status(500).json({ error: 'Có lỗi xảy ra khi lấy lịch sử kho hàng' });
                } else {
                    console.log('apiLichSuKho results:', results?.length || 0, 'records');
                    res.json(results || []);
                }
            });
        } catch (error) {
            console.error('Error in apiLichSuKho:', error);
            res.status(500).json({ error: 'Có lỗi xảy ra khi lấy lịch sử kho hàng' });
        }
    }

    // ==== HELPER METHODS ====

    // Doanh thu hôm nay
    async getDoanhThuHomNay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu
                FROM don_hang 
                WHERE DATE(ngay_dat_hang) = CURDATE() 
                AND trang_thai_don_hang >= 3
                AND trang_thai_thanh_toan = 1
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getDoanhThuHomNay:', err);
                    reject(err);
                } else {
                    resolve(results[0]?.doanh_thu || 0);
                }
            });
        });
    }

    // Doanh thu tháng này
    async getDoanhThuThangNay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu
                FROM don_hang 
                WHERE MONTH(ngay_dat_hang) = MONTH(NOW()) 
                AND YEAR(ngay_dat_hang) = YEAR(NOW())
                AND trang_thai_don_hang >= 3
                AND trang_thai_thanh_toan = 1
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getDoanhThuThangNay:', err);
                    reject(err);
                } else {
                    resolve(results[0]?.doanh_thu || 0);
                }
            });
        });
    }

    // Doanh thu năm này
    async getDoanhThuNamNay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COALESCE(SUM(tong_thanh_toan), 0) as doanh_thu
                FROM don_hang 
                WHERE YEAR(ngay_dat_hang) = YEAR(NOW())
                AND trang_thai_don_hang >= 3
                AND trang_thai_thanh_toan = 1
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getDoanhThuNamNay:', err);
                    reject(err);
                } else {
                    resolve(results[0]?.doanh_thu || 0);
                }
            });
        });
    }

    // Số đơn hàng mới hôm nay
    async getDonHangMoiHomNay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count
                FROM don_hang 
                WHERE DATE(ngay_dat_hang) = CURDATE()
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getDonHangMoiHomNay:', err);
                    reject(err);
                } else {
                    resolve(results[0]?.count || 0);
                }
            });
        });
    }

    // Số khách hàng mới hôm nay
    async getKhachHangMoiHomNay() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as count
                FROM nguoi_dung 
                WHERE loai_nguoi_dung = 3 AND DATE(ngay_tao) = CURDATE()
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getKhachHangMoiHomNay:', err);
                    reject(err);
                } else {
                    resolve(results[0]?.count || 0);
                }
            });
        });
    }

    // Doanh thu theo ngày (chi tiết)
    async getDoanhThuTheoNgayData(tu_ngay, den_ngay) {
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
                    COALESCE(SUM(dh.phi_van_chuyen), 0) as phi_van_chuyen,
                    COALESCE(AVG(dh.tong_thanh_toan), 0) as don_hang_trung_binh
                FROM don_hang dh
                WHERE dh.trang_thai_don_hang >= 3 
                    AND dh.trang_thai_thanh_toan = 1 
                    ${dateCondition}
                GROUP BY DATE(dh.ngay_dat_hang)
                ORDER BY ngay DESC
                LIMIT 30
            `;

            db.query(query, params, (err, results) => {
                if (err) {
                    console.error('Error in getDoanhThuTheoNgayData:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    // Doanh thu theo tháng (chi tiết)
    async getDoanhThuTheoThangData() {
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
                    console.error('Error in getDoanhThuTheoThangData:', err);
                    reject(err);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    // Sản phẩm bán chạy
    async getSanPhamBanChay(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    sp.id,
                    sp.ten_san_pham,
                    dm.ten_danh_muc,
                    COALESCE(SUM(ctdh.so_luong), 0) as so_luong_ban,
                    COALESCE(SUM(ctdh.thanh_tien), 0) as doanh_thu,
                    COUNT(DISTINCT dh.id) as so_don_hang,
                    COALESCE(AVG(dg.diem_danh_gia), 0) as diem_danh_gia_tb
                FROM san_pham sp
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN chi_tiet_don_hang ctdh ON btsp.id = ctdh.bien_the_san_pham_id
                LEFT JOIN don_hang dh ON ctdh.don_hang_id = dh.id 
                    AND dh.trang_thai_don_hang >= 3 
                    AND dh.trang_thai_thanh_toan = 1
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                LEFT JOIN danh_gia dg ON sp.id = dg.san_pham_id
                WHERE sp.trang_thai = 1 AND ctdh.id IS NOT NULL
                GROUP BY sp.id, sp.ten_san_pham, dm.ten_danh_muc
                ORDER BY so_luong_ban DESC
                LIMIT ?
            `;

            db.query(query, [limit], (err, results) => {
                if (err) {
                    console.error('Error in getSanPhamBanChay:', err);
                    reject(err);
                } else {
                    console.log('getSanPhamBanChay results (paid orders only):', results?.length || 0, 'products');
                    if (results && results.length > 0) {
                        console.log('Sample product data:', results[0]);
                    }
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
                    sp.thuong_hieu,
                    dm.ten_danh_muc,
                    btsp.id as bien_the_id,
                    btsp.ma_sku,
                    btsp.gia_ban,
                    btsp.gia_nhap,
                    dvb.ten_don_vi,
                    vl.ten_vat_lieu,
                    COALESCE(kh.so_luong_ton_kho, 0) as so_luong_ton_kho,
                    COALESCE(kh.so_luong_da_ban, 0) as so_luong_da_ban,
                    COALESCE(kh.so_luong_toi_thieu, 10) as so_luong_toi_thieu,
                    CASE 
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) = 0 THEN 'Hết hàng'
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10) THEN 'Sắp hết'
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10) * 2 THEN 'Trung bình'
                        ELSE 'Đầy đủ'
                    END as trang_thai_kho,
                    COALESCE(kh.so_luong_ton_kho, 0) * btsp.gia_ban as gia_tri_ton_kho
                FROM san_pham sp
                JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                WHERE sp.trang_thai = 1 AND btsp.trang_thai = 1
                ORDER BY 
                    CASE 
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) = 0 THEN 1
                        WHEN COALESCE(kh.so_luong_ton_kho, 0) <= COALESCE(kh.so_luong_toi_thieu, 10) THEN 2
                        ELSE 3
                    END,
                    kh.so_luong_ton_kho ASC, 
                    sp.ten_san_pham
            `;

            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error in getSanPhamTonKho:', err);
                    reject(err);
                } else {
                    console.log('getSanPhamTonKho results:', results?.length || 0, 'items');
                    resolve(results || []);
                }
            });
        });
    }

    // Thống kê khách hàng
    async getThongKeKhachHang(fromDate = null, toDate = null, customerType = null) {
        return new Promise((resolve, reject) => {
            // Build date filter for orders
            let dateCondition = '';
            let params = [];
            
            if (fromDate && toDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) BETWEEN ? AND ?';
                params.push(fromDate, toDate);
            } else if (fromDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) >= ?';
                params.push(fromDate);
            } else if (toDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) <= ?';
                params.push(toDate);
            }
            
            // Build customer type filter
            let customerTypeCondition = '';
            if (customerType && customerType !== 'all') {
                if (customerType === 'active') {
                    customerTypeCondition = 'AND nd.trang_thai = 1';
                } else if (customerType === 'inactive') {
                    customerTypeCondition = 'AND nd.trang_thai = 0';
                }
            }
            
            // For new customers today, use base condition without filters
            let newCustomerDateCondition = '';
            if (fromDate || toDate) {
                if (fromDate && toDate) {
                    newCustomerDateCondition = `AND DATE(nd.ngay_tao) BETWEEN '${fromDate}' AND '${toDate}'`;
                } else if (fromDate) {
                    newCustomerDateCondition = `AND DATE(nd.ngay_tao) >= '${fromDate}'`;
                } else if (toDate) {
                    newCustomerDateCondition = `AND DATE(nd.ngay_tao) <= '${toDate}'`;
                }
            } else {
                newCustomerDateCondition = 'AND DATE(nd.ngay_tao) = CURDATE()';
            }
            
            const query = `
                SELECT 
                    COUNT(DISTINCT nd.id) as tong_khach_hang,
                    COUNT(DISTINCT CASE WHEN dh.id IS NOT NULL THEN nd.id END) as khach_hang_co_don_hang,
                    COUNT(DISTINCT CASE WHEN DATE(nd.ngay_tao) = CURDATE() THEN nd.id END) as khach_hang_moi_hom_nay,
                    COUNT(DISTINCT CASE WHEN DATE(nd.ngay_tao) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN nd.id END) as khach_hang_moi_tuan_nay,
                    COUNT(DISTINCT CASE WHEN DATE(nd.ngay_tao) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN nd.id END) as khach_hang_moi_thang_nay
                FROM nguoi_dung nd
                LEFT JOIN don_hang dh ON nd.id = dh.nguoi_dung_id ${dateCondition}
                WHERE nd.loai_nguoi_dung = 3 
                ${customerTypeCondition}
            `;

            db.query(query, params, (err, results) => {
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
    async getKhachHangMuaNhieu(limit = 10, fromDate = null, toDate = null, customerType = null) {
        return new Promise((resolve, reject) => {
            // Build date filter
            let dateCondition = '';
            let params = [];
            
            if (fromDate && toDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) BETWEEN ? AND ?';
                params.push(fromDate, toDate);
            } else if (fromDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) >= ?';
                params.push(fromDate);
            } else if (toDate) {
                dateCondition = 'AND DATE(dh.ngay_dat_hang) <= ?';
                params.push(toDate);
            }
            
            // Build customer type filter
            let customerTypeCondition = '';
            if (customerType && customerType !== 'all') {
                if (customerType === 'active') {
                    customerTypeCondition = 'AND nd.trang_thai = 1';
                } else if (customerType === 'inactive') {
                    customerTypeCondition = 'AND nd.trang_thai = 0';
                }
            }
            
            const query = `
                SELECT 
                    nd.id,
                    nd.ho_ten,
                    nd.email,
                    nd.so_dien_thoai,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as tong_chi_tieu,
                    COALESCE(AVG(dh.tong_thanh_toan), 0) as chi_tieu_trung_binh,
                    MAX(dh.ngay_dat_hang) as don_hang_gan_nhat
                FROM nguoi_dung nd
                INNER JOIN don_hang dh ON nd.id = dh.nguoi_dung_id
                WHERE nd.loai_nguoi_dung = 3 
                    AND dh.trang_thai_don_hang >= 3
                    AND dh.trang_thai_thanh_toan = 1
                    ${dateCondition}
                    ${customerTypeCondition}
                GROUP BY nd.id, nd.ho_ten, nd.email, nd.so_dien_thoai
                ORDER BY tong_chi_tieu DESC
                LIMIT ?
            `;
            
            params.push(limit);

            db.query(query, params, (err, results) => {
                if (err) {
                    console.error('Error in getKhachHangMuaNhieu:', err);
                    reject(err);
                } else {
                    console.log('getKhachHangMuaNhieu results:', results.length, 'customers');
                    resolve(results || []);
                }
            });
        });
    }

    // Khách hàng tiềm năng (alias cho getKhachHangMuaNhieu)
    async getKhachHangTiemNang(limit = 10) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    nd.id,
                    nd.ho_ten,
                    nd.email,
                    nd.so_dien_thoai,
                    COUNT(dh.id) as so_don_hang,
                    COALESCE(SUM(dh.tong_thanh_toan), 0) as tong_chi_tieu,
                    COALESCE(AVG(dh.tong_thanh_toan), 0) as chi_tieu_trung_binh,
                    MAX(dh.ngay_dat_hang) as don_hang_gan_nhat
                FROM nguoi_dung nd
                INNER JOIN don_hang dh ON nd.id = dh.nguoi_dung_id
                WHERE nd.loai_nguoi_dung = 3 
                    AND dh.trang_thai_don_hang >= 3
                    AND dh.trang_thai_thanh_toan = 1
                GROUP BY nd.id, nd.ho_ten, nd.email, nd.so_dien_thoai
                ORDER BY tong_chi_tieu DESC
                LIMIT ?
            `;

            db.query(query, [limit], (err, results) => {
                if (err) {
                    console.error('Error in getKhachHangTiemNang:', err);
                    reject(err);
                } else {
                    console.log('getKhachHangTiemNang results:', results.length, 'customers');
                    resolve(results || []);
                }
            });
        });
    }

    // Thống kê đơn hàng
    async getThongKeDonHang() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as tong_don_hang,
                    COUNT(CASE WHEN trang_thai_don_hang = 1 THEN 1 END) as cho_xac_nhan,
                    COUNT(CASE WHEN trang_thai_don_hang = 2 THEN 1 END) as da_xac_nhan,
                    COUNT(CASE WHEN trang_thai_don_hang = 3 THEN 1 END) as dang_giao,
                    COUNT(CASE WHEN trang_thai_don_hang = 4 THEN 1 END) as hoanThanh,
                    COUNT(CASE WHEN trang_thai_don_hang = 5 THEN 1 END) as daHuy,
                    COUNT(CASE WHEN trang_thai_don_hang IN (1, 2, 3) THEN 1 END) as dangXuLy,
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
}

module.exports = AdminBaoCaoController;