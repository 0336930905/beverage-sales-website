require('dotenv').config();
const express = require('express');
const app = express();
const path = require('path');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
const { attachUserInfo } = require('./middleware/authMiddleware');
const { autoLogin, testAuthBypass } = require('./middleware/testAuth');

// Import routes
const homeRoutes = require('./routes/homeRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const nhanVienRoutes = require('./routes/nhanVienRoutes');
const khachHangRoutes = require('./routes/khachHangRoutes');
const adminKhoRoutes = require('./routes/adminKhoRoutes');
const adminKhuyenMaiRoutes = require('./routes/adminKhuyenMaiRoutes');
const adminKhachHangRoutes = require('./routes/adminKhachHangRoutes');
const adminBaoCaoRoutes = require('./routes/adminBaoCaoRoutes');
const testBaoCaoRoutes = require('./routes/testBaoCaoRoutes');
const khachHangSanPhamRoutes = require('./routes/khachHangSanPhamRoutes');
const khachHangGioHangRoutes = require('./routes/khachHangGioHangRoutes');
const khachHangDiaChiRoutes = require('./routes/khachHangDiaChiRoutes');

// Middleware để xử lý form data
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Middleware
app.use(session({ 
    secret: process.env.SESSION_SECRET || 'your_secret_key', 
    resave: false, 
    saveUninitialized: true,
    cookie: { 
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// Middleware test auth (chỉ hoạt động trong development)
if (process.env.NODE_ENV !== 'production') {
    app.use(testAuthBypass);
    app.use(autoLogin);
}

app.use(attachUserInfo);

// Static files
app.use(express.static(path.join(__dirname, '../public')));

// Routes
app.use('/', homeRoutes);
app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/nhan_vien', nhanVienRoutes);
app.use('/khach_hang', khachHangRoutes);
app.use('/admin/kho', adminKhoRoutes);
app.use('/admin/khuyen_mai', adminKhuyenMaiRoutes);
app.use('/admin/khach_hang', adminKhachHangRoutes);
app.use('/admin/bao_cao', adminBaoCaoRoutes);
app.use('/test-api', testBaoCaoRoutes);
app.use('/test', require('./routes/testRoutes'));
app.use('/khach_hang/san_pham', khachHangSanPhamRoutes);
app.use('/khach_hang/gio_hang', khachHangGioHangRoutes);
app.use('/khach_hang/dia_chi', khachHangDiaChiRoutes);

// Trang giới thiệu
app.get('/gioi-thieu', (req, res) => {
    res.render('pages/gioi_thieu', {
        title: 'Giới thiệu'
    });
});

// Trang liên hệ
app.get('/lien-he', (req, res) => {
    res.render('pages/lien_he', {
        title: 'Liên hệ'
    });
});

// Trang tin tức
app.get('/tin-tuc', (req, res) => {
    res.render('pages/tin_tuc', {
        title: 'Tin tức'
    });
});

// Sản phẩm routes
app.get('/san-pham', (req, res) => {
    res.render('pages/san_pham', {
        title: 'Sản phẩm'
    });
});

app.get('/san-pham/:id', (req, res) => {
    const productId = req.params.id;
    res.render('pages/chi_tiet_san_pham', {
        title: 'Chi tiết sản phẩm',
        productId
    });
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    
   
});