const NguoiDung = require('../models/NguoiDung');
const DiaChi = require('../models/DiaChi'); // THÊM import

class AdminKhachHangController {
    // Hiển thị danh sách tài khoản
    async danhSach(req, res) {
        try {
            // ✅ Check và update schema nếu cần
            try {
                await NguoiDung.getTableSchema();
                // await NguoiDung.addMissingColumns(); // Uncomment nếu muốn auto-add columns
            } catch (schemaError) {
                console.log('Schema check failed:', schemaError.message);
            }
            
            const customers = await NguoiDung.getAllAccounts();
            
            // Chuyển đổi BIT field thành số nguyên để hiển thị đúng
            const processedCustomers = customers.map(customer => ({
                ...customer,
                trang_thai: Buffer.isBuffer(customer.trang_thai) 
                    ? (customer.trang_thai[0] === 1 ? 1 : 0)
                    : (customer.trang_thai === 1 ? 1 : 0)
            }));
            
            // Debug BIT field conversion
            console.log('=== DEBUG BIT FIELD CONVERSION ===');
            processedCustomers.slice(0, 3).forEach(customer => {
                console.log(`Customer ${customer.id}: trang_thai = ${customer.trang_thai} (${typeof customer.trang_thai})`);
            });
            
            // Tính toán thống kê với phân loại mới
            const stats = {
                total: processedCustomers.length,
                active: processedCustomers.filter(c => c.trang_thai === 1).length,
                inactive: processedCustomers.filter(c => c.trang_thai === 0).length,
                admin: processedCustomers.filter(c => c.loai_nguoi_dung === 1).length,      // Admin (cũ: Super Admin)
                staff: processedCustomers.filter(c => c.loai_nguoi_dung === 2).length,      // Nhân viên (cũ: Admin) 
                customer: processedCustomers.filter(c => c.loai_nguoi_dung === 3).length,   // Khách hàng
                vip: processedCustomers.filter(c => c.loai_nguoi_dung === 3 && c.la_khach_hang_vip === 1).length
            };

            // Debug log chi tiết để kiểm tra BIT conversion
            console.log('=== DEBUG CUSTOMER DATA WITH BIT CONVERSION ===');
            customers.forEach(customer => {
                console.log(`
                    ID: ${customer.id}
                    Name: ${customer.ho_ten}
                    Type: ${customer.loai_nguoi_dung} (${typeof customer.loai_nguoi_dung})
                    Status: ${customer.trang_thai} (${typeof customer.trang_thai})
                    Status === 1: ${customer.trang_thai === 1}
                    Status == 1: ${customer.trang_thai == 1}
                    Raw trang_thai: ${JSON.stringify(customer.trang_thai)}
                `);
            });
            console.log('Stats:', stats);

            res.render('admin/khach_hang/danh_sach', {
                title: 'Quản lý Tài khoản',
                subtitle: 'Quản lý tất cả tài khoản trong hệ thống',
                layout: 'layouts/admin',
                customers: processedCustomers,
                stats,
                success: req.query.success || null,
                error: req.query.error || null,
                warning: req.query.warning || null,
                info: req.query.info || null
            });
        } catch (error) {
            console.error('Error loading accounts:', error);
            res.render('admin/khach_hang/danh_sach', {
                title: 'Quản lý Tài khoản',
                subtitle: 'Quản lý tất cả tài khoản trong hệ thống',
                layout: 'layouts/admin',
                customers: [],
                stats: { total: 0, active: 0, inactive: 0, admin: 0, staff: 0, customer: 0, vip: 0 },
                success: null,
                error: 'Không thể tải danh sách tài khoản: ' + error.message,
                warning: null,
                info: null
            });
        }
    }

    // Xem chi tiết tài khoản - CẬP NHẬT
    async chiTiet(req, res) {
        try {
            const user = await NguoiDung.findById(req.params.id);
            if (!user) {
                return res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Không tìm thấy tài khoản.'));
            }

            // Lấy danh sách địa chỉ của user
            let addresses = [];
            try {
                addresses = await DiaChi.getByUserId(req.params.id);
            } catch (err) {
                console.log('No addresses found:', err.message);
            }

            // Lấy lịch sử đơn hàng nếu là khách hàng
            let orderHistory = [];
            if (user.loai_nguoi_dung === 3) {
                try {
                    orderHistory = await NguoiDung.getCustomerOrderHistory(req.params.id);
                } catch (err) {
                    console.log('No order history available:', err.message);
                }
            }

            res.render('admin/khach_hang/chi_tiet', {
                title: 'Chi tiết Tài khoản',
                subtitle: `Thông tin chi tiết - ${user.ho_ten}`,
                layout: 'layouts/admin',
                customer: user,
                addresses, // THÊM addresses
                orderHistory,
                success: req.query.success || null,
                error: req.query.error || null,
                warning: req.query.warning || null,
                info: req.query.info || null
            });
        } catch (error) {
            console.error('Error loading user details:', error);
            res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải thông tin tài khoản.'));
        }
    }

    // Cập nhật trạng thái tài khoản
    async capNhatTrangThai(req, res) {
        try {
            const { trang_thai, ly_do_khoa } = req.body;
            const userId = req.params.id;
            
            console.log('=== CAP NHAT TRANG THAI ===');
            console.log('User ID:', userId);
            console.log('Trang thai:', trang_thai, 'Type:', typeof trang_thai);
            console.log('Ly do khoa:', ly_do_khoa);
            
            // Validate input
            if (!userId || !trang_thai) {
                return res.redirect('/admin/khach_hang/danh_sach?error=' + 
                    encodeURIComponent('Dữ liệu không hợp lệ.'));
            }
            
            // Bảo vệ Admin
            const user = await NguoiDung.getUserById(userId);
            if (user && user.loai_nguoi_dung === 1) {
                return res.redirect('/admin/khach_hang/danh_sach?error=' + 
                    encodeURIComponent('Không thể thay đổi trạng thái Admin.'));
            }
            
            // Cập nhật trạng thái và lý do khóa
            const result = await NguoiDung.updateStatusWithNote(userId, trang_thai, ly_do_khoa);
            
            if (result.affectedRows > 0) {
                const actionMessage = trang_thai == 0 ? 'Khóa tài khoản' : 'Mở khóa tài khoản';
                console.log(`${actionMessage} thành công`);
                res.redirect('/admin/khach_hang/danh_sach?success=' + 
                    encodeURIComponent(`${actionMessage} thành công!`));
            } else {
                res.redirect('/admin/khach_hang/danh_sach?error=' + 
                    encodeURIComponent('Không thể cập nhật trạng thái. Tài khoản không tồn tại.'));
            }
        } catch (error) {
            console.error('Error updating account status:', error);
            res.redirect('/admin/khach_hang/danh_sach?error=' + 
                encodeURIComponent('Cập nhật trạng thái thất bại: ' + error.message));
        }
    }

    // Cập nhật VIP status
    async capNhatVIP(req, res) {
        try {
            const { la_khach_hang_vip } = req.body;
            const userId = req.params.id;
            
            // Kiểm tra chỉ cho phép cập nhật VIP cho khách hàng (loai_nguoi_dung = 3)
            const user = await NguoiDung.getUserById(userId);
            if (!user || user.loai_nguoi_dung !== 3) {
                return res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Chỉ có thể cập nhật VIP cho khách hàng.'));
            }
            
            const result = await NguoiDung.updateVIPStatus(userId, la_khach_hang_vip);
            
            if (result.affectedRows > 0) {
                const message = la_khach_hang_vip == 1 ? 'Nâng cấp VIP' : 'Hủy VIP';
                
                // Thêm ghi chú
                const action = la_khach_hang_vip == 1 ? 'NANG_CAP_VIP' : 'HUY_VIP';
                const note = la_khach_hang_vip == 1 ? 'Nâng cấp thành khách hàng VIP' : 'Hủy trạng thái VIP';
                await NguoiDung.addAccountNote(userId, action, note, 'Admin');
                
                res.redirect('/admin/khach_hang/danh_sach?success=' + encodeURIComponent(`${message} thành công!`));
            } else {
                res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Không tìm thấy tài khoản để cập nhật.'));
            }
        } catch (error) {
            console.error('Error updating VIP status:', error);
            res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Cập nhật VIP thất bại: ' + error.message));
        }
    }

    // API tìm kiếm và lọc khách hàng
    async searchCustomers(req, res) {
        try {
            const { search, role, status, page = 1, limit = 25 } = req.query;
            
            // Build query conditions
            let conditions = [];
            let params = [];
            
            // Search by name
            if (search && search.trim()) {
                conditions.push('ho_ten LIKE ?');
                params.push(`%${search.trim()}%`);
            }
            
            // Filter by role
            if (role && role !== '') {
                conditions.push('loai_nguoi_dung = ?');
                params.push(parseInt(role));
            }
            
            // Filter by status
            if (status && status !== '') {
                conditions.push('trang_thai = ?');
                params.push(parseInt(status));
            }
            
            // Build SQL query - chỉ select các cột có tồn tại
            let sql = `
                SELECT 
                    id,
                    ho_ten,
                    email,
                    so_dien_thoai,
                    loai_nguoi_dung,
                    trang_thai,
                    ngay_tao,
                    COALESCE(la_khach_hang_vip, 0) as la_khach_hang_vip
                FROM nguoi_dung
            `;
            
            if (conditions.length > 0) {
                sql += ' WHERE ' + conditions.join(' AND ');
            }
            
            sql += ' ORDER BY id DESC';
            
            // Add pagination
            const offset = (parseInt(page) - 1) * parseInt(limit);
            sql += ` LIMIT ${parseInt(limit)} OFFSET ${offset}`;
            
            // Execute query
            const db = require('../config/database');
            const customers = await new Promise((resolve, reject) => {
                db.query(sql, params, (err, results) => {
                    if (err) reject(err);
                    else {
                        // Chuyển đổi BIT field thành số nguyên
                        const processedResults = results.map(customer => ({
                            ...customer,
                            trang_thai: customer.trang_thai && customer.trang_thai[0] === 1 ? 1 : 0
                        }));
                        resolve(processedResults);
                    }
                });
            });
            
            // Count total records
            let countSql = 'SELECT COUNT(*) as total FROM nguoi_dung';
            if (conditions.length > 0) {
                countSql += ' WHERE ' + conditions.join(' AND ');
            }
            
            const totalResult = await new Promise((resolve, reject) => {
                db.query(countSql, params, (err, results) => {
                    if (err) reject(err);
                    else resolve(results[0].total);
                });
            });
            
            res.json({
                success: true,
                data: customers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: totalResult,
                    pages: Math.ceil(totalResult / parseInt(limit))
                }
            });
            
        } catch (error) {
            console.error('Error searching customers:', error);
            res.json({
                success: false,
                message: 'Lỗi tìm kiếm khách hàng: ' + error.message
            });
        }
    }

    // Lấy dữ liệu thống kê (API)
    async getCustomerStats(req, res) {
        try {
            const stats = await NguoiDung.getCustomerStatistics();
            res.json({ 
                success: true, 
                stats 
            });
        } catch (error) {
            console.error('Error getting customer stats:', error);
            res.json({ success: false, message: 'Lấy thống kê thất bại: ' + error.message });
        }
    }

    // Export danh sách tài khoản
    async exportCustomers(req, res) {
        try {
            const type = req.query.type || 'all'; // all, vip, active, inactive
            
            let customers = await NguoiDung.getAllAccounts();
            
            // Lọc theo type
            if (type === 'vip') {
                customers = customers.filter(c => 
                    c.loai_nguoi_dung === 3 && 
                    (c.tong_chi_tieu >= 5000000 || c.la_khach_hang_vip === 1)
                );
            } else if (type === 'active') {
                customers = customers.filter(c => c.trang_thai === 1);
            } else if (type === 'inactive') {
                customers = customers.filter(c => c.trang_thai === 0);
            }
            
            // Tạo CSV content
            let csvContent = 'ID,Họ tên,Email,Số điện thoại,Loại tài khoản,Trạng thái,Ngày tạo,Tổng chi tiêu\n';
            
            customers.forEach(customer => {
                const userType = customer.loai_nguoi_dung === 1 ? 'Admin' : 
                               customer.loai_nguoi_dung === 2 ? 'Nhân viên' : 'Khách hàng';
                const status = customer.trang_thai === 1 ? 'Hoạt động' : 'Bị khóa';
                const date = customer.ngay_tao ? new Date(customer.ngay_tao).toLocaleDateString('vi-VN') : 'N/A';
                const spending = customer.loai_nguoi_dung === 3 ? (customer.tong_chi_tieu || 0) : 'N/A';
                
                csvContent += `${customer.id},"${customer.ho_ten}","${customer.email}","${customer.so_dien_thoai || ''}","${userType}","${status}","${date}","${spending}"\n`;
            });
            
            // Set headers for download
            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="khach_hang_${type}_${new Date().toISOString().split('T')[0]}.csv"`);
            
            // Add BOM for proper UTF-8 encoding in Excel
            res.write('\uFEFF');
            res.end(csvContent);
            
        } catch (error) {
            console.error('Error exporting customers:', error);
            res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Xuất file thất bại: ' + error.message));
        }
    }

    // Cập nhật method updateAccount
    async updateAccount(req, res) {
        try {
            const userId = req.params.id;
            const { ho_ten, email, so_dien_thoai, dia_chi, loai_nguoi_dung } = req.body;
            
            const user = await NguoiDung.getUserById(userId);
            if (!user) {
                return res.json({ success: false, message: 'Không tìm thấy tài khoản' });
            }
            
            // Kiểm tra quyền thay đổi loại người dùng
            if (loai_nguoi_dung !== undefined) {
                const newUserType = parseInt(loai_nguoi_dung);
                const oldUserType = user.loai_nguoi_dung;
                
                // Không cho phép thay đổi Admin chính (ID = 1) 
                if (userId == 1 && newUserType !== 1) {
                    return res.json({ success: false, message: 'Không thể thay đổi loại tài khoản Admin chính' });
                }
                
                // Kiểm tra loại người dùng hợp lệ
                if (![1, 2, 3].includes(newUserType)) {
                    return res.json({ success: false, message: 'Loại người dùng không hợp lệ' });
                }
            }
            
            // Sử dụng method linh hoạt
            await NguoiDung.updateAccountFlexible(userId, { 
                ho_ten, 
                email, 
                so_dien_thoai, 
                dia_chi, 
                loai_nguoi_dung 
            });
            
            // Thêm ghi chú với thông tin thay đổi
            try {
                let note = 'Cập nhật thông tin tài khoản';
                if (loai_nguoi_dung !== undefined && loai_nguoi_dung != user.loai_nguoi_dung) {
                    const userTypes = {
                        1: 'Admin',
                        2: 'Nhân viên', 
                        3: 'Khách hàng'
                    };
                    note += ` - Thay đổi loại người dùng từ ${userTypes[user.loai_nguoi_dung]} thành ${userTypes[loai_nguoi_dung]}`;
                }
                await NguoiDung.addAccountNote(userId, 'CAP_NHAT_THONG_TIN', note, 'Admin');
            } catch (noteError) {
                console.log('Could not add note for account update:', noteError.message);
            }
            
            res.json({ 
                success: true, 
                message: 'Cập nhật thông tin tài khoản thành công!'
            });
        } catch (error) {
            console.error('Error updating account:', error);
            res.json({ success: false, message: 'Cập nhật tài khoản thất bại: ' + error.message });
        }
    }

    // Hiển thị form cập nhật tài khoản
    async showUpdateAccountForm(req, res) {
        try {
            const userId = req.params.id;
            const customer = await NguoiDung.getUserById(userId);
            
            if (!customer) {
                return res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Không tìm thấy tài khoản'));
            }
            
            res.render('admin/khach_hang/cap_nhat_tai_khoan', {
                title: 'Cập nhật Tài khoản',
                subtitle: `Chỉnh sửa thông tin - ${customer.ho_ten}`,
                layout: 'layouts/admin',
                customer,
                success: req.query.success || null,
                error: req.query.error || null
            });
        } catch (error) {
            console.error('Error showing update form:', error);
            res.redirect('/admin/khach_hang/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải form cập nhật'));
        }
    }

    // Cập nhật tài khoản từ form riêng biệt
    async capNhatTaiKhoan(req, res) {
        try {
            const userId = req.params.id;
            const { ho_ten, email, so_dien_thoai, loai_nguoi_dung } = req.body;
            
            console.log('=== CAP NHAT TAI KHOAN ===');
            console.log('User ID:', userId);
            console.log('Data:', { ho_ten, email, so_dien_thoai, loai_nguoi_dung });
            
            // Kiểm tra user tồn tại
            const user = await NguoiDung.getUserById(userId);
            if (!user) {
                console.log('User not found:', userId);
                return res.redirect(`/admin/khach_hang/cap-nhat-tai-khoan/${userId}?error=` + 
                    encodeURIComponent('Không tìm thấy tài khoản'));
            }
            
            // Validate dữ liệu đầu vào
            if (!ho_ten || !email || !so_dien_thoai || !loai_nguoi_dung) {
                return res.redirect(`/admin/khach_hang/cap-nhat-tai-khoan/${userId}?error=` + 
                    encodeURIComponent('Vui lòng nhập đầy đủ thông tin bắt buộc'));
            }
            
            // Kiểm tra email đã tồn tại (trừ user hiện tại)
            const existingUser = await NguoiDung.findByEmail(email);
            if (existingUser && existingUser.id !== parseInt(userId)) {
                return res.redirect(`/admin/khach_hang/cap-nhat-tai-khoan/${userId}?error=` + 
                    encodeURIComponent('Email đã được sử dụng bởi tài khoản khác'));
            }
            
            // Cập nhật thông tin
            const updateData = {
                ho_ten: ho_ten.trim(),
                email: email.trim().toLowerCase(),
                so_dien_thoai: so_dien_thoai.trim(),
                loai_nguoi_dung: parseInt(loai_nguoi_dung)
            };
            
            const result = await NguoiDung.updateAccountFlexible(userId, updateData);
            
            console.log('Update result:', result);
            
            if (result.affectedRows > 0) {
                console.log('Update successful, redirecting to danh_sach');
                return res.redirect('/admin/khach_hang/danh_sach?success=' + 
                    encodeURIComponent('Cập nhật tài khoản thành công'));
            } else {
                console.log('No rows affected, redirecting back to form');
                return res.redirect(`/admin/khach_hang/cap-nhat-tai-khoan/${userId}?error=` + 
                    encodeURIComponent('Không có thay đổi nào được thực hiện'));
            }
        } catch (error) {
            console.error('Error updating account:', error);
            return res.redirect(`/admin/khach_hang/cap-nhat-tai-khoan/${req.params.id}?error=` + 
                encodeURIComponent('Cập nhật tài khoản thất bại: ' + error.message));
        }
    }

    // Đổi mật khẩu tài khoản
    async changePassword(req, res) {
        try {
            const userId = req.params.id;
            const { currentPassword, newPassword, confirmPassword, resetToRandom } = req.body;
            
            const user = await NguoiDung.getUserById(userId);
            if (!user) {
                return res.json({ success: false, message: 'Không tìm thấy tài khoản' });
            }
            
            let finalPassword = newPassword;
            let passwordToSave = '';
            
            if (resetToRandom === 'true') {
                // Reset về mật khẩu ngẫu nhiên
                finalPassword = NguoiDung.generateRandomPassword(10);
                passwordToSave = finalPassword;
            } else {
                // Đổi mật khẩu thủ công - BỎ ràng buộc
                if (!newPassword || !confirmPassword) {
                    return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin mật khẩu' });
                }
                
                if (newPassword !== confirmPassword) {
                    return res.json({ success: false, message: 'Mật khẩu xác nhận không khớp' });
                }
                
                // BỎ ràng buộc 6 ký tự
                if (newPassword.length < 1) {
                    return res.json({ success: false, message: 'Mật khẩu không được để trống' });
                }
            }
            
            // Đổi mật khẩu
            await NguoiDung.changePassword(userId, finalPassword);
            
            // Thêm ghi chú
            try {
                const action = resetToRandom === 'true' ? 'RESET_MAT_KHAU' : 'DOI_MAT_KHAU';
                const note = resetToRandom === 'true' ? 
                    'Mật khẩu đã được reset về mật khẩu ngẫu nhiên' : 
                    'Mật khẩu đã được thay đổi';
                await NguoiDung.addAccountNote(userId, action, note, 'Admin');
            } catch (noteError) {
                console.log('Could not add note for password change:', noteError.message);
            }
            
            res.json({ 
                success: true, 
                message: 'Đổi mật khẩu thành công!',
                newPassword: resetToRandom === 'true' ? passwordToSave : undefined
            });
        } catch (error) {
            console.error('Error changing password:', error);
            res.json({ success: false, message: 'Đổi mật khẩu thất bại: ' + error.message });
        }
    }

    // Thêm method danhSachVIP nếu chưa có
    async danhSachVIP(req, res) {
        try {
            const customers = await NguoiDung.getAllAccounts();
            
            // Lọc chỉ khách hàng VIP
            const vipCustomers = customers.filter(c => 
                c.loai_nguoi_dung === 3 && (c.tong_chi_tieu >= 5000000 || c.la_khach_hang_vip === 1)
            );
            
            const stats = {
                total: vipCustomers.length,
                active: vipCustomers.filter(c => c.trang_thai === 1).length,
                inactive: vipCustomers.filter(c => c.trang_thai === 0).length,
                totalSpending: vipCustomers.reduce((sum, c) => sum + (c.tong_chi_tieu || 0), 0)
            };

            res.render('admin/khach_hang/danh_sach_vip', {
                title: 'Khách hàng VIP',
                subtitle: 'Danh sách khách hàng VIP',
                layout: 'layouts/admin',
                customers: vipCustomers,
                stats,
                success: req.query.success || null,
                error: req.query.error || null,
                warning: req.query.warning || null,
                info: req.query.info || null
            });
        } catch (error) {
            console.error('Error loading VIP customers:', error);
            res.render('admin/khach_hang/danh_sach_vip', {
                title: 'Khách hàng VIP',
                subtitle: 'Danh sách khách hàng VIP',
                layout: 'layouts/admin',
                customers: [],
                stats: { total: 0, active: 0, inactive: 0, totalSpending: 0 },
                success: null,
                error: 'Không thể tải danh sách khách hàng VIP: ' + error.message,
                warning: null,
                info: null
            });
        }
    }

    // Thêm method deleteAccount nếu chưa có
    async deleteAccount(req, res) {
        try {
            const userId = req.params.id;
            
            const user = await NguoiDung.getUserById(userId);
            if (!user) {
                return res.json({ success: false, message: 'Không tìm thấy tài khoản' });
            }
            
            if (user.loai_nguoi_dung !== 3) {
                return res.json({ success: false, message: 'Chỉ có thể xóa tài khoản khách hàng' });
            }
            
            try {
                await NguoiDung.addAccountNote(userId, 'XOA_TAI_KHOAN', 'Tài khoản bị xóa bởi Admin', 'Admin');
            } catch (noteError) {
                console.log('Could not add deletion note:', noteError.message);
            }
            
            const result = await NguoiDung.deleteAccount(userId);
            
            if (result.affectedRows > 0) {
                res.json({ 
                    success: true, 
                    message: 'Xóa tài khoản thành công!'
                });
            } else {
                res.json({ success: false, message: 'Không thể xóa tài khoản' });
            }
        } catch (error) {
            console.error('Error deleting account:', error);
            res.json({ success: false, message: 'Xóa tài khoản thất bại: ' + error.message });
        }
    }

    // Tạo tài khoản mới
    async taoTaiKhoanMoi(req, res) {
        try {
            console.log('=== TAO TAI KHOAN MOI REQUEST ===');
            console.log('Method:', req.method);
            console.log('Body:', req.body);
            console.log('User:', req.user);
            
            const { 
                ho_ten, 
                email, 
                so_dien_thoai, 
                mat_khau, 
                xac_nhan_mat_khau,
                loai_nguoi_dung
            } = req.body;
            
            console.log('Extracted data:', { ho_ten, email, so_dien_thoai, loai_nguoi_dung });
            
            // Validate required fields
            if (!ho_ten || !email || !loai_nguoi_dung) {
                console.log('Validation failed: Missing required fields');
                const errorMessage = 'Vui lòng nhập đầy đủ thông tin bắt buộc (Họ tên, Email, Loại tài khoản)';
                
                if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                    return res.json({ success: false, message: errorMessage });
                } else {
                    return res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent(errorMessage));
                }
            }
            
            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                const errorMessage = 'Email không hợp lệ';
                
                if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                    return res.json({ success: false, message: errorMessage });
                } else {
                    return res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent(errorMessage));
                }
            }
            
            // Validate phone number if provided
            if (so_dien_thoai && !/^[\d\s\-\+\(\)]{10,15}$/.test(so_dien_thoai)) {
                const errorMessage = 'Số điện thoại không hợp lệ';
                
                if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                    return res.json({ success: false, message: errorMessage });
                } else {
                    return res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent(errorMessage));
                }
            }
            
            // Validate password confirmation if password is provided
            if (mat_khau && mat_khau !== xac_nhan_mat_khau) {
                const errorMessage = 'Mật khẩu xác nhận không khớp';
                
                if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                    return res.json({ success: false, message: errorMessage });
                } else {
                    return res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent(errorMessage));
                }
            }
            
            // Validate account type
            const validAccountTypes = [1, 2, 3]; // 1: Admin, 2: Staff, 3: Customer
            if (!validAccountTypes.includes(parseInt(loai_nguoi_dung))) {
                const errorMessage = 'Loại tài khoản không hợp lệ';
                
                if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                    return res.json({ success: false, message: errorMessage });
                } else {
                    return res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent(errorMessage));
                }
            }
            
            // Check if email already exists
            const existingUser = await NguoiDung.findByEmail(email);
            if (existingUser) {
                const errorMessage = 'Email đã tồn tại trong hệ thống';
                
                if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                    return res.json({ success: false, message: errorMessage });
                } else {
                    return res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent(errorMessage));
                }
            }
            
            // Generate random password if not provided
            const finalPassword = mat_khau || NguoiDung.generateRandomPassword(8);
            
            // Create user data - following the same pattern as registration
            const userData = {
                ho_ten: ho_ten.trim(),
                email: email.trim().toLowerCase(),
                so_dien_thoai: so_dien_thoai ? so_dien_thoai.trim() : null,
                mat_khau: finalPassword,
                loai_nguoi_dung: parseInt(loai_nguoi_dung),
                trang_thai: 1 // Active by default
            };
            
            // Create new account
            const newUserId = await NguoiDung.create(userData);
            
            if (!newUserId) {
                return res.json({ 
                    success: false, 
                    message: 'Không thể tạo tài khoản. Vui lòng thử lại.' 
                });
            }
            
            // Add account creation note
            try {
                const userTypes = {
                    1: 'Admin',
                    2: 'Nhân viên',
                    3: 'Khách hàng'
                };
                const note = `Tài khoản ${userTypes[loai_nguoi_dung]} được tạo bởi Admin`;
                await NguoiDung.addAccountNote(newUserId, 'TAO_TAI_KHOAN', note, 'Admin');
            } catch (noteError) {
                console.log('Could not add account creation note:', noteError.message);
            }
            
            // Check if it's AJAX request
            if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                res.json({ 
                    success: true, 
                    message: 'Tạo tài khoản thành công!',
                    data: {
                        userId: newUserId,
                        generatedPassword: !mat_khau ? finalPassword : null,
                        userInfo: {
                            ho_ten: userData.ho_ten,
                            email: userData.email,
                            loai_nguoi_dung: userData.loai_nguoi_dung
                        }
                    }
                });
            } else {
                // Regular form submission - redirect with success message
                let successMessage = 'Tạo tài khoản thành công!';
                if (!mat_khau) {
                    successMessage += ` Mật khẩu được tạo: ${finalPassword}`;
                }
                res.redirect('/admin/khach_hang/danh_sach?success=' + encodeURIComponent(successMessage));
            }
            
        } catch (error) {
            console.error('Error creating new account:', error);
            
            // Check if it's AJAX request
            if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                res.json({ 
                    success: false, 
                    message: 'Tạo tài khoản thất bại: ' + error.message 
                });
            } else {
                // Regular form submission - redirect with error message
                res.redirect('/admin/khach_hang/tao-tai-khoan?error=' + encodeURIComponent('Tạo tài khoản thất bại: ' + error.message));
            }
        }
    }

    // Hiển thị form tạo tài khoản mới
    async showCreateAccountForm(req, res) {
        try {
            res.render('admin/khach_hang/tao_tai_khoan', {
                title: 'Tạo Tài khoản Mới',
                subtitle: 'Thêm tài khoản mới vào hệ thống',
                layout: 'layouts/admin',
                success: req.query.success || null,
                error: req.query.error || null,
                warning: req.query.warning || null,
                info: req.query.info || null
            });
        } catch (error) {
            console.error('Error showing create account form:', error);
            res.redirect('/admin/khach_hang/danh_sach?error=' + 
                encodeURIComponent('Không thể hiển thị form tạo tài khoản'));
        }
    }

    // Hiển thị danh sách đánh giá
    async danhGia(req, res) {
        try {
            const query = `
                SELECT 
                    dg.*,
                    nd.ho_ten as ten_khach_hang,
                    nd.email as email_khach_hang,
                    sp.ten_san_pham,
                    hsp.duong_dan_hinh as hinh_anh_san_pham, -- Lấy hình ảnh từ bảng hinh_san_pham
                    btsp.gia_ban -- Lấy giá bán từ bảng bien_the_san_pham
                FROM danh_gia dg
                LEFT JOIN nguoi_dung nd ON dg.nguoi_dung_id = nd.id
                LEFT JOIN san_pham sp ON dg.san_pham_id = sp.id
                LEFT JOIN bien_the_san_pham btsp ON sp.id = btsp.san_pham_id AND btsp.trang_thai = 1 -- Chỉ lấy biến thể đang hoạt động
                LEFT JOIN hinh_san_pham hsp ON sp.id = hsp.san_pham_id AND hsp.la_hinh_chinh = 1 -- Chỉ lấy hình chính
                ORDER BY dg.ngay_danh_gia DESC -- ✅ Sửa thành ngay_danh_gia
            `;
            
            const reviews = await new Promise((resolve, reject) => {
                const db = require('../config/database');
                db.query(query, (err, results) => {
                    if (err) {
                        console.error('Error fetching reviews:', err);
                        reject(err);
                    } else {
                        // Xử lý dữ liệu đánh giá
                        const processedReviews = results.map(review => {
                            return {
                                ...review,
                                rating_class: this.getRatingClass(review.diem_danh_gia),
                                rating_stars: this.getStarsHtml(review.diem_danh_gia),
                                status_class: review.trang_thai === 1 ? 'success' : 
                                             review.trang_thai === 0 ? 'warning' : 'danger',
                                status_text: review.trang_thai === 1 ? 'Đã duyệt' : 
                                            review.trang_thai === 0 ? 'Chờ duyệt' : 'Bị ẩn'
                            };
                        });
                        resolve(processedReviews);
                    }
                });
            });

            // Thống kê đánh giá
            const stats = {
                total: reviews.length,
                approved: reviews.filter(r => r.trang_thai === 1).length,
                pending: reviews.filter(r => r.trang_thai === 0).length,
                hidden: reviews.filter(r => r.trang_thai === -1).length,
                avg_rating: reviews.length > 0 ? 
                    (reviews.reduce((sum, r) => sum + r.diem_danh_gia, 0) / reviews.length).toFixed(1) : 0,
                five_star: reviews.filter(r => r.diem_danh_gia === 5).length,
                four_star: reviews.filter(r => r.diem_danh_gia === 4).length,
                three_star: reviews.filter(r => r.diem_danh_gia === 3).length,
                two_star: reviews.filter(r => r.diem_danh_gia === 2).length,
                one_star: reviews.filter(r => r.diem_danh_gia === 1).length
            };

            res.render('admin/khach_hang/danh_gia', {
                title: 'Quản lý Đánh giá',
                subtitle: 'Quản lý đánh giá và phản hồi khách hàng',
                layout: 'layouts/admin',
                reviews,
                stats,
                success: req.query.success || null,
                error: req.query.error || null,
                warning: req.query.warning || null,
                info: req.query.info || null
            });

        } catch (error) {
            console.error('Error loading reviews:', error);
            res.render('admin/khach_hang/danh_gia', {
                title: 'Quản lý Đánh giá',
                subtitle: 'Quản lý đánh giá và phản hồi khách hàng',
                layout: 'layouts/admin',
                reviews: [],
                stats: { total: 0, approved: 0, pending: 0, hidden: 0, avg_rating: 0 },
                success: null,
                error: 'Không thể tải danh sách đánh giá: ' + error.message,
                warning: null,
                info: null
            });
        }
    }

    // Helper methods cho đánh giá
    getRatingClass(rating) {
        if (rating >= 4) return 'success';
        if (rating >= 3) return 'warning';
        return 'danger';
    }

    getStarsHtml(rating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                html += '<i class="fas fa-star text-warning"></i>';
            } else {
                html += '<i class="far fa-star text-muted"></i>';
            }
        }
        return html;
    }

    // Cập nhật trạng thái đánh giá
    async capNhatTrangThaiDanhGia(req, res) {
        try {
            const { trang_thai, ly_do } = req.body;
            const reviewId = req.params.id;

            const db = require('../config/database');
            const query = 'UPDATE danh_gia SET trang_thai = ?, ly_do_tu_choi = ? WHERE id = ?';
            
            await new Promise((resolve, reject) => {
                db.query(query, [trang_thai, ly_do || null, reviewId], (err, result) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(result);
                    }
                });
            });

            const statusText = trang_thai == 1 ? 'Duyệt' : 
                              trang_thai == 0 ? 'Chờ duyệt' : 'Ẩn';

            res.redirect('/admin/khach_hang/danh_gia?success=' + 
                encodeURIComponent(`${statusText} đánh giá thành công!`));

        } catch (error) {
            console.error('Error updating review status:', error);
            res.redirect('/admin/khach_hang/danh_gia?error=' + 
                encodeURIComponent('Cập nhật trạng thái thất bại: ' + error.message));
        }
    }

    // Xóa đánh giá
    async xoaDanhGia(req, res) {
        try {
            const reviewId = req.params.id;

            const db = require('../config/database');
            const query = 'DELETE FROM danh_gia WHERE id = ?';
            
            await new Promise((resolve, reject) => {
                db.query(query, [reviewId], (err, result) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(result);
                    }
                });
            });

            res.json({ success: true, message: 'Xóa đánh giá thành công!' });

        } catch (error) {
            console.error('Error deleting review:', error);
            res.json({ success: false, message: 'Xóa đánh giá thất bại: ' + error.message });
        }
    }

    // Phản hồi đánh giá
    async phanHoiDanhGia(req, res) {
        try {
            const { noi_dung_phan_hoi } = req.body;
            const reviewId = req.params.id;

            const db = require('../config/database');
            const query = `
                UPDATE danh_gia 
                SET phan_hoi_admin = ?, ngay_phan_hoi = NOW() 
                WHERE id = ?
            `;
            
            await new Promise((resolve, reject) => {
                db.query(query, [noi_dung_phan_hoi, reviewId], (err, result) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(result);
                    }
                });
            });

            res.json({ success: true, message: 'Phản hồi đánh giá thành công!' });

        } catch (error) {
            console.error('Error responding to review:', error);
            res.json({ success: false, message: 'Phản hồi thất bại: ' + error.message });
        }
    }

    // THÊM method quản lý địa chỉ
    async addAddress(req, res) {
        try {
            const userId = req.params.id;
            const { ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, la_dia_chi_mac_dinh } = req.body;
            
            const addressData = {
                nguoi_dung_id: userId,
                ten_nguoi_nhan,
                so_dien_thoai,
                dia_chi_chi_tiet,
                phuong_xa,
                quan_huyen,
                tinh_thanh,
                la_dia_chi_mac_dinh: la_dia_chi_mac_dinh || 0
            };
            
            await DiaChi.create(addressData);
            
            res.redirect(`/admin/khach_hang/chi_tiet/${userId}?success=` + 
                encodeURIComponent('Thêm địa chỉ thành công!'));
        } catch (error) {
            console.error('Error adding address:', error);
            res.redirect(`/admin/khach_hang/chi_tiet/${req.params.id}?error=` + 
                encodeURIComponent('Thêm địa chỉ thất bại: ' + error.message));
        }
    }

    async updateAddress(req, res) {
        try {
            const { addressId } = req.params;
            const { ten_nguoi_nhan, so_dien_thoai, dia_chi_chi_tiet, phuong_xa, quan_huyen, tinh_thanh, la_dia_chi_mac_dinh } = req.body;
            
            const addressData = {
                ten_nguoi_nhan,
                so_dien_thoai,
                dia_chi_chi_tiet,
                phuong_xa,
                quan_huyen,
                tinh_thanh,
                la_dia_chi_mac_dinh: la_dia_chi_mac_dinh || 0
            };
            
            await DiaChi.update(addressId, addressData);
            
            res.json({ success: true, message: 'Cập nhật địa chỉ thành công!' });
        } catch (error) {
            console.error('Error updating address:', error);
            res.json({ success: false, message: 'Cập nhật địa chỉ thất bại: ' + error.message });
        }
    }

    async deleteAddress(req, res) {
        try {
            const { addressId } = req.params;
            
            await DiaChi.delete(addressId);
            
            res.json({ success: true, message: 'Xóa địa chỉ thành công!' });
        } catch (error) {
            console.error('Error deleting address:', error);
            res.json({ success: false, message: 'Xóa địa chỉ thất bại: ' + error.message });
        }
    }

    async setDefaultAddress(req, res) {
        try {
            const { addressId } = req.params;
            
            await DiaChi.setDefault(addressId);
            
            res.json({ success: true, message: 'Đặt địa chỉ mặc định thành công!' });
        } catch (error) {
            console.error('Error setting default address:', error);
            res.json({ success: false, message: 'Đặt địa chỉ mặc định thất bại: ' + error.message });
        }
    }
}

module.exports = new AdminKhachHangController();