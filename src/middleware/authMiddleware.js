const NguoiDung = require('../models/NguoiDung');
const DanhMuc = require('../models/DanhMuc');

// Middleware kiểm tra đăng nhập
const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) {
        req.user = req.session.user;
        return next();
    }
    
    // Xóa cookies nếu session không tồn tại (đảm bảo logout hoàn toàn)
    res.clearCookie('connect.sid');
    res.clearCookie('remember_email');
    res.clearCookie('remember_me');
    
    return res.redirect('/dang_nhap');
};

// Middleware kiểm tra quyền admin
const isAdmin = (req, res, next) => {
    if (req.user && req.user.loai_nguoi_dung === 1) {
        return next();
    }
    return res.status(403).render('error', {
        title: 'Không có quyền truy cập',
        error: 'Bạn không có quyền truy cập vào trang này'
    });
};

// Middleware kiểm tra quyền nhân viên
const isStaff = (req, res, next) => {
    if (req.user && (req.user.loai_nguoi_dung === 1 || req.user.loai_nguoi_dung === 2)) {
        return next();
    }
    return res.status(403).render('error', {
        title: 'Không có quyền truy cập',
        error: 'Bạn không có quyền truy cập vào trang này'
    });
};

// Middleware gắn thông tin user và categories vào locals để sử dụng trong view
const attachUserInfo = async (req, res, next) => {
    try {
        // Attach user info
        if (req.session && req.session.user) {
            res.locals.user = req.session.user;
            req.user = req.session.user;
        }
        
        // Attach categories for navigation
        const categories = await DanhMuc.getAll();
        res.locals.categories = categories;
        
        next();
    } catch (error) {
        console.error('Error in attachUserInfo middleware:', error);
        // Continue without categories if there's an error
        next();
    }
};

// Middleware để xóa sạch session khi logout
const clearSession = (req, res, next) => {
    // Set header để prevent caching
    res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
    });
    
    next();
};

module.exports = {
    isAuthenticated,
    isAdmin,
    isStaff,
    attachUserInfo,
    clearSession
};