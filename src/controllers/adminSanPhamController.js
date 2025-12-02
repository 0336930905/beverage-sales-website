const SanPham = require('../models/SanPham');
const DanhMuc = require('../models/DanhMuc');
const BienTheSanPham = require('../models/BienTheSanPham');
const DonViBan = require('../models/DonViBan');
const VatLieu = require('../models/VatLieu');
const KhoHang = require('../models/KhoHang');
const HinhSanPham = require('../models/HinhSanPham');
const multer = require('multer');
const path = require('path');

// Cấu hình storage cho multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../../public/uploads/products'));
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Helper function để kiểm tra SKU đã tồn tại
async function checkSkuExists(ma_sku) {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT 
                btsp.*,
                sp.ten_san_pham,
                dvb.ten_don_vi
            FROM bien_the_san_pham btsp
            JOIN san_pham sp ON btsp.san_pham_id = sp.id
            LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
            WHERE btsp.ma_sku = ? AND btsp.trang_thai = 1
            LIMIT 1
        `;
        require('../config/database').query(query, [ma_sku], (err, results) => {
            if (err) reject(err);
            else resolve(results[0] || null);
        });
    });
}

// Helper function để lấy chi tiết biến thể
async function getVariantDetail(variantId) {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT 
                btsp.*,
                sp.ten_san_pham,
                dvb.ten_don_vi,
                vl.ten_vat_lieu,
                kh.so_luong_ton_kho,
                kh.so_luong_da_ban,
                kh.so_luong_toi_thieu
            FROM bien_the_san_pham btsp
            JOIN san_pham sp ON btsp.san_pham_id = sp.id
            LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
            LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
            LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
            WHERE btsp.id = ?
        `;
        require('../config/database').query(query, [variantId], (err, results) => {
            if (err) reject(err);
            else resolve(results[0] || null);
        });
    });
}

// Helper function để lấy biến thể sản phẩm (bao gồm cả ngừng hoạt động)
async function getProductVariants(productId) {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT 
                btsp.*,
                dvb.ten_don_vi,
                vl.ten_vat_lieu,
                kh.so_luong_ton_kho,
                kh.so_luong_da_ban,
                kh.so_luong_toi_thieu
            FROM bien_the_san_pham btsp
            LEFT JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
            LEFT JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
            LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
            WHERE btsp.san_pham_id = ?
            ORDER BY btsp.id DESC
        `;
        require('../config/database').query(query, [productId], (err, results) => {
            if (err) reject(err);
            else resolve(results);
        });
    });
}

class AdminSanPhamController {
    // Hiển thị danh sách sản phẩm
    async danhSach(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = 10;
            const offset = (page - 1) * limit;
            const search = req.query.search || '';
            const category = req.query.category || '';

            let products = await SanPham.getAllWithVariants();
            let categories = await DanhMuc.getAll();

            // Lọc theo tìm kiếm
            if (search) {
                products = products.filter(product => 
                    product.ten_san_pham.toLowerCase().includes(search.toLowerCase()) ||
                    product.thuong_hieu.toLowerCase().includes(search.toLowerCase())
                );
            }

            // Lọc theo danh mục
            if (category) {
                products = products.filter(product => product.danh_muc_id == category);
            }

            // Nhóm sản phẩm theo ID để tránh trùng lặp
            const groupedProducts = {};
            products.forEach(product => {
                if (!groupedProducts[product.id]) {
                    // Xử lý trạng thái sản phẩm chính (có thể là Buffer)
                    let productStatus = product.trang_thai;
                    if (Buffer.isBuffer(productStatus)) {
                        productStatus = productStatus[0];
                    }
                    
                    groupedProducts[product.id] = {
                        ...product,
                        trang_thai: parseInt(productStatus), // Đảm bảo trạng thái là số
                        variants: []
                    };
                }
                // Chỉ thêm biến thể có trạng thái hoạt động
                if (product.variant_id && product.variant_trang_thai && Buffer.isBuffer(product.variant_trang_thai) ? product.variant_trang_thai[0] === 1 : product.variant_trang_thai === 1) {
                    groupedProducts[product.id].variants.push({
                        id: product.variant_id,
                        gia_ban: product.gia_ban,
                        ma_sku: product.ma_sku,
                        ten_don_vi: product.ten_don_vi,
                        ten_vat_lieu: product.ten_vat_lieu,
                        so_luong_ton_kho: product.so_luong_ton_kho
                    });
                }
            });

            const finalProducts = Object.values(groupedProducts);
            const totalProducts = finalProducts.length;
            const totalPages = Math.ceil(totalProducts / limit);
            const paginatedProducts = finalProducts.slice(offset, offset + limit);

            res.render('admin/san_pham/danh_sach', {
                title: 'Quản lý sản phẩm',
                layout: 'layouts/admin',
                products: paginatedProducts,
                categories,
                pagination: {
                    currentPage: page,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1,
                    nextPage: page + 1,
                    prevPage: page - 1
                },
                search,
                selectedCategory: category
            });
        } catch (error) {
            console.error('Product list error:', error);
            res.render('admin/san_pham/danh_sach', {
                title: 'Quản lý sản phẩm',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải danh sách sản phẩm',
                products: [],
                categories: []
            });
        }
    }

    // Hiển thị form thêm sản phẩm và biến thể
    async showThem(req, res) {
        try {
            const categories = await DanhMuc.getAll();
            const donViBans = await DonViBan.getAll();
            const vatLieus = await VatLieu.getAll();
            const allProducts = await SanPham.getAllActive(); // Lấy chỉ sản phẩm hoạt động cho dropdown

            res.render('admin/san_pham/them', {
                title: 'Thêm sản phẩm mới',
                layout: 'layouts/admin',
                categories,
                donViBans,
                vatLieus,
                allProducts
            });
        } catch (error) {
            console.error('Show add product error:', error);
            res.render('admin/san_pham/them', {
                title: 'Thêm sản phẩm mới',
                layout: 'layouts/admin',
                error: 'Đã xảy ra lỗi khi tải form',
                categories: [],
                donViBans: [],
                vatLieus: [],
                allProducts: []
            });
        }
    }

    // Xử lý thêm sản phẩm mới (chỉ thông tin cơ bản)
    async themSanPham(req, res) {
        try {
            console.log('🆕 Thêm sản phẩm mới:', req.body);
            
            // Lưu dữ liệu sản phẩm cơ bản (chỉ theo database schema)
            const sanPhamData = {
                ten_san_pham: req.body.ten_san_pham,
                mo_ta: req.body.mo_ta,
                danh_muc_id: req.body.danh_muc_id,
                thuong_hieu: req.body.thuong_hieu,
                dung_tich: req.body.dung_tich
            };
            
            // Kiểm tra dữ liệu hợp lệ
            if (!sanPhamData.ten_san_pham || !sanPhamData.danh_muc_id || !sanPhamData.thuong_hieu) {
                return res.json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ các trường bắt buộc (Tên sản phẩm, Danh mục, Thương hiệu)'
                });
            }

            // Tạo sản phẩm mới
            const sanPhamId = await SanPham.create(sanPhamData);
            
            console.log('✅ Đã tạo sản phẩm với ID:', sanPhamId);
            
            res.json({
                success: true,
                message: 'Thêm sản phẩm thành công! Bây giờ bạn có thể thêm biến thể cho sản phẩm này.',
                productId: sanPhamId,
                productName: sanPhamData.ten_san_pham
            });
        } catch (error) {
            console.error('❌ Add product error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi thêm sản phẩm: ' + error.message
            });
        }
    }

    // Xử lý thêm biến thể sản phẩm
    async themBienThe(req, res) {
        try {
            console.log('🔄 Thêm biến thể sản phẩm:', req.body);
            
            const {
                san_pham_id,
                don_vi_ban_id,
                vat_lieu_id,
                gia_ban,
                gia_nhap,
                ma_sku,
                trong_luong,
                kich_thuoc,
                so_luong_ton_kho,
                so_luong_toi_thieu
            } = req.body;
            
            // Kiểm tra dữ liệu hợp lệ
            if (!san_pham_id || !don_vi_ban_id || !vat_lieu_id || !gia_ban) {
                return res.json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ các trường bắt buộc (Sản phẩm, Đơn vị bán, Vật liệu, Giá bán)'
                });
            }

            // Kiểm tra sản phẩm có tồn tại không
            const product = await SanPham.getById(san_pham_id);
            if (!product) {
                return res.json({
                    success: false,
                    message: 'Sản phẩm không tồn tại'
                });
            }

            // Kiểm tra SKU đã tồn tại chưa (nếu có nhập)
            if (ma_sku) {
                const existingVariant = await checkSkuExists(ma_sku);
                if (existingVariant) {
                    return res.json({
                        success: false,
                        message: `Mã SKU "${ma_sku}" đã tồn tại. Vui lòng sử dụng mã khác.`
                    });
                }
            }
            
            // Tạo biến thể sản phẩm
            const bienTheData = {
                san_pham_id,
                don_vi_ban_id,
                vat_lieu_id: vat_lieu_id || null,
                gia_ban: parseFloat(gia_ban),
                gia_nhap: gia_nhap ? parseFloat(gia_nhap) : null,
                ma_sku: ma_sku || null,
                trong_luong: trong_luong || null,
                kich_thuoc: kich_thuoc || null
            };
            
            const bienTheId = await BienTheSanPham.create(bienTheData);
            
            // Tạo bản ghi kho hàng cho biến thể
            const khoHangData = {
                bien_the_san_pham_id: bienTheId,
                so_luong_ton_kho: parseInt(so_luong_ton_kho) || 0,
                so_luong_da_ban: 0,
                so_luong_toi_thieu: parseInt(so_luong_toi_thieu) || 10
            };
            
            await KhoHang.create(khoHangData);
            
            console.log('✅ Đã tạo biến thể với ID:', bienTheId);
            
            // Lấy thông tin chi tiết biến thể vừa tạo để trả về
            const variantDetail = await getVariantDetail(bienTheId);
            
            res.json({
                success: true,
                message: 'Thêm biến thể sản phẩm thành công!',
                variantId: bienTheId,
                variantDetail: variantDetail
            });
        } catch (error) {
            console.error('❌ Add variant error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi thêm biến thể: ' + error.message
            });
        }
    }

    // API lấy danh sách biến thể của một sản phẩm
    async getBienTheBySanPham(req, res) {
        try {
            const sanPhamId = req.params.id;
            const variants = await getProductVariants(sanPhamId);
            
            res.json({
                success: true,
                variants: variants
            });
        } catch (error) {
            console.error('Get variants error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi lấy danh sách biến thể',
                variants: []
            });
        }
    }

    // API kiểm tra mã SKU
    async kiemTraSku(req, res) {
        try {
            const { ma_sku } = req.query;
            if (!ma_sku) {
                return res.json({ exists: false });
            }

            const existingVariant = await checkSkuExists(ma_sku);
            res.json({ 
                exists: !!existingVariant,
                variant: existingVariant 
            });
        } catch (error) {
            console.error('Check SKU error:', error);
            res.json({ exists: false });
        }
    }

    // Hiển thị form sửa sản phẩm
    async showSua(req, res) {
        try {
            const productId = req.params.id;
            const product = await SanPham.getById(productId);
            
            if (!product) {
                return res.redirect('/admin/san_pham/danh_sach?error=' + encodeURIComponent('Không tìm thấy sản phẩm'));
            }

            const categories = await DanhMuc.getAll();
            const donViBans = await DonViBan.getAll();
            const vatLieus = await VatLieu.getAll();

            // Lấy biến thể của sản phẩm
            let variants = [];
            try {
                variants = await getProductVariants(productId);
            } catch (variantError) {
                console.error('Error loading variants:', variantError);
                variants = [];
            }

            res.render('admin/san_pham/sua', {
                title: 'Sửa sản phẩm',
                layout: 'layouts/admin',
                product,
                variants: variants || [],
                categories: categories || [],
                donViBans: donViBans || [],
                vatLieus: vatLieus || []
            });
        } catch (error) {
            console.error('Show edit product error:', error);
            res.redirect('/admin/san_pham/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải thông tin sản phẩm'));
        }
    }

    // Xử lý sửa sản phẩm
    async sua(req, res) {
        try {
            const productId = req.params.id;
            console.log('🔄 Raw request body:', req.body);
            console.log('🔄 Content-Type:', req.headers['content-type']);
            
            const {
                ten_san_pham,
                mo_ta,
                danh_muc_id,
                thuong_hieu,
                dung_tich,
                trang_thai
            } = req.body;

            console.log('🔍 Extracted data:');
            console.log('  - ten_san_pham:', ten_san_pham, typeof ten_san_pham);
            console.log('  - danh_muc_id:', danh_muc_id, typeof danh_muc_id);
            console.log('  - thuong_hieu:', thuong_hieu, typeof thuong_hieu);
            console.log('  - trang_thai:', trang_thai, typeof trang_thai);

            // Kiểm tra dữ liệu cơ bản với thông báo lỗi chi tiết
            const errors = [];
            if (!ten_san_pham || ten_san_pham.trim() === '') {
                errors.push('Tên sản phẩm không được để trống');
            }
            if (!danh_muc_id || danh_muc_id === '') {
                errors.push('Vui lòng chọn danh mục');
            }
            if (!thuong_hieu || thuong_hieu.trim() === '') {
                errors.push('Thương hiệu không được để trống');
            }

            if (errors.length > 0) {
                console.log('❌ Validation errors:', errors);
                return res.status(400).json({
                    success: false,
                    message: 'Dữ liệu không hợp lệ: ' + errors.join(', ')
                });
            }

            // Đảm bảo trạng thái đúng: 1 = hoạt động, 0 = ngừng hoạt động
            const trangThaiValue = trang_thai === '1' || trang_thai === 1 ? 1 : 0;

            const updateData = {
                ten_san_pham: ten_san_pham.trim(),
                mo_ta: mo_ta ? mo_ta.trim() : null,
                danh_muc_id: parseInt(danh_muc_id),
                thuong_hieu: thuong_hieu.trim(),
                dung_tich: dung_tich ? parseInt(dung_tich) : null,
                trang_thai: trangThaiValue
            };

            console.log('🔄 Updating product:', productId, updateData);
            await SanPham.update(productId, updateData);

            // Check if this is an AJAX request (from fetch/FormData)
            const isAjaxRequest = req.headers['x-requested-with'] === 'XMLHttpRequest' || 
                                req.headers['content-type']?.includes('multipart/form-data') ||
                                req.headers['accept']?.includes('application/json');

            if (isAjaxRequest) {
                return res.json({
                    success: true,
                    message: 'Cập nhật sản phẩm thành công'
                });
            } else {
                return res.redirect('/admin/san_pham/danh_sach?success=' + encodeURIComponent('Cập nhật sản phẩm thành công'));
            }
        } catch (error) {
            console.error('Update product error:', error);
            
            // Check if this is an AJAX request (from fetch/FormData)
            const isAjaxRequest = req.headers['x-requested-with'] === 'XMLHttpRequest' || 
                                req.headers['content-type']?.includes('multipart/form-data') ||
                                req.headers['accept']?.includes('application/json');
            
            if (isAjaxRequest) {
                return res.status(500).json({
                    success: false,
                    message: 'Đã xảy ra lỗi khi cập nhật sản phẩm: ' + error.message
                });
            } else {
                return res.redirect('/admin/san_pham/sua/' + req.params.id + '?error=' + encodeURIComponent('Đã xảy ra lỗi khi cập nhật sản phẩm'));
            }
        }
    }

    // Cập nhật biến thể sản phẩm
    async suaBienThe(req, res) {
        try {
            const variantId = req.params.id;
            const {
                don_vi_ban_id,
                vat_lieu_id,
                gia_ban,
                gia_nhap,
                ma_sku,
                trong_luong,
                kich_thuoc,
                trang_thai,
                so_luong_ton_kho,
                so_luong_toi_thieu
            } = req.body;

            console.log('🔄 Cập nhật biến thể:', variantId, req.body);

            // Kiểm tra biến thể có tồn tại không
            const existingVariant = await getVariantDetail(variantId);
            if (!existingVariant) {
                return res.json({
                    success: false,
                    message: 'Không tìm thấy biến thể sản phẩm'
                });
            }

            // Kiểm tra dữ liệu hợp lệ
            if (!gia_ban) {
                return res.json({
                    success: false,
                    message: 'Vui lòng điền đầy đủ thông tin bắt buộc (giá bán)'
                });
            }

            // Kiểm tra SKU đã tồn tại chưa (nếu có thay đổi)
            if (ma_sku && ma_sku !== existingVariant.ma_sku) {
                const skuExists = await checkSkuExists(ma_sku);
                if (skuExists) {
                    return res.json({
                        success: false,
                        message: `Mã SKU "${ma_sku}" đã tồn tại cho sản phẩm: ${skuExists.ten_san_pham}`
                    });
                }
            }

            // Cập nhật biến thể (không cho phép thay đổi don_vi_ban_id, vat_lieu_id, trang_thai)
            const updateQuery = `
                UPDATE bien_the_san_pham 
                SET gia_ban = ?, 
                    gia_nhap = ?, 
                    ma_sku = ?, 
                    trong_luong = ?, 
                    kich_thuoc = ?
                WHERE id = ?
            `;

            await new Promise((resolve, reject) => {
                require('../config/database').query(
                    updateQuery,
                    [
                        parseFloat(gia_ban),
                        gia_nhap ? parseFloat(gia_nhap) : null,
                        ma_sku || null,
                        trong_luong ? parseFloat(trong_luong) : null,
                        kich_thuoc || null,
                        variantId
                    ],
                    (err, result) => {
                        if (err) reject(err);
                        else resolve(result);
                    }
                );
            });

            // Cập nhật kho hàng nếu có thông tin
            if (so_luong_ton_kho !== undefined || so_luong_toi_thieu !== undefined) {
                const updateKhoQuery = `
                    UPDATE kho_hang 
                    SET so_luong_ton_kho = COALESCE(?, so_luong_ton_kho),
                        so_luong_toi_thieu = COALESCE(?, so_luong_toi_thieu)
                    WHERE bien_the_san_pham_id = ?
                `;

                await new Promise((resolve, reject) => {
                    require('../config/database').query(
                        updateKhoQuery,
                        [
                            so_luong_ton_kho ? parseInt(so_luong_ton_kho) : null,
                            so_luong_toi_thieu ? parseInt(so_luong_toi_thieu) : null,
                            variantId
                        ],
                        (err, result) => {
                            if (err) reject(err);
                            else resolve(result);
                        }
                    );
                });
            }

            console.log('✅ Đã cập nhật biến thể:', variantId);
            
            res.json({
                success: true,
                message: 'Cập nhật biến thể thành công!'
            });

        } catch (error) {
            console.error('❌ Update variant error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi cập nhật biến thể: ' + error.message
            });
        }
    }

    // Thay đổi trạng thái sản phẩm (thay vì xóa)
    async thayDoiTrangThaiSanPham(req, res) {
        try {
            const productId = req.params.id;
            const { trang_thai } = req.body;

            console.log('🔄 Thay đổi trạng thái sản phẩm:', productId, trang_thai);

            // Kiểm tra sản phẩm có tồn tại không
            const product = await SanPham.getById(productId);
            if (!product) {
                return res.json({
                    success: false,
                    message: 'Không tìm thấy sản phẩm'
                });
            }

            const trangThaiValue = trang_thai === '1' || trang_thai === 1 ? 1 : 0;
            const statusText = trangThaiValue === 1 ? 'kích hoạt' : 'ngừng hoạt động';

            await SanPham.updateStatus(productId, trangThaiValue);

            console.log('✅ Đã thay đổi trạng thái sản phẩm:', productId, 'thành', statusText);
            
            res.json({
                success: true,
                message: `Đã ${statusText} sản phẩm thành công!`,
                newStatus: trangThaiValue
            });

        } catch (error) {
            console.error('❌ Change product status error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi thay đổi trạng thái sản phẩm: ' + error.message
            });
        }
    }

    // Thay đổi trạng thái biến thể (thay vì xóa)
    async thayDoiTrangThaiBienThe(req, res) {
        try {
            const variantId = req.params.id;
            const { trang_thai } = req.body;

            console.log('🔄 Thay đổi trạng thái biến thể:', variantId, trang_thai);

            // Kiểm tra biến thể có tồn tại không
            const variant = await getVariantDetail(variantId);
            if (!variant) {
                return res.json({
                    success: false,
                    message: 'Không tìm thấy biến thể sản phẩm'
                });
            }

            const trangThaiValue = trang_thai === '1' || trang_thai === 1 ? 1 : 0;
            const statusText = trangThaiValue === 1 ? 'kích hoạt' : 'ngừng hoạt động';

            const updateQuery = `UPDATE bien_the_san_pham SET trang_thai = ? WHERE id = ?`;
            
            await new Promise((resolve, reject) => {
                require('../config/database').query(updateQuery, [trangThaiValue, variantId], (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });

            console.log('✅ Đã thay đổi trạng thái biến thể:', variantId, 'thành', statusText);
            
            res.json({
                success: true,
                message: `Đã ${statusText} biến thể thành công!`,
                newStatus: trangThaiValue
            });

        } catch (error) {
            console.error('❌ Change variant status error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi thay đổi trạng thái biến thể: ' + error.message
            });
        }
    }

    // API lấy chi tiết biến thể
    async getChiTietBienThe(req, res) {
        try {
            const variantId = req.params.id;
            const variant = await getVariantDetail(variantId);
            
            if (!variant) {
                return res.json({
                    success: false,
                    message: 'Không tìm thấy biến thể sản phẩm'
                });
            }

            res.json({
                success: true,
                data: variant
            });
        } catch (error) {
            console.error('Get variant detail error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi lấy thông tin biến thể: ' + error.message
            });
        }
    }

    // API lấy thông tin biến thể để sửa (kèm metadata)
    async getVariantEditInfo(req, res) {
        try {
            console.log('🔍 Getting variant edit info for ID:', req.params.id);
            console.log('🔍 User session:', req.session ? 'exists' : 'missing');
            console.log('🔍 User info:', req.session?.user ? 'logged in' : 'not logged in');
            
            const variantId = req.params.id;
            
            // Lấy thông tin biến thể hiện tại
            console.log('🔍 Fetching variant detail...');
            const variant = await getVariantDetail(variantId);
            if (!variant) {
                console.log('❌ Variant not found for ID:', variantId);
                return res.json({
                    success: false,
                    message: 'Không tìm thấy biến thể sản phẩm'
                });
            }
            console.log('✅ Variant found:', variant.id);

            console.log('✅ Variant found:', variant.id);

            // Lấy danh sách đơn vị bán và vật liệu
            console.log('🔍 Fetching donViBans...');
            const donViBans = await DonViBan.getAll();
            console.log('✅ DonViBans count:', donViBans?.length || 0);
            
            console.log('🔍 Fetching vatLieus...');
            const vatLieus = await VatLieu.getAll();
            console.log('✅ VatLieus count:', vatLieus?.length || 0);

            // Lấy danh sách biến thể hiện có của sản phẩm để check trùng lặp
            console.log('🔍 Fetching existing variants for product:', variant.san_pham_id);
            const existingVariants = await getProductVariants(variant.san_pham_id);
            console.log('✅ Existing variants count:', existingVariants?.length || 0);

            console.log('✅ Sending response data...');
            res.json({
                success: true,
                data: {
                    variant,
                    donViBans,
                    vatLieus,
                    existingVariants: existingVariants.filter(v => v.id !== parseInt(variantId))
                }
            });
        } catch (error) {
            console.error('❌ Get variant edit info error:', error);
            res.json({
                success: false,
                message: 'Đã xảy ra lỗi khi lấy thông tin biến thể: ' + error.message
            });
        }
    }

    // Xóa sản phẩm (giữ lại để tương thích, nhưng thực tế chỉ thay đổi trạng thái)
    async xoa(req, res) {
        try {
            const productId = req.params.id;
            await SanPham.delete(productId);
            
            res.json({ 
                success: true, 
                message: 'Xóa sản phẩm thành công' 
            });
        } catch (error) {
            console.error('Delete product error:', error);
            res.json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi xóa sản phẩm' 
            });
        }
    }

    // Hiển thị chi tiết sản phẩm
    async chiTiet(req, res) {
        try {
            const productId = req.params.id;
            const product = await SanPham.getById(productId);
            
            if (!product) {
                return res.redirect('/admin/san_pham/danh_sach?error=' + encodeURIComponent('Không tìm thấy sản phẩm'));
            }

            const variants = await getProductVariants(productId);
            const images = await HinhSanPham.getByProductId(productId);

            res.render('admin/san_pham/chi_tiet', {
                title: 'Chi tiết sản phẩm',
                layout: 'layouts/admin',
                product,
                variants,
                images
            });
        } catch (error) {
            console.error('Product detail error:', error);
            res.redirect('/admin/san_pham/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải chi tiết sản phẩm'));
        }
    }

}

module.exports = new AdminSanPhamController();