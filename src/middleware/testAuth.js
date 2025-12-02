const NguoiDung = require('../models/NguoiDung');

// Middleware tự động đăng nhập cho môi trường test - BẰNG KHÁCH HÀNG
const autoLogin = async (req, res, next) => {
    // Debug logging
    console.log('🔍 autoLogin middleware triggered');
    console.log('🔍 NODE_ENV:', process.env.NODE_ENV);
    console.log('🔍 Session exists:', !!req.session);
    console.log('🔍 UserId in session:', req.session?.userId);
    
    // ❌ AUTO-LOGIN ĐÃ BỊ TẮT - KHÔNG CÒN SỬ DỤNG TÍNH NĂNG TEST
    if (false) { // Tắt auto-login
        try {
            // Tự động đăng nhập với tài khoản khách hàng test
            const testUser = await NguoiDung.findByEmail('khachhang@test.com');
            if (testUser) {
                req.session.userId = testUser.id;
                req.session.user = {
                    id: testUser.id,
                    ho_ten: testUser.ho_ten,
                    email: testUser.email,
                    loai_nguoi_dung: testUser.loai_nguoi_dung
                };
                console.log('🧪 Auto-login thành công với khách hàng test:', testUser.ho_ten);
            } else {
                console.log('ℹ️ Auto-login đã bị tắt - hiển thị nút đăng nhập/đăng ký');
            }
        } catch (error) {
            console.error('❌ Lỗi auto-login:', error);
        }
    } else {
        console.log('ℹ️ Auto-login đã bị tắt - hiển thị nút đăng nhập/đăng ký');
    }
    
    next();
};

// Middleware để bypass đăng nhập cho các route test
const testAuthBypass = (req, res, next) => {
    // Nếu có query parameter ?test=true, tự động tạo session admin
    if (req.query.test === 'true' && process.env.NODE_ENV !== 'production') {
        req.session.userId = 1;
        req.session.user = {
            id: 1,
            ho_ten: 'Admin Test',
            email: 'admin@test.com',
            loai_nguoi_dung: 1
        };
        console.log('🧪 Test mode: Đã tạo session admin tạm thời');
    }
    next();
};

module.exports = {
    autoLogin,
    testAuthBypass
};
