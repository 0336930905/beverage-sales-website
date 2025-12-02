const NguoiDung = require('../src/models/NguoiDung');
const bcrypt = require('bcrypt');

// Tài khoản mặc định cho test
const defaultUsers = [
    {
        ho_ten: 'Admin Test',
        email: 'admin@test.com',
        so_dien_thoai: '0123456789',
        mat_khau: '123456',
        loai_nguoi_dung: 1 // Admin
    },
    {
        ho_ten: 'Nhân viên Test',
        email: 'nhanvien@test.com',
        so_dien_thoai: '0123456788',
        mat_khau: '123456',
        loai_nguoi_dung: 2 // Nhân viên
    },
    {
        ho_ten: 'Khách hàng Test',
        email: 'khachhang@test.com',
        so_dien_thoai: '0123456787',
        mat_khau: '123456',
        loai_nguoi_dung: 3 // Khách hàng
    }
];

async function createDefaultUsers() {
    try {
        console.log('🚀 Đang tạo tài khoản mặc định...');
        
        for (const userData of defaultUsers) {
            // Kiểm tra xem user đã tồn tại chưa
            const existingUser = await NguoiDung.findByEmail(userData.email);
            
            if (existingUser) {
                console.log(`ℹ️  Tài khoản ${userData.email} đã tồn tại`);
                continue;
            }
            
            // Tạo user mới
            const userId = await NguoiDung.create(userData);
            
            const userTypeText = {
                1: 'Admin',
                2: 'Nhân viên', 
                3: 'Khách hàng'
            };
            
            console.log(`✅ Đã tạo tài khoản ${userTypeText[userData.loai_nguoi_dung]}: ${userData.email} (ID: ${userId})`);
        }
        
        console.log('\n📋 Danh sách tài khoản test:');
        console.log('┌─────────────────────────────────────────────────────────┐');
        console.log('│                   TÀI KHOẢN TEST                       │');
        console.log('├─────────────────────────────────────────────────────────┤');
        console.log('│ ADMIN:                                                  │');
        console.log('│   Email: admin@test.com                                 │');
        console.log('│   Mật khẩu: 123456                                      │');
        console.log('├─────────────────────────────────────────────────────────┤');
        console.log('│ NHÂN VIÊN:                                              │');
        console.log('│   Email: nhanvien@test.com                              │');
        console.log('│   Mật khẩu: 123456                                      │');
        console.log('├─────────────────────────────────────────────────────────┤');
        console.log('│ KHÁCH HÀNG:                                             │');
        console.log('│   Email: khachhang@test.com                             │');
        console.log('│   Mật khẩu: 123456                                      │');
        console.log('└─────────────────────────────────────────────────────────┘');
        
        console.log('\n🎯 Sử dụng tài khoản admin@test.com để test các chức năng admin!');
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Lỗi khi tạo tài khoản:', error);
        process.exit(1);
    }
}

// Chạy script
createDefaultUsers();
