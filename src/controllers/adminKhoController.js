const KhoHang = require('../models/KhoHang');
const BienTheSanPham = require('../models/BienTheSanPham');
const SanPham = require('../models/SanPham');
const LichSuKhoHang = require('../models/LichSuKhoHang');

class AdminKhoController {
    // API để lấy dữ liệu tồn kho với phân trang và lọc
    async getInventoryData(req, res) {
        try {
            const { search, filter, page = 1, limit = 25 } = req.query;
            
            // Lấy danh sách tồn kho từ database
            const inventory = await KhoHang.getAll();
            
            // Áp dụng bộ lọc
            let filteredInventory = inventory;
            
            // Lọc theo từ khóa tìm kiếm
            if (search && search.trim()) {
                const searchTerm = search.toLowerCase().trim();
                filteredInventory = filteredInventory.filter(item => 
                    (item.ten_san_pham && item.ten_san_pham.toLowerCase().includes(searchTerm)) ||
                    (item.ma_sku && item.ma_sku.toLowerCase().includes(searchTerm)) ||
                    (item.ten_vat_lieu && item.ten_vat_lieu.toLowerCase().includes(searchTerm)) ||
                    (item.ten_don_vi && item.ten_don_vi.toLowerCase().includes(searchTerm)) ||
                    (item.kich_thuoc && item.kich_thuoc.toLowerCase().includes(searchTerm)) ||
                    (item.danh_muc && item.danh_muc.toLowerCase().includes(searchTerm))
                );
            }
            
            // Lọc theo trạng thái tồn kho
            if (filter && filter !== 'all') {
                filteredInventory = filteredInventory.filter(item => {
                    const currentStock = item.so_luong_ton_kho;
                    const minStock = item.so_luong_toi_thieu || 0;
                    
                    switch (filter) {
                        case 'in-stock':
                            return currentStock > minStock;
                        case 'low-stock':
                            return currentStock > 0 && currentStock <= minStock;
                        case 'out-of-stock':
                            return currentStock <= 0;
                        default:
                            return true;
                    }
                });
            }
            
            // Phân trang
            const startIndex = (parseInt(page) - 1) * parseInt(limit);
            const endIndex = startIndex + parseInt(limit);
            const paginatedData = filteredInventory.slice(startIndex, endIndex);
            
            // Thống kê
            const totalItems = filteredInventory.length;
            const totalPages = Math.ceil(totalItems / parseInt(limit));
            
            res.json({
                success: true,
                data: paginatedData,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages,
                    totalItems,
                    hasNext: parseInt(page) < totalPages,
                    hasPrev: parseInt(page) > 1
                },
                filters: {
                    search: search || '',
                    filter: filter || 'all'
                }
            });
        } catch (error) {
            console.error('Get inventory data error:', error);
            res.status(500).json({
                success: false,
                message: 'Có lỗi xảy ra khi lấy dữ liệu tồn kho'
            });
        }
    }

    // API để lấy thống kê tồn kho theo bộ lọc
    async getInventoryStats(req, res) {
        try {
            const { search, filter } = req.query;
            
            // Lấy danh sách tồn kho từ database
            const inventory = await KhoHang.getAll();
            
            // Áp dụng bộ lọc tương tự như getInventoryData
            let filteredInventory = inventory;
            
            if (search && search.trim()) {
                const searchTerm = search.toLowerCase().trim();
                filteredInventory = filteredInventory.filter(item => 
                    (item.ten_san_pham && item.ten_san_pham.toLowerCase().includes(searchTerm)) ||
                    (item.ma_sku && item.ma_sku.toLowerCase().includes(searchTerm)) ||
                    (item.ten_vat_lieu && item.ten_vat_lieu.toLowerCase().includes(searchTerm)) ||
                    (item.ten_don_vi && item.ten_don_vi.toLowerCase().includes(searchTerm)) ||
                    (item.kich_thuoc && item.kich_thuoc.toLowerCase().includes(searchTerm)) ||
                    (item.danh_muc && item.danh_muc.toLowerCase().includes(searchTerm))
                );
            }
            
            // Tính toán thống kê
            const totalItems = filteredInventory.length;
            const inStockItems = filteredInventory.filter(item => item.so_luong_ton_kho > (item.so_luong_toi_thieu || 0)).length;
            const lowStockItems = filteredInventory.filter(item => item.so_luong_ton_kho > 0 && item.so_luong_ton_kho <= (item.so_luong_toi_thieu || 0)).length;
            const outOfStockItems = filteredInventory.filter(item => item.so_luong_ton_kho <= 0).length;
            
            // Tổng giá trị tồn kho
            const totalValue = filteredInventory.reduce((sum, item) => {
                return sum + (item.so_luong_ton_kho * item.gia_ban);
            }, 0);
            
            res.json({
                success: true,
                stats: {
                    totalItems,
                    inStockItems,
                    lowStockItems,
                    outOfStockItems,
                    totalValue
                }
            });
        } catch (error) {
            console.error('Get inventory stats error:', error);
            res.status(500).json({
                success: false,
                message: 'Có lỗi xảy ra khi lấy thống kê tồn kho'
            });
        }
    }

    // Hiển thị trang quản lý tồn kho
    async tonKho(req, res) {
        try {
            // Lấy danh sách tồn kho từ database
            const inventory = await KhoHang.getAll();
            
            // Thống kê cơ bản
            const totalItems = inventory.length;
            const lowStockItems = inventory.filter(item => item.so_luong_ton_kho <= item.so_luong_toi_thieu).length;
            const outOfStockItems = inventory.filter(item => item.so_luong_ton_kho === 0).length;
            
            // Tổng giá trị tồn kho (số lượng * giá bán)
            const totalValue = inventory.reduce((sum, item) => {
                return sum + (item.so_luong_ton_kho * item.gia_ban);
            }, 0);
            
            const stats = {
                tongSanPham: totalItems,
                sanPhamSapHet: lowStockItems,
                sanPhamHetHang: outOfStockItems,
                tongGiaTriTonKho: totalValue
            };

            // Tạo hàm định dạng ngày tháng
            const formatDate = (dateString) => {
                if (!dateString) return '';
                const date = new Date(dateString);
                return date.toLocaleDateString('vi-VN') + ' ' + date.toLocaleTimeString('vi-VN');
            };

            res.render('admin/kho/ton_kho', {
                title: 'Quản lý tồn kho',
                layout: 'layouts/admin',
                inventory,
                stats,
                formatDate // Truyền hàm formatDate vào view
            });
        } catch (error) {
            console.error('Inventory error:', error);
            res.render('admin/kho/ton_kho', {
                title: 'Quản lý tồn kho',
                layout: 'layouts/admin',
                inventory: [],
                stats: {
                    tongSanPham: 0,
                    sanPhamSapHet: 0,
                    sanPhamHetHang: 0,
                    tongGiaTriTonKho: 0
                },
                formatDate: (d) => '', // Truyền hàm rỗng để tránh lỗi
                error: 'Đã xảy ra lỗi khi tải dữ liệu tồn kho'
            });
        }
    }

    // Cập nhật số lượng tồn kho
    async capNhatTonKho(req, res) {
        try {
            const { bien_the_san_pham_id, so_luong_ton_kho, so_luong_toi_thieu } = req.body;

            // Lấy thông tin kho hiện tại
            const currentStock = await KhoHang.getByVariantId(bien_the_san_pham_id);

            if (!currentStock) {
                return res.json({ success: false, message: 'Không tìm thấy thông tin tồn kho' });
            }

            // Cập nhật số lượng tồn kho
            await KhoHang.updateStock(bien_the_san_pham_id, so_luong_ton_kho, currentStock.so_luong_da_ban);

            // Nếu có cập nhật ngưỡng tối thiểu
            if (typeof so_luong_toi_thieu !== 'undefined') {
                await KhoHang.updateMinimumStock(bien_the_san_pham_id, so_luong_toi_thieu);
            }

            // Ghi lịch sử thay đổi
            // ... (giữ nguyên hoặc bổ sung nếu muốn)

            res.json({ success: true, message: 'Cập nhật thành công' });
        } catch (error) {
            res.json({ success: false, message: 'Đã xảy ra lỗi khi cập nhật' });
        }
    }

    // Cập nhật số lượng tối thiểu
    async capNhatSoLuongToiThieu(req, res) {
        try {
            const { bien_the_san_pham_id, so_luong_toi_thieu } = req.body;

            if (!bien_the_san_pham_id || so_luong_toi_thieu === undefined) {
                return res.json({ success: false, message: 'Dữ liệu không hợp lệ' });
            }

            const currentStock = await KhoHang.getByVariantId(bien_the_san_pham_id);

            if (!currentStock) {
                await KhoHang.create({
                    bien_the_san_pham_id,
                    so_luong_ton_kho: 0,
                    so_luong_da_ban: 0,
                    so_luong_toi_thieu
                });
            } else {
                await KhoHang.updateMinimumStock(bien_the_san_pham_id, so_luong_toi_thieu);
            }

            res.json({ success: true, message: 'Cập nhật số lượng tối thiểu thành công' });
        } catch (error) {
            res.json({ success: false, message: 'Đã xảy ra lỗi khi cập nhật số lượng tối thiểu' });
        }
    }
    
    // Xuất báo cáo tồn kho
    async xuatBaoCao(req, res) {
        try {
            // Logic xuất báo cáo (có thể là JSON/CSV/Excel)
            const inventory = await KhoHang.getAll();
            
            // Đơn giản trả về JSON, trong thực tế có thể tạo file Excel
            res.json({
                success: true,
                data: inventory,
                generated: new Date()
            });
        } catch (error) {
            console.error('Export report error:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi xuất báo cáo tồn kho' });
        }
    }

    // NHẬP KHO - Hiển thị form nhập kho
    async showNhapKho(req, res) {
        try {
            // Lấy danh sách sản phẩm và biến thể bao gồm cả những bị ngừng bán
            const variants = await KhoHang.getAllVariantsIncludingDeactivated();
            
            // Lấy lịch sử nhập kho gần đây
            const recentHistory = await LichSuKhoHang.getNhapKhoHistory();
            
            // Lấy tham số bien_the_san_pham_id từ URL để pre-select
            const preSelectedProductId = req.query.bien_the_san_pham_id || null;
            
            res.render('admin/kho/nhap_kho', {
                title: 'Nhập kho',
                layout: 'layouts/admin',
                variants,
                recentHistory,
                preSelectedProductId, // Truyền ID sản phẩm được chọn trước
                success: req.query.success,
                error: req.query.error
            });
        } catch (error) {
            console.error('Show nhap kho error:', error);
            res.render('admin/kho/nhap_kho', {
                title: 'Nhập kho',
                layout: 'layouts/admin',
                variants: [],
                recentHistory: [],
                preSelectedProductId: null,
                error: 'Đã xảy ra lỗi khi tải trang nhập kho'
            });
        }
    }
    
    // Xử lý nhập kho
    async nhapKho(req, res) {
        try {
            const { bien_the_san_pham_id, so_luong, ghi_chu } = req.body;
            
            // Validate
            if (!bien_the_san_pham_id || !so_luong || parseInt(so_luong) <= 0) {
                return res.redirect('/admin/kho/nhap_kho?error=' + encodeURIComponent('Thông tin nhập kho không hợp lệ'));
            }
            
            // Lấy thông tin tồn kho trước khi nhập
            const stockBefore = await KhoHang.getByVariantId(bien_the_san_pham_id);
            const wasOutOfStock = stockBefore && parseInt(stockBefore.so_luong_ton_kho) <= 0;
            
            // Thực hiện nhập kho (tự động kích hoạt lại nếu từ hết hàng)
            await KhoHang.nhapKho(bien_the_san_pham_id, so_luong);
            
            // Ghi lịch sử nhập kho
            await LichSuKhoHang.create({
                bien_the_san_pham_id,
                loai: 'nhap',
                so_luong,
                ghi_chu,
                nguoi_thuc_hien: req.session.userId || null
            });
            
            // Thông báo đặc biệt nếu sản phẩm vừa được kích hoạt lại
            let successMessage = 'Nhập kho thành công';
            if (wasOutOfStock) {
                successMessage += '. 🔄 Sản phẩm đã được tự động kích hoạt lại do có hàng!';
            }
            
            res.redirect('/admin/kho/nhap_kho?success=' + encodeURIComponent(successMessage));
        } catch (error) {
            console.error('Nhap kho error:', error);
            res.redirect('/admin/kho/nhap_kho?error=' + encodeURIComponent('Đã xảy ra lỗi khi nhập kho: ' + error.message));
        }
    }
    
    // XUẤT KHO - Hiển thị form xuất kho
    async showXuatKho(req, res) {
        try {
            // Lấy danh sách sản phẩm và biến thể
            const variants = await KhoHang.getAllVariantsWithStock();
            
            // Chỉ hiển thị các sản phẩm có tồn kho > 0
            const availableVariants = variants.filter(item => parseInt(item.so_luong_ton_kho) > 0);
            
            // Lấy lịch sử xuất kho gần đây
            const recentHistory = await LichSuKhoHang.getXuatKhoHistory();
            
            // Lấy tham số bien_the_san_pham_id từ URL để pre-select
            const preSelectedProductId = req.query.bien_the_san_pham_id || null;
            
            res.render('admin/kho/xuat_kho', {
                title: 'Xuất kho',
                layout: 'layouts/admin',
                variants: availableVariants,
                recentHistory,
                preSelectedProductId, // Truyền ID sản phẩm được chọn trước
                success: req.query.success,
                error: req.query.error
            });
        } catch (error) {
            console.error('Show xuat kho error:', error);
            res.render('admin/kho/xuat_kho', {
                title: 'Xuất kho',
                layout: 'layouts/admin',
                variants: [],
                recentHistory: [],
                preSelectedProductId: null,
                error: 'Đã xảy ra lỗi khi tải trang xuất kho'
            });
        }
    }
    
    // Xử lý xuất kho
    async xuatKho(req, res) {
        try {
            const { bien_the_san_pham_id, so_luong, ghi_chu, is_sale } = req.body;
            
            // Validate
            if (!bien_the_san_pham_id || !so_luong || parseInt(so_luong) <= 0) {
                return res.redirect('/admin/kho/xuat_kho?error=' + encodeURIComponent('Thông tin xuất kho không hợp lệ'));
            }
            
            // Lấy thông tin tồn kho trước khi xuất
            const stockBefore = await KhoHang.getByVariantId(bien_the_san_pham_id);
            const stockAfterExport = parseInt(stockBefore.so_luong_ton_kho) - parseInt(so_luong);
            
            // Thực hiện xuất kho (tự động ngừng bán nếu hết hàng)
            await KhoHang.xuatKho(bien_the_san_pham_id, so_luong, is_sale === 'true');
            
            // Ghi lịch sử xuất kho
            await LichSuKhoHang.create({
                bien_the_san_pham_id,
                loai: 'xuat',
                so_luong,
                ghi_chu,
                nguoi_thuc_hien: req.session.userId || null
            });
            
            // Thông báo đặc biệt nếu sản phẩm vừa hết hàng
            let successMessage = 'Xuất kho thành công';
            if (stockAfterExport <= 0) {
                successMessage += '. ⚠️ Sản phẩm đã hết hàng và được tự động ngừng bán!';
            }
            
            res.redirect('/admin/kho/xuat_kho?success=' + encodeURIComponent(successMessage));
        } catch (error) {
            console.error('Xuat kho error:', error);
            res.redirect('/admin/kho/xuat_kho?error=' + encodeURIComponent('Đã xảy ra lỗi khi xuất kho: ' + error.message));
        }
    }

    // Hiển thị lịch sử kho hàng
    async lichSuKho(req, res) {
        try {
            const filter = req.query.filter || 'all'; // all, nhap, xuat, khac
            const fromDate = req.query.from_date || '';
            const toDate = req.query.to_date || '';
            const productId = req.query.product_id || '';
            const limit = parseInt(req.query.limit) || 100;
            
            // Lấy danh sách biến thể sản phẩm để làm filter
            const variants = await BienTheSanPham.getAllWithProductInfo();
            
            // Lấy lịch sử kho hàng
            const history = await LichSuKhoHang.getHistory({filter, fromDate, toDate, productId, limit});
            
            // Thống kê nhanh
            const totalNhap = history.filter(item => item.loai === 'nhap').length;
            const totalXuat = history.filter(item => item.loai === 'xuat').length;
            const totalKhac = history.filter(item => item.loai === 'khac').length;
            
            const stats = {
                totalNhap,
                totalXuat,
                totalKhac,
                total: history.length
            };
            
            // Hàm định dạng ngày tháng
            const formatDate = (dateString) => {
                if (!dateString) return '';
                const date = new Date(dateString);
                return date.toLocaleDateString('vi-VN') + ' ' + date.toLocaleTimeString('vi-VN');
            };
            
            res.render('admin/kho/lich_su', {
                title: 'Lịch sử kho hàng',
                layout: 'layouts/admin',
                history,
                variants,
                filter,
                fromDate,
                toDate,
                productId,
                limit,
                stats,
                formatDate // Truyền hàm formatDate thay vì moment
            });
        } catch (error) {
            console.error('History error:', error);
            res.render('admin/kho/lich_su', {
                title: 'Lịch sử kho hàng',
                layout: 'layouts/admin',
                history: [],
                variants: [],
                stats: {
                    totalNhap: 0,
                    totalXuat: 0,
                    totalKhac: 0,
                    total: 0
                },
                formatDate: (d) => '', // Truyền hàm rỗng để tránh lỗi
                error: 'Đã xảy ra lỗi khi tải lịch sử kho hàng'
            });
        }
    }

    // Hiển thị lịch sử của một sản phẩm cụ thể
    async lichSuSanPham(req, res) {
        try {
            const variantId = req.params.id;
            
            // Lấy thông tin sản phẩm
            const variant = await BienTheSanPham.getById(variantId);
            if (!variant) {
                return res.redirect('/admin/kho/ton_kho?error=' + encodeURIComponent('Không tìm thấy thông tin sản phẩm'));
            }
            
            // Lấy thông tin chi tiết sản phẩm
            const productInfo = await BienTheSanPham.getDetailById(variantId);
            
            // Lấy lịch sử kho của sản phẩm
            const history = await LichSuKhoHang.getHistoryByVariantId(variantId);
            
            // Tìm thông tin tồn kho
            const stockInfo = await KhoHang.getByVariantId(variantId);
            
            // Hàm định dạng ngày tháng
            const formatDate = (dateString) => {
                const date = new Date(dateString);
                return date.toLocaleDateString('vi-VN') + ' ' + date.toLocaleTimeString('vi-VN');
            };
            
            res.render('admin/kho/lich_su_san_pham', {
                title: `Lịch sử kho - ${productInfo.ten_san_pham}`,
                layout: 'layouts/admin',
                history,
                variant: productInfo,
                stockInfo: stockInfo || { so_luong_ton_kho: 0, so_luong_da_ban: 0, so_luong_toi_thieu: 0 },
                formatDate // Truyền hàm định dạng ngày tháng thay vì moment
            });
        } catch (error) {
            console.error('Product history error:', error);
            res.redirect('/admin/kho/ton_kho?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải lịch sử sản phẩm'));
        }
    }

    // Hiển thị danh sách sản phẩm bị ngừng bán tự động
    async sanPhamNgungBan(req, res) {
        try {
            // Lấy danh sách sản phẩm bị ngừng bán do hết hàng
            const deactivatedProducts = await new Promise((resolve, reject) => {
                const db = require('../config/database');
                const query = `
                    SELECT 
                        btsp.id,
                        btsp.ma_sku,
                        btsp.gia_ban,
                        btsp.deactivation_reason,
                        btsp.updated_at,
                        sp.ten_san_pham,
                        sp.thuong_hieu,
                        dvb.ten_don_vi,
                        vl.ten_vat_lieu,
                        kh.so_luong_ton_kho,
                        kh.so_luong_toi_thieu
                    FROM bien_the_san_pham btsp
                    JOIN san_pham sp ON btsp.san_pham_id = sp.id
                    JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                    LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                    LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                    WHERE btsp.trang_thai = 0 
                      AND btsp.deactivation_reason = 'Tự động ngừng bán do hết hàng'
                    ORDER BY btsp.updated_at DESC
                `;
                db.query(query, (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });

            // Tạo hàm định dạng ngày tháng
            const formatDate = (dateString) => {
                if (!dateString) return 'N/A';
                return new Date(dateString).toLocaleDateString('vi-VN', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            };

            res.render('admin/kho/san_pham_ngung_ban', {
                title: 'Sản phẩm ngừng bán tự động',
                layout: 'layouts/admin',
                deactivatedProducts,
                formatDate,
                success: req.query.success,
                error: req.query.error
            });
        } catch (error) {
            console.error('Deactivated products error:', error);
            res.render('admin/kho/san_pham_ngung_ban', {
                title: 'Sản phẩm ngừng bán tự động',
                layout: 'layouts/admin',
                deactivatedProducts: [],
                formatDate: (d) => '',
                error: 'Đã xảy ra lỗi khi tải danh sách sản phẩm ngừng bán'
            });
        }
    }

    // Kích hoạt lại sản phẩm thủ công
    async kichHoatLaiSanPham(req, res) {
        try {
            const variantId = req.params.id;
            
            // Kiểm tra sản phẩm có tồn tại và đang bị ngừng bán do hết hàng không
            const variant = await BienTheSanPham.getById(variantId);
            if (!variant || variant.trang_thai !== 0 || variant.deactivation_reason !== 'Tự động ngừng bán do hết hàng') {
                return res.redirect('/admin/kho/san_pham_ngung_ban?error=' + encodeURIComponent('Không tìm thấy sản phẩm hoặc sản phẩm không ở trạng thái có thể kích hoạt lại'));
            }
            
            // Kích hoạt lại sản phẩm
            await new Promise((resolve, reject) => {
                const db = require('../config/database');
                const query = `
                    UPDATE bien_the_san_pham 
                    SET trang_thai = 1, 
                        updated_at = NOW(),
                        deactivation_reason = NULL
                    WHERE id = ?
                `;
                db.query(query, [variantId], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });
            
            res.redirect('/admin/kho/san_pham_ngung_ban?success=' + encodeURIComponent('Đã kích hoạt lại sản phẩm thành công'));
        } catch (error) {
            console.error('Reactivate product error:', error);
            res.redirect('/admin/kho/san_pham_ngung_ban?error=' + encodeURIComponent('Đã xảy ra lỗi khi kích hoạt lại sản phẩm'));
        }
    }
}

module.exports = new AdminKhoController();