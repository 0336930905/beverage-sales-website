const SanPham = require('../models/SanPham');
const DanhMuc = require('../models/DanhMuc');
const NguoiDung = require('../models/NguoiDung');
const DonHang = require('../models/DonHang');

class AdminController {
    // Hiển thị trang dashboard
    async showDashboard(req, res) {
        try {
            // Thay đổi từ this.getDashboardStats() thành AdminController.getDashboardStats()
            const stats = await AdminController.getDashboardStats();

            res.render('admin/dashboard', {
                title: 'Quản lý hệ thống',
                layout: 'layouts/admin',
                stats: stats.overview,
                recentOrders: stats.recentOrders,
                monthlyRevenue: stats.monthlyRevenue
            });
        } catch (error) {
            console.error('Dashboard error:', error);
            res.render('admin/dashboard', {
                title: 'Quản lý hệ thống',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải dữ liệu dashboard',
                stats: {
                    totalRevenue: 0,
                    newOrders: 0,
                    totalProducts: 0,
                    totalCustomers: 0
                },
                recentOrders: [],
                monthlyRevenue: []
            });
        }
    }

    // Thay đổi thành static method
    static async getDashboardStats() {
        try {
            // Thống kê tổng quan
            const [
                totalRevenue,
                newOrders,
                totalProducts,
                totalCustomers,
                recentOrders,
                monthlyRevenue
            ] = await Promise.all([
                AdminController.getTotalRevenue(),
                AdminController.getNewOrdersCount(),
                AdminController.getTotalProductsCount(),
                AdminController.getTotalCustomersCount(),
                AdminController.getRecentOrders(),
                AdminController.getMonthlyRevenue()
            ]);

            return {
                overview: {
                    totalRevenue,
                    newOrders,
                    totalProducts,
                    totalCustomers
                },
                recentOrders,
                monthlyRevenue
            };
        } catch (error) {
            console.error('Error getting dashboard stats:', error);
            throw error;
        }
    }

    // Thay đổi thành static method
    static async getTotalRevenue() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COALESCE(SUM(tong_thanh_toan), 0) as totalRevenue
                FROM don_hang 
                WHERE trang_thai_don_hang = 4
            `;
            
            const db = require('../config/database');
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting total revenue:', err);
                    resolve(0);
                } else {
                    resolve(results[0].totalRevenue || 0);
                }
            });
        });
    }

    // Thay đổi thành static method
    static async getNewOrdersCount() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as newOrders
                FROM don_hang 
                WHERE ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                AND trang_thai_don_hang IN (1, 2)
            `;
            
            const db = require('../config/database');
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting new orders count:', err);
                    resolve(0);
                } else {
                    resolve(results[0].newOrders || 0);
                }
            });
        });
    }

    // Thay đổi thành static method
    static async getTotalProductsCount() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as totalProducts
                FROM san_pham 
                WHERE trang_thai = 1
            `;
            
            const db = require('../config/database');
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting total products count:', err);
                    resolve(0);
                } else {
                    resolve(results[0].totalProducts || 0);
                }
            });
        });
    }

    // Thay đổi thành static method
    static async getTotalCustomersCount() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT COUNT(*) as totalCustomers
                FROM nguoi_dung 
                WHERE loai_nguoi_dung = 3 AND trang_thai = 1
            `;
            
            const db = require('../config/database');
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting total customers count:', err);
                    resolve(0);
                } else {
                    resolve(results[0].totalCustomers || 0);
                }
            });
        });
    }

    // Thay đổi thành static method
    static async getRecentOrders() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    dh.id,
                    dh.ma_don_hang,
                    dh.tong_thanh_toan,
                    dh.ngay_dat_hang,
                    dh.trang_thai_don_hang,
                    nd.ho_ten as ten_khach_hang
                FROM don_hang dh
                LEFT JOIN nguoi_dung nd ON dh.nguoi_dung_id = nd.id
                ORDER BY dh.ngay_dat_hang DESC
                LIMIT 10
            `;
            
            const db = require('../config/database');
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting recent orders:', err);
                    resolve([]);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    // Thay đổi thành static method
    static async getMonthlyRevenue() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    DATE_FORMAT(ngay_dat_hang, '%Y-%m') as month,
                    COALESCE(SUM(tong_thanh_toan), 0) as revenue,
                    COUNT(*) as orders
                FROM don_hang 
                WHERE trang_thai_don_hang = 4 
                AND ngay_dat_hang >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
                GROUP BY DATE_FORMAT(ngay_dat_hang, '%Y-%m')
                ORDER BY month ASC
            `;
            
            const db = require('../config/database');
            db.query(query, (err, results) => {
                if (err) {
                    console.error('Error getting monthly revenue:', err);
                    resolve([]);
                } else {
                    resolve(results || []);
                }
            });
        });
    }

    // Hiển thị danh sách sản phẩm
    async showSanPham(req, res) {
        try {
            const products = await SanPham.getAllWithVariants();
            res.render('admin/san_pham/danh_sach', {
                title: 'Quản lý sản phẩm',
                layout: 'layouts/admin',
                products
            });
        } catch (error) {
            console.error('Products listing error:', error);
            res.render('admin/san_pham/danh_sach', {
                title: 'Quản lý sản phẩm',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải danh sách sản phẩm'
            });
        }
    }

    // Hiển thị form thêm sản phẩm
    async showThemSanPham(req, res) {
        // TODO: Implement this method
        res.render('admin/san_pham/them', {
            title: 'Thêm sản phẩm mới',
            layout: 'layouts/admin'
        });
    }

    // Xử lý thêm sản phẩm
    async themSanPham(req, res) {
        // TODO: Implement this method
        res.redirect('/admin/san_pham');
    }

    // Hiển thị form sửa sản phẩm
    async showSuaSanPham(req, res) {
        // TODO: Implement this method
        res.render('admin/san_pham/sua', {
            title: 'Sửa sản phẩm',
            layout: 'layouts/admin'
        });
    }

    // Xử lý sửa sản phẩm
    async suaSanPham(req, res) {
        // TODO: Implement this method
        res.redirect('/admin/san_pham');
    }

    // Xử lý xóa sản phẩm
    async xoaSanPham(req, res) {
        // TODO: Implement this method
        res.redirect('/admin/san_pham');
    }

    // Hiển thị danh sách danh mục
    async showDanhMuc(req, res) {
        // TODO: Implement this method
        res.render('admin/danh_muc', {
            title: 'Quản lý danh mục',
            layout: 'layouts/admin'
        });
    }

    // Hiển thị danh sách đơn hàng
    async showDonHang(req, res) {
        // TODO: Implement this method
        res.render('admin/don_hang', {
            title: 'Quản lý đơn hàng',
            layout: 'layouts/admin'
        });
    }

    // Hiển thị danh sách người dùng
    async showNguoiDung(req, res) {
        try {
            const users = await NguoiDung.getAll();
            res.render('admin/nguoi_dung', {
                title: 'Quản lý người dùng',
                layout: 'layouts/admin',
                users
            });
        } catch (error) {
            console.error('Users listing error:', error);
            res.render('admin/nguoi_dung', {
                title: 'Quản lý người dùng',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải danh sách người dùng'
            });
        }
    }
}

module.exports = new AdminController();