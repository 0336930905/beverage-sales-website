-- Migration script để thêm các cột cần thiết cho tự động ngừng bán sản phẩm hết hàng

-- Thêm cột deactivation_reason để ghi lý do tại sao sản phẩm bị ngừng bán
ALTER TABLE bien_the_san_pham 
ADD COLUMN IF NOT EXISTS deactivation_reason VARCHAR(255) NULL COMMENT 'Lý do ngừng bán sản phẩm';

-- Thêm cột updated_at để theo dõi thời gian cập nhật
ALTER TABLE bien_the_san_pham 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Thời gian cập nhật gần nhất';

-- Thêm index cho việc tìm kiếm sản phẩm bị ngừng bán do hết hàng
CREATE INDEX IF NOT EXISTS idx_deactivation_reason ON bien_the_san_pham(deactivation_reason);

-- Hiển thị cấu trúc bảng sau khi thêm
DESCRIBE bien_the_san_pham;
