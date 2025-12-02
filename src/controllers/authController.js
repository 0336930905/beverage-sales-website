const NguoiDung = require('../models/NguoiDung');
const bcrypt = require('bcrypt');

class AuthController {
    // Hiển thị trang đăng nhập
    showDangNhap(req, res) {
        // Nếu đã đăng nhập, chuyển hướng luôn
        if (req.session && req.session.userId) {
            const user = req.session.user;
            if (user.loai_nguoi_dung === 1) {
                return res.redirect('/admin/dashboard');
            } else if (user.loai_nguoi_dung === 2) {
                return res.redirect('/nhan_vien/dashboard');
            } else {
                return res.redirect('/khach_hang/san_pham/danh_sach');
            }
        }
        
        // Kiểm tra message từ query params
        let message = null;
        let messageType = 'info';
        
        if (req.query.message === 'logout_success') {
            message = 'Bạn đã đăng xuất thành công. Vui lòng đăng nhập lại.';
            messageType = 'success';
        }
        
        res.render('pages/dang_nhap', {
            title: 'Đăng nhập',
            message: message,
            messageType: messageType,
            email: '', // Không pre-fill email
            // Thêm thông tin tài khoản test để hiển thị
            testAccounts: process.env.NODE_ENV !== 'production' ? [
                { email: 'admin@test.com', password: '123456', role: 'Admin' },
                { email: 'nhanvien@test.com', password: '123456', role: 'Nhân viên' },
                { email: 'khachhang@test.com', password: '123456', role: 'Khách hàng' }
            ] : null
        });
    }

    // Xử lý đăng nhập
    async dangNhap(req, res) {
        try {
            const { email, mat_khau, remember } = req.body;
            
            // Kiểm tra user tồn tại
            const user = await NguoiDung.findByEmail(email);
            
            if (!user) {
                return res.render('pages/dang_nhap', {
                    title: 'Đăng nhập',
                    error: 'Email không tồn tại',
                    email
                });
            }
            
            // Kiểm tra trạng thái tài khoản - xử lý BIT field
            let trangThai = user.trang_thai;
            if (Buffer.isBuffer(trangThai)) {
                trangThai = trangThai[0]; // Lấy byte đầu tiên từ Buffer
            } else if (typeof trangThai === 'boolean') {
                trangThai = trangThai ? 1 : 0;
            } else {
                trangThai = parseInt(trangThai) || 0;
            }
            
            // Nếu tài khoản bị khóa (trang_thai = 0)
            if (trangThai === 0) {
                let errorMessage = 'Tài khoản của bạn đã bị khóa.';
                
                // Thêm lý do khóa nếu có
                if (user.ly_do_khoa && user.ly_do_khoa.trim()) {
                    errorMessage += ` Lý do: ${user.ly_do_khoa}`;
                }
                
                return res.render('pages/dang_nhap', {
                    title: 'Đăng nhập',
                    error: errorMessage,
                    email,
                    isAccountLocked: true // Flag để hiển thị thông tin đặc biệt nếu cần
                });
            }
            
            // Kiểm tra mật khẩu
            const isMatch = await NguoiDung.validatePassword(mat_khau, user.mat_khau);
            
            if (!isMatch) {
                return res.render('pages/dang_nhap', {
                    title: 'Đăng nhập',
                    error: 'Mật khẩu không chính xác',
                    email
                });
            }
            
            // Tạo session cho người dùng
            req.session.userId = user.id;
            req.session.user = {
                id: user.id,
                ho_ten: user.ho_ten,
                email: user.email,
                loai_nguoi_dung: user.loai_nguoi_dung
            };
            
            // Nếu remember được chọn, set cookie lưu trong 30 ngày
            if (remember) {
                req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
            }
            
            // Chuyển hướng tùy theo loại người dùng
            if (user.loai_nguoi_dung === 1) {
                return res.redirect('/admin/dashboard');
            } else if (user.loai_nguoi_dung === 2) {
                return res.redirect('/nhan_vien/dashboard');
            } else {
                return res.redirect('/khach_hang/san_pham/danh_sach'); // Chuyển đến dashboard khách hàng
            }
            
        } catch (error) {
            console.error('Login error:', error);
            res.render('pages/dang_nhap', {
                title: 'Đăng nhập',
                error: 'Đã xảy ra lỗi, vui lòng thử lại sau'
            });
        }
    }

    // Hiển thị trang đăng ký
    showDangKy(req, res) {
        res.render('pages/dang_ky', {
            title: 'Đăng ký tài khoản'
        });
    }

    // Xử lý đăng ký
    async dangKy(req, res) {
        try {
            const { 
                ho_ten, 
                email, 
                so_dien_thoai, 
                mat_khau, 
                xac_nhan_mat_khau 
            } = req.body;
            
            // Kiểm tra mật khẩu khớp
            if (mat_khau !== xac_nhan_mat_khau) {
                return res.render('pages/dang_ky', {
                    title: 'Đăng ký',
                    error: 'Mật khẩu xác nhận không khớp',
                    ho_ten,
                    email,
                    so_dien_thoai
                });
            }
            
            // Kiểm tra email đã tồn tại chưa
            const existingUser = await NguoiDung.findByEmail(email);
            if (existingUser) {
                return res.render('pages/dang_ky', {
                    title: 'Đăng ký',
                    error: 'Email đã được sử dụng',
                    ho_ten,
                    so_dien_thoai
                });
            }
            
            // Tạo người dùng mới (mặc định là khách hàng - loại 3)
            const userId = await NguoiDung.create({
                ho_ten,
                email,
                so_dien_thoai,
                mat_khau,
                loai_nguoi_dung: 3
            });
            
            // Chuyển đến trang đăng nhập với thông báo thành công
            res.render('pages/dang_nhap', {
                title: 'Đăng nhập',
                success: 'Đăng ký thành công! Vui lòng đăng nhập.'
            });
            
        } catch (error) {
            console.error('Registration error:', error);
            res.render('pages/dang_ky', {
                title: 'Đăng ký',
                error: 'Đã xảy ra lỗi, vui lòng thử lại sau',
                ho_ten: req.body.ho_ten,
                email: req.body.email,
                so_dien_thoai: req.body.so_dien_thoai
            });
        }
    }

    // Xử lý đăng xuất
    dangXuat(req, res) {
        // Xóa session
        req.session.destroy(err => {
            if (err) {
                console.error('Error destroying session:', err);
                return res.redirect('/');
            }
            
            // Xóa tất cả cookies liên quan đến đăng nhập
            res.clearCookie('connect.sid'); // Session cookie
            res.clearCookie('remember_email'); // Email đã nhớ (nếu có)
            res.clearCookie('remember_me'); // Remember me cookie (nếu có)
            
            // Chuyển về trang đăng nhập với thông báo đã đăng xuất
            res.redirect('/dang_nhap?message=logout_success');
        });
    }

    // Đăng nhập nhanh cho test (chỉ dành cho development)
    async quickLogin(req, res) {
        if (process.env.NODE_ENV === 'production') {
            return res.status(404).json({ error: 'Not found' });
        }

        try {
            const { email } = req.params;
            const user = await NguoiDung.findByEmail(email);
            
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            
            // Tạo session
            req.session.userId = user.id;
            req.session.user = {
                id: user.id,
                ho_ten: user.ho_ten,
                email: user.email,
                loai_nguoi_dung: user.loai_nguoi_dung
            };
            
            // Set cookie kéo dài
            req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
            
            console.log(`🚀 Quick login: ${user.email} (${user.ho_ten})`);
            
            // Chuyển hướng tùy theo loại người dùng
            let redirectUrl = '/';
            if (user.loai_nguoi_dung === 1) {
                redirectUrl = '/admin/dashboard';
            } else if (user.loai_nguoi_dung === 2) {
                redirectUrl = '/nhan_vien/dashboard';
            } else {
                redirectUrl = '/khach_hang/san_pham/danh_sach';
            }
            
            if (req.accepts('json')) {
                return res.json({ 
                    success: true, 
                    message: `Đã đăng nhập thành công với tài khoản ${user.email}`,
                    redirectUrl 
                });
            } else {
                return res.redirect(redirectUrl);
            }
            
        } catch (error) {
            console.error('Quick login error:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    }
}

module.exports = new AuthController();