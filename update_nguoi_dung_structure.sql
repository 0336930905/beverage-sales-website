-- Script cập nhật cấu trúc bảng nguoi_dung
-- Thêm cột so_dien_thoai vào bảng nguoi_dung để phù hợp với logic đăng ký

USE beveragestoredb;

-- Kiểm tra xem cột so_dien_thoai đã tồn tại chưa
SELECT COLUMN_NAME 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'beveragestoredb' 
AND TABLE_NAME = 'nguoi_dung' 
AND COLUMN_NAME = 'so_dien_thoai';

-- Thêm cột so_dien_thoai nếu chưa tồn tại
ALTER TABLE nguoi_dung 
ADD COLUMN so_dien_thoai VARCHAR(15) DEFAULT NULL 
AFTER email;

-- Kiểm tra cấu trúc bảng sau khi thêm cột
DESCRIBE nguoi_dung;

-- Cập nhật dữ liệu mẫu (nếu cần)
-- Giả sử dữ liệu hiện tại có thể có sự nhầm lẫn giữa email và số điện thoại
-- Cần kiểm tra và sửa thủ công nếu cần

-- Kiểm tra dữ liệu hiện tại
SELECT id, ho_ten, email, so_dien_thoai, loai_nguoi_dung, trang_thai 
FROM nguoi_dung 
ORDER BY id;

-- Thêm một số tài khoản test với cấu trúc mới
INSERT INTO nguoi_dung (mat_khau, ho_ten, email, so_dien_thoai, loai_nguoi_dung, trang_thai) 
VALUES 
('$2b$10$example1', 'Admin Test', 'admin@test.com', '0987654321', 1, 1),
('$2b$10$example2', 'Staff Test', 'staff@test.com', '0987654322', 2, 1),
('$2b$10$example3', 'Customer Test', 'customer@test.com', '0987654323', 3, 1)
ON DUPLICATE KEY UPDATE 
ho_ten = VALUES(ho_ten),
so_dien_thoai = VALUES(so_dien_thoai);

-- Kiểm tra kết quả
SELECT * FROM nguoi_dung ORDER BY id;
