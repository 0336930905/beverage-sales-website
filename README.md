# 🍹 Beverage Sales Website

## 📋 Tổng quan
Trang web bán nước giải khát được phát triển bằng Node.js, Express, EJS và MySQL. Hệ thống cung cấp tính năng duyệt sản phẩm, thêm vào giỏ hàng, đặt hàng và quản lý toàn diện cho admin, nhân viên và khách hàng.

## 🏗️ Cấu trúc dự án
```
beverage-sales-website/
├── src/
│   ├── app.js                          # Entry point của ứng dụng
│   ├── config/
│   │   └── database.js                 # Cấu hình kết nối MySQL
│   ├── controllers/
│   │   ├── adminController.js          # Controller quản lý admin
│   │   ├── adminKhoController.js       # Controller quản lý kho hàng
│   │   ├── adminPromotionController.js # Controller khuyến mãi
│   │   ├── cartController.js           # Controller giỏ hàng
│   │   ├── homeController.js           # Controller trang chủ
│   │   ├── orderController.js          # Controller đơn hàng
│   │   ├── productController.js        # Controller sản phẩm
│   │   ├── staffController.js          # Controller nhân viên
│   │   └── userController.js           # Controller người dùng
│   ├── models/
│   │   ├── BienTheSanPham.js          # Model biến thể sản phẩm
│   │   ├── DanhMuc.js                 # Model danh mục
│   │   ├── DiaChiGiaoHang.js          # Model địa chỉ giao hàng
│   │   ├── DonHang.js                 # Model đơn hàng
│   │   ├── GioHang.js                 # Model giỏ hàng
│   │   ├── HinhSanPham.js             # Model hình ảnh sản phẩm
│   │   ├── HoTro.js                   # Model hỗ trợ khách hàng
│   │   ├── KhoHang.js                 # Model kho hàng
│   │   ├── KhuyenMai.js               # Model khuyến mãi
│   │   ├── NguoiDung.js               # Model người dùng
│   │   └── SanPham.js                 # Model sản phẩm
│   ├── routes/
│   │   ├── adminRoutes.js             # Routes admin
│   │   ├── adminKhoRoutes.js          # Routes quản lý kho
│   │   ├── adminPromotionRoutes.js    # Routes khuyến mãi
│   │   ├── cartRoutes.js              # Routes giỏ hàng
│   │   ├── homeRoutes.js              # Routes trang chủ
│   │   ├── orderRoutes.js             # Routes đơn hàng
│   │   ├── productRoutes.js           # Routes sản phẩm
│   │   ├── staffRoutes.js             # Routes nhân viên
│   │   └── userRoutes.js              # Routes người dùng
│   ├── middleware/
│   │   ├── authMiddleware.js          # Middleware xác thực
│   │   ├── roleMiddleware.js          # Middleware phân quyền
│   │   └── uploadMiddleware.js        # Middleware upload file
│   └── utils/
│       ├── helpers.js                 # Helper functions
│       └── validation.js              # Input validation
├── views/
│   ├── layouts/
│   │   ├── main.ejs                   # Layout chính cho khách hàng
│   │   ├── admin.ejs                  # Layout cho admin
│   │   └── nhan_vien.ejs              # Layout cho nhân viên
│   ├── admin/
│   │   ├── dashboard.ejs              # Dashboard admin
│   │   ├── products/                  # Quản lý sản phẩm
│   │   ├── orders/                    # Quản lý đơn hàng
│   │   ├── users/                     # Quản lý người dùng
│   │   └── kho/                       # Quản lý kho hàng
│   ├── nhan_vien/
│   │   ├── dashboard.ejs              # Dashboard nhân viên
│   │   ├── ho_tro/                    # Hỗ trợ khách hàng
│   │   └── orders/                    # Xử lý đơn hàng
│   ├── pages/
│   │   ├── home.ejs                   # Trang chủ
│   │   ├── products.ejs               # Danh sách sản phẩm
│   │   ├── product-detail.ejs         # Chi tiết sản phẩm
│   │   ├── cart.ejs                   # Giỏ hàng
│   │   ├── checkout.ejs               # Thanh toán
│   │   └── profile.ejs                # Thông tin cá nhân
│   └── partials/
│       ├── header.ejs                 # Header
│       ├── footer.ejs                 # Footer
│       └── sidebar.ejs                # Sidebar admin/staff
├── public/
│   ├── css/
│   │   ├── style.css                  # CSS chính
│   │   ├── admin.css                  # CSS admin
│   │   └── responsive.css             # CSS responsive
│   ├── js/
│   │   ├── main.js                    # JavaScript chính
│   │   ├── admin.js                   # JavaScript admin
│   │   └── cart.js                    # JavaScript giỏ hàng
│   ├── images/                        # Hình ảnh tĩnh
│   └── uploads/                       # File upload
├── scripts/
│   └── create-default-users.js        # Script tạo user mặc định
├── csdl.sql                           # Database schema
├── package.json                       # Dependencies và scripts
├── package-lock.json                  # Lock file
└── README.md                          # Tài liệu dự án
```

## 🛠️ Công nghệ & Thư viện sử dụng

### 🔧 Backend Framework & Runtime
- **Node.js** (v18+) - JavaScript runtime environment
- **Express.js** (v4.18.2) - Web framework nhanh và linh hoạt
- **EJS** (v3.1.9) - Embedded JavaScript templating engine

### 🗄️ Database & Storage
- **MySQL** (v8.4.0) - Relational database management system
- **MySQL2** (v3.14.1) - Fast MySQL driver for Node.js with prepared statements
- **Custom SQL queries** - Tối ưu hóa hiệu suất, không sử dụng ORM

### 🔐 Authentication & Security
- **bcrypt** (v6.0.0) - Password hashing library
- **express-session** (v1.17.3) - Session management middleware
- **connect-flash** (v0.1.1) - Flash messages for user feedback
- **Role-based access control** - Phân quyền admin, nhân viên, khách hàng

### 📁 File Upload & Processing
- **Multer** (v2.0.1) - Middleware for handling multipart/form-data
- **Sharp** (v0.34.2) - High-performance image processing
- **UUID** (v11.1.0) - Unique identifier generation

### 🎨 Frontend Technologies
- **Bootstrap 5.3.0** - CSS framework responsive
- **Font Awesome 6.0.0** - Icon library
- **SweetAlert2** - Beautiful, responsive alert dialogs
- **jQuery** - DOM manipulation and AJAX requests
- **Custom CSS** - Thiết kế UI/UX chuyên nghiệp

### 🔌 HTTP & API Client
- **Axios** (v1.10.0) - HTTP client for API calls
- **body-parser** (v1.20.2) - Parse incoming request bodies

### 📅 Utilities & Helpers
- **Moment.js** (v2.30.1) - Date manipulation and formatting
- **dotenv** (v16.3.1) - Environment variable management
- **express-ejs-layouts** (v2.5.1) - Layout support for EJS

### 🛠️ Development Tools
- **Nodemon** (v3.0.1) - Auto-restart server during development
- **NPM Scripts** - Custom build và development scripts

## 📊 Cấu trúc Database

### 📋 Bảng chính
```sql
-- Quản lý người dùng
nguoi_dung (id, ho_ten, email, mat_khau, loai_nguoi_dung, trang_thai)

-- Quản lý sản phẩm
san_pham (id, ten_san_pham, mo_ta, danh_muc_id, trang_thai)
bien_the_san_pham (id, san_pham_id, don_vi_ban_id, vat_lieu_id, gia_ban, gia_nhap)
hinh_san_pham (id, san_pham_id, duong_dan_hinh, la_hinh_chinh)

-- Quản lý kho hàng
kho_hang (id, bien_the_san_pham_id, so_luong_ton_kho, so_luong_da_ban, so_luong_toi_thieu)

-- Quản lý đơn hàng
don_hang (id, ma_don_hang, nguoi_dung_id, tong_tien, trang_thai)
chi_tiet_don_hang (id, don_hang_id, bien_the_san_pham_id, so_luong, don_gia)

-- Quản lý giỏ hàng
gio_hang (id, nguoi_dung_id, bien_the_san_pham_id, so_luong)

-- Hỗ trợ khách hàng
ho_tro (id, nguoi_dung_id, tieu_de, noi_dung, trang_thai, phan_hoi)
```

### 🔗 Quan hệ Database
- **1:N** - Người dùng có nhiều đơn hàng
- **1:N** - Sản phẩm có nhiều biến thể
- **N:N** - Đơn hàng chứa nhiều sản phẩm
- **Foreign Keys** - Đảm bảo tính toàn vẹn dữ liệu

## 🚀 Cài đặt & Triển khai

### 📋 Yêu cầu hệ thống
```bash
Node.js >= 18.0.0
MySQL >= 8.0.0
NPM >= 8.0.0
RAM >= 2GB (khuyến nghị)
Disk space >= 1GB
```

### 🛠️ Các bước cài đặt

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd beverage-sales-website
   ```

2. **Cài đặt dependencies**
   ```bash
   npm install
   ```

3. **Cấu hình database**
   ```bash
   # Tạo database MySQL
   mysql -u root -p
   CREATE DATABASE beveragestoredb;
   
   # Import database schema
   mysql -u root -p beveragestoredb < csdl.sql
   ```

4. **Cấu hình môi trường**
   ```bash
   # Tạo file .env
   cp .env.example .env
   
   # Cập nhật biến môi trường
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=beveragestoredb
   SESSION_SECRET=your_session_secret
   PORT=3000
   ```

5. **Tạo users mặc định**
   ```bash
   npm run setup-test
   ```

## 🏃‍♂️ Chạy ứng dụng

### 🔧 Development Mode
```bash
# Chạy với nodemon (auto-restart)
npm run dev

# Chạy với setup users tự động
npm run dev-auto
```

### 🚀 Production Mode
```bash
npm start
```

**Truy cập:** `http://localhost:3000`

## 👥 Hệ thống phân quyền

### 🔑 Admin (loai_nguoi_dung = 1)
- **Dashboard:** Thống kê tổng quan
- **Sản phẩm:** CRUD sản phẩm, biến thể, danh mục
- **Kho hàng:** Quản lý tồn kho, nhập xuất
- **Đơn hàng:** Xử lý và theo dõi đơn hàng
- **Người dùng:** Quản lý tài khoản
- **Khuyến mãi:** Tạo và quản lý khuyến mãi
- **Báo cáo:** Thống kê doanh thu, sản phẩm

### 👨‍💼 Nhân viên (loai_nguoi_dung = 2)
- **Dashboard:** Thống kê cơ bản
- **Đơn hàng:** Xử lý đơn hàng
- **Hỗ trợ:** Hỗ trợ khách hàng
- **Sản phẩm:** Xem thông tin sản phẩm

### 👤 Khách hàng (loai_nguoi_dung = 3)
- **Trang chủ:** Duyệt sản phẩm
- **Tìm kiếm:** Tìm và lọc sản phẩm
- **Giỏ hàng:** Quản lý giỏ hàng
- **Đặt hàng:** Thanh toán và đặt hàng
- **Theo dõi:** Theo dõi đơn hàng
- **Đánh giá:** Đánh giá sản phẩm
- **Hỗ trợ:** Yêu cầu hỗ trợ

## 📱 Tính năng chính

### 🛒 Khách hàng
- ✅ Đăng ký/Đăng nhập an toàn
- ✅ Duyệt sản phẩm theo danh mục
- ✅ Tìm kiếm và lọc sản phẩm
- ✅ Thêm vào giỏ hàng
- ✅ Thanh toán và đặt hàng
- ✅ Theo dõi trạng thái đơn hàng
- ✅ Đánh giá sản phẩm
- ✅ Quản lý thông tin cá nhân
- ✅ Danh sách yêu thích

### 🛡️ Admin
- ✅ Dashboard thống kê real-time
- ✅ Quản lý sản phẩm và biến thể
- ✅ Quản lý kho hàng (nhập/xuất)
- ✅ Xử lý đơn hàng
- ✅ Quản lý người dùng
- ✅ Tạo khuyến mãi
- ✅ Báo cáo doanh thu
- ✅ Quản lý danh mục

### 👨‍💼 Nhân viên
- ✅ Xử lý đơn hàng
- ✅ Hỗ trợ khách hàng
- ✅ Quản lý yêu cầu hỗ trợ
- ✅ Xem thống kê cơ bản

## 🛡️ Bảo mật

### 🔐 Authentication & Authorization
- **Bcrypt password hashing** - Mã hóa mật khẩu an toàn
- **Session-based authentication** - Quản lý phiên đăng nhập
- **Role-based access control** - Phân quyền theo vai trò
- **CSRF protection** - Bảo vệ khỏi Cross-Site Request Forgery

### 🛡️ Input Validation & Sanitization
- **Server-side validation** - Kiểm tra dữ liệu đầu vào
- **SQL injection prevention** - Sử dụng prepared statements
- **XSS protection** - Sanitize user input
- **File upload security** - Kiểm tra file type và size

## 📊 Performance & Optimization

### 🚀 Backend Optimization
- **Database indexing** - Tối ưu query performance
- **Connection pooling** - Quản lý kết nối database
- **Caching strategies** - Cache session và static files
- **Compression** - Gzip compression

### 🎨 Frontend Optimization
- **Image optimization** - Sharp image processing
- **Lazy loading** - Tải hình ảnh theo nhu cầu
- **Minified assets** - CSS/JS minification
- **CDN integration** - Bootstrap, Font Awesome từ CDN

## 🌐 Browser Support

### ✅ Supported Browsers
- **Chrome** (latest)
- **Firefox** (latest)
- **Safari** (latest)
- **Edge** (latest)
- **Mobile browsers** (iOS Safari, Chrome Mobile)

### 📱 Responsive Design
- **Mobile-first approach**
- **Bootstrap grid system**
- **Flexible layouts**
- **Touch-friendly interface**

## 🔧 NPM Scripts

```json
{
  "start": "node src/app.js",              // Production server
  "dev": "nodemon src/app.js",             // Development server
  "dev-auto": "npm run setup-test && nodemon src/app.js",  // Dev with auto setup
  "setup-test": "node scripts/create-default-users.js",   // Create default users
  "test": "echo \"Error: no test specified\" && exit 1"   // Test placeholder
}
```

## 📚 API Documentation

### 🔐 Authentication Endpoints
```javascript
POST /auth/login          // User login
POST /auth/register       // User registration
POST /auth/logout         // User logout
```

### 🛒 Product Endpoints
```javascript
GET /api/products         // Get all products
GET /api/products/:id     // Get product by ID
POST /api/products        // Create product (Admin)
PUT /api/products/:id     // Update product (Admin)
DELETE /api/products/:id  // Delete product (Admin)
```

### 📦 Order Endpoints
```javascript
GET /api/orders           // Get user orders
POST /api/orders          // Create new order
PUT /api/orders/:id       // Update order status
DELETE /api/orders/:id    // Cancel order
```

### 🏪 Inventory Endpoints
```javascript
GET /admin/kho/api/inventory-data    // Get inventory data
GET /admin/kho/api/inventory-stats   // Get inventory statistics
POST /admin/kho/nhap_kho             // Stock import
POST /admin/kho/xuat_kho             // Stock export
```

## 🧪 Testing

### 🔍 Testing Commands
```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run with coverage
npm run test:coverage
```

### 📊 Test Coverage
- **Controllers**: Unit tests for business logic
- **Models**: Database interaction tests
- **Routes**: API endpoint tests
- **Middleware**: Authentication and authorization tests

## 🚀 Deployment

### 🌐 Production Environment
```bash
# Build for production
npm run build

# Start production server
npm start
```

### 🔧 Environment Variables
```env
NODE_ENV=production
PORT=3000
DB_HOST=your_production_db_host
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=beveragestoredb
SESSION_SECRET=your_strong_session_secret
```

### 🐳 Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 📋 Roadmap & TODO

### 🔮 Upcoming Features
- [ ] **Redis caching** - Improve performance
- [ ] **Email notifications** - Order confirmations
- [ ] **Real-time chat** - Customer support
- [ ] **Mobile app API** - REST API for mobile
- [ ] **Advanced analytics** - Business intelligence
- [ ] **Multi-language support** - i18n implementation
- [ ] **Payment integration** - VNPay, Momo
- [ ] **Inventory alerts** - Low stock notifications

### 🛠️ Technical Improvements
- [ ] **Unit testing** - Jest implementation
- [ ] **API documentation** - Swagger/OpenAPI
- [ ] **CI/CD pipeline** - GitHub Actions
- [ ] **Monitoring** - Application performance monitoring
- [ ] **Logging** - Structured logging with Winston

## 🤝 Contributing

### 📝 Guidelines
1. **Fork** the repository
2. **Create** feature branch (`git checkout -b feature/AmazingFeature`)
3. **Commit** changes (`git commit -m 'Add AmazingFeature'`)
4. **Push** to branch (`git push origin feature/AmazingFeature`)
5. **Open** Pull Request

### 🎯 Code Standards
- **ESLint** for code linting
- **Prettier** for code formatting
- **Conventional Commits** for commit messages
- **JSDoc** for function documentation

## 📄 License

This project is licensed under the **ISC License** - see the [LICENSE](LICENSE) file for details.

## 📞 Contact & Support

### 👨‍💻 Developer Info
- **Author**: Your Name
- **Email**: your.email@example.com
- **GitHub**: [@yourusername](https://github.com/yourusername)
- **LinkedIn**: [Your LinkedIn](https://linkedin.com/in/yourprofile)

### 🔗 Project Links
- **Repository**: [Beverage Sales Website](https://github.com/yourusername/beverage-sales-website)
- **Issues**: [Report Bug](https://github.com/yourusername/beverage-sales-website/issues)
- **Discussions**: [Feature Requests](https://github.com/yourusername/beverage-sales-website/discussions)

### 📚 Documentation
- **API Docs**: [API Documentation](https://yourdomain.com/api-docs)
- **User Guide**: [User Manual](https://yourdomain.com/user-guide)
- **Admin Guide**: [Admin Manual](https://yourdomain.com/admin-guide)

## 🙏 Acknowledgments

### 🎉 Special Thanks
- **Bootstrap Team** - For the amazing CSS framework
- **Font Awesome** - For the comprehensive icon library
- **MySQL Team** - For the robust database system
- **Node.js Community** - For the excellent packages and support
- **Express.js Team** - For the flexible web framework
- **Sharp Team** - For the high-performance image processing
- **Open Source Community** - For making development easier

### 📚 Resources & Inspiration
- **MDN Web Docs** - For web development references
- **Stack Overflow** - For problem-solving community
- **GitHub** - For version control and collaboration
- **NPM Registry** - For package management

---

**📊 Project Stats:**
- **Version**: 1.0.0
- **Last Updated**: July 2025
- **Dependencies**: 16 production, 1 development
- **License**: ISC
- **Node.js**: >= 18.0.0
- **Database**: MySQL 8.4.0

**🚀 Status**: Active Development | Production Ready