const SanPham = require('../models/SanPham');
const BienTheSanPham = require('../models/BienTheSanPham');
const HinhSanPham = require('../models/HinhSanPham');
const DanhGia = require('../models/DanhGia');
const DonViBan = require('../models/DonViBan');
const VatLieu = require('../models/VatLieu');
const DanhMuc = require('../models/DanhMuc');
const KhuyenMai = require('../models/KhuyenMai');
const DanhSachUaThich = require('../models/DanhSachUaThich');
const GioHang = require('../models/GioHang');

// Helper function to check if product/variant is active (handles BIT field)
function isActive(trang_thai) {
    // Handle BIT field from MySQL
    if (trang_thai === 1 || trang_thai === true) return true;
    if (trang_thai && typeof trang_thai === 'object' && trang_thai.length > 0) {
        return trang_thai[0] === 1;
    }
    if (Buffer.isBuffer(trang_thai)) {
        return trang_thai[0] === 1;
    }
    return false;
}

// Helper function to check if product is new (move outside of class)
function isNewProduct(ngayTao) {
    const now = new Date();
    const created = new Date(ngayTao);
    const diffTime = Math.abs(now - created);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30; // Product is new within 30 days
}

class KhachHangSanPhamController {
    // Hiển thị danh sách sản phẩm với tìm kiếm và lọc
    async danhSach(req, res) {
        try {
            // Lấy parameters từ query string
            const searchQuery = req.query.search || '';
            const categoryFilter = req.query.category || 'all';
            const sortBy = req.query.sort || 'newest';
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const offset = (page - 1) * limit;

            // Xây dựng điều kiện WHERE cho tìm kiếm
            let searchCondition = '';
            let searchParams = [];
            
            if (searchQuery.trim()) {
                searchCondition = ` AND (sp.ten_san_pham LIKE ? OR sp.mo_ta LIKE ? OR dm.ten_danh_muc LIKE ?)`;
                const searchPattern = `%${searchQuery.trim()}%`;
                searchParams = [searchPattern, searchPattern, searchPattern];
            }

            // Xây dựng điều kiện WHERE cho category
            let categoryCondition = '';
            let categoryParams = [];
            
            if (categoryFilter !== 'all') {
                categoryCondition = ` AND dm.ten_danh_muc = ?`;
                categoryParams = [categoryFilter];
            }

            // Xây dựng ORDER BY clause
            let orderBy = '';
            switch (sortBy) {
                case 'price_asc':
                    orderBy = 'ORDER BY sp.id ASC'; // Will be handled after price calculation
                    break;
                case 'price_desc':
                    orderBy = 'ORDER BY sp.id DESC'; // Will be handled after price calculation
                    break;
                case 'popular':
                    orderBy = 'ORDER BY sp.id DESC'; // Will be sorted by rating later
                    break;
                case 'newest':
                default:
                    orderBy = 'ORDER BY sp.ngay_tao DESC';
                    break;
            }

            // Query để lấy tổng số sản phẩm (để tính pagination)
            const countQuery = `
                SELECT COUNT(DISTINCT sp.id) as total
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE sp.trang_thai = 1 ${searchCondition} ${categoryCondition}
            `;
            
            const totalResult = await new Promise((resolve, reject) => {
                require('../config/database').query(countQuery, [...searchParams, ...categoryParams], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
            
            const totalProducts = totalResult[0].total;
            const totalPages = Math.ceil(totalProducts / limit);

            // Query chính để lấy sản phẩm
            const productsQuery = `
                SELECT DISTINCT sp.*, dm.ten_danh_muc as category_name
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE sp.trang_thai = 1 ${searchCondition} ${categoryCondition}
                ${orderBy}
                LIMIT ? OFFSET ?
            `;

            const rawProducts = await new Promise((resolve, reject) => {
                require('../config/database').query(productsQuery, [...searchParams, ...categoryParams, limit, offset], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });

            const productMap = new Map();
            
            for (const item of rawProducts) {
                // Skip inactive products
                if (!isActive(item.trang_thai)) {
                    continue;
                }
                
                if (!productMap.has(item.id)) {
                    // Lấy hình ảnh
                    const mainImage = await HinhSanPham.getMainImageByProductId(item.id);
                    const allImages = await HinhSanPham.getByProductId(item.id);
                    
                    // Lấy biến thể với khuyến mãi
                    const variants = await BienTheSanPham.getByProductId(item.id);
                    
                    // Lọc chỉ các biến thể hoạt động
                    const activeVariants = variants.filter(v => isActive(v.trang_thai));
                    
                    // Chỉ xử lý nếu sản phẩm có ít nhất một biến thể hoạt động
                    if (activeVariants.length === 0) {
                        continue; // Skip products without active variants
                    }
                    
                    const variantsWithPromotions = [];
                    let hasAnyPromotion = false;
                    let maxDiscountPercent = 0;
                    let minPromotionalPrice = null;
                    let minOriginalPrice = null;
                    
                    for (const variant of activeVariants) {
                        // Chỉ xử lý biến thể đang hoạt động
                        if (!isActive(variant.trang_thai)) {
                            continue;
                        }
                        
                        const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                        
                        let giaAfterDiscount = variant.gia_ban;
                        let hasPromotion = false;
                        
                        if (promotion) {
                            giaAfterDiscount = Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100));
                            hasPromotion = true;
                            hasAnyPromotion = true;
                            
                            if (promotion.gia_tri_giam > maxDiscountPercent) {
                                maxDiscountPercent = promotion.gia_tri_giam;
                            }
                        }
                        
                        variantsWithPromotions.push({
                            ...variant,
                            promotion,
                            gia_sau_giam: giaAfterDiscount,
                            has_promotion: hasPromotion
                        });
                        
                        // Tính giá min
                        if (minPromotionalPrice === null || giaAfterDiscount < minPromotionalPrice) {
                            minPromotionalPrice = giaAfterDiscount;
                        }
                        
                        if (minOriginalPrice === null || variant.gia_ban < minOriginalPrice) {
                            minOriginalPrice = variant.gia_ban;
                        }
                    }
                    
                    // Lấy đánh giá
                    const reviews = await DanhGia.getByProductId(item.id);
                    const avgRating = reviews.length > 0 
                        ? reviews.reduce((sum, review) => sum + review.diem_danh_gia, 0) / reviews.length 
                        : 0;
                    
                    // Tính các giá trị cho hiển thị
                    const allPrices = variantsWithPromotions.length > 0 ? variantsWithPromotions.map(v => v.gia_sau_giam) : [0];
                    const allOriginalPrices = variantsWithPromotions.length > 0 ? variantsWithPromotions.map(v => v.gia_ban) : [0];
                    
                    // Tìm variant có giá sau giảm thấp nhất và lấy giá gốc tương ứng
                    let correspondingOriginalPrice = minOriginalPrice;
                    let actualDiscountPercent = 0;
                    if (variantsWithPromotions.length > 0) {
                        const cheapestVariant = variantsWithPromotions.find(v => v.gia_sau_giam === minPromotionalPrice);
                        if (cheapestVariant) {
                            correspondingOriginalPrice = cheapestVariant.gia_ban;
                            // Tính phần trăm giảm giá thực tế cho variant này
                            if (cheapestVariant.promotion) {
                                actualDiscountPercent = cheapestVariant.promotion.gia_tri_giam;
                            }
                        }
                    }
                    
                    productMap.set(item.id, {
                        ...item,
                        hinh_anh_chinh: mainImage ? mainImage.duong_dan_hinh : '/img/no-image.png',
                        all_images: allImages,
                        images: allImages.map(img => img.duong_dan_hinh),
                        variants: variantsWithPromotions,
                        reviews,
                        avg_rating: avgRating,
                        review_count: reviews.length,
                        current_price: minPromotionalPrice || 0,
                        original_price: correspondingOriginalPrice || 0,
                        min_price: allPrices.length > 0 ? Math.min(...allPrices) : 0,
                        max_price: allPrices.length > 0 ? Math.max(...allPrices) : 0,
                        min_original_price: allOriginalPrices.length > 0 ? Math.min(...allOriginalPrices) : 0,
                        max_original_price: allOriginalPrices.length > 0 ? Math.max(...allOriginalPrices) : 0,
                        has_promotion: hasAnyPromotion,
                        has_discount: hasAnyPromotion,
                        discount_percent: actualDiscountPercent,
                        max_discount_percent: maxDiscountPercent,
                        total_stock: variantsWithPromotions.length > 0 ? Math.max(...variantsWithPromotions.map(v => v.so_luong_ton_kho || 0)) : 0,
                        so_luong_ton: variantsWithPromotions.length > 0 ? Math.max(...variantsWithPromotions.map(v => v.so_luong_ton_kho || 0)) : 0,
                        is_new: isNewProduct(item.ngay_tao),
                        is_hot: avgRating >= 4.0 && reviews.length >= 5, // Hot if rating >= 4 and has reviews
                        category_name: item.category_name || 'Chưa phân loại'
                    });
                }
            }
            
            const products = Array.from(productMap.values());
            
            // Apply sorting based on sortBy parameter
            let sortedProducts = [...products];
            switch (sortBy) {
                case 'price_asc':
                    sortedProducts.sort((a, b) => a.current_price - b.current_price);
                    break;
                case 'price_desc':
                    sortedProducts.sort((a, b) => b.current_price - a.current_price);
                    break;
                case 'popular':
                    sortedProducts.sort((a, b) => {
                        // Sort by rating first, then by review count
                        if (b.avg_rating !== a.avg_rating) {
                            return b.avg_rating - a.avg_rating;
                        }
                        return b.review_count - a.review_count;
                    });
                    break;
                case 'newest':
                default:
                    sortedProducts.sort((a, b) => new Date(b.ngay_tao) - new Date(a.ngay_tao));
                    break;
            }
            
            // Debug information
            console.log('📊 Product search & filter results:');
            console.log('- Search query:', searchQuery || 'None');
            console.log('- Category filter:', categoryFilter);
            console.log('- Sort by:', sortBy);
            console.log('- Total products found:', sortedProducts.length);
            console.log('- Total pages:', totalPages);
            console.log('- Current page:', page);
            
            // Get categories for filter dropdown
            const categories = await DanhMuc.getAll();
            
            // Lấy số lượng sản phẩm trong giỏ hàng
            let cartCount = 0;
            if (req.user) {
                cartCount = await GioHang.getCartCount(req.user.id);
            }
            
            res.render('khach_hang/san_pham/danh_sach', {
                title: searchQuery ? `Tìm kiếm: ${searchQuery}` : 'Danh sách sản phẩm',
                layout: 'layouts/khach_hang_dashboard',
                products: sortedProducts,
                categories,
                currentFilter: req.query.filter || 'all',
                currentSort: sortBy,
                currentCategory: categoryFilter,
                query: searchQuery, // Pass search query to template
                totalCount: totalProducts, // Add totalCount for view
                pagination: {
                    currentPage: page,
                    totalPages,
                    totalProducts,
                    hasNext: page < totalPages,
                    hasPrev: page > 1,
                    nextPage: page + 1,
                    prevPage: page - 1
                },
                error: null,
                success: req.query.success || null,
                cartCount
            });
        } catch (error) {
            console.error('Error loading product list:', error);
            
            // Get categories for error state
            let categories = [];
            try {
                categories = await DanhMuc.getAll();
            } catch (catError) {
                console.error('Error loading categories:', catError);
            }
            
            res.render('khach_hang/san_pham/danh_sach', {
                title: 'Danh sách sản phẩm',
                layout: 'layouts/khach_hang_dashboard',
                products: [],
                categories,
                currentFilter: req.query.filter || 'all',
                currentSort: req.query.sort || 'newest',
                currentCategory: req.query.category || 'all',
                query: req.query.search || '',
                totalCount: 0, // Add totalCount for error state
                pagination: {
                    currentPage: 1,
                    totalPages: 0,
                    totalProducts: 0,
                    hasNext: false,
                    hasPrev: false
                },
                error: 'Đã xảy ra lỗi khi tải danh sách sản phẩm',
                success: null,
                cartCount: 0
            });
        }
    }

    // API tìm kiếm sản phẩm real-time
    async apiSearchProducts(req, res) {
        try {
            const searchQuery = req.query.q || '';
            const limit = parseInt(req.query.limit) || 10;
            
            if (!searchQuery.trim()) {
                return res.json({ success: true, products: [] });
            }

            const searchPattern = `%${searchQuery.trim()}%`;
            const query = `
                SELECT DISTINCT sp.id, sp.ten_san_pham, sp.mo_ta, dm.ten_danh_muc as category_name
                FROM san_pham sp
                LEFT JOIN danh_muc dm ON sp.danh_muc_id = dm.id
                WHERE sp.trang_thai = 1 
                AND (sp.ten_san_pham LIKE ? OR sp.mo_ta LIKE ? OR dm.ten_danh_muc LIKE ?)
                ORDER BY sp.ten_san_pham ASC
                LIMIT ?
            `;

            const results = await new Promise((resolve, reject) => {
                require('../config/database').query(query, [searchPattern, searchPattern, searchPattern, limit], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });

            // Get basic info for each product
            const products = [];
            for (const product of results) {
                const mainImage = await HinhSanPham.getMainImageByProductId(product.id);
                const variants = await BienTheSanPham.getByProductId(product.id);
                
                if (variants.length > 0) {
                    const minPrice = Math.min(...variants.map(v => v.gia_ban));
                    
                    products.push({
                        id: product.id,
                        name: product.ten_san_pham,
                        category: product.category_name || 'Chưa phân loại',
                        image: mainImage ? mainImage.duong_dan_hinh : '/img/no-image.png',
                        price: minPrice,
                        url: `/khach_hang/san_pham/chi_tiet/${product.id}`
                    });
                }
            }

            res.json({ success: true, products });
        } catch (error) {
            console.error('Error in API search:', error);
            res.status(500).json({ success: false, message: 'Lỗi khi tìm kiếm sản phẩm' });
        }
    }

    // Hiển thị chi tiết sản phẩm
    async chiTiet(req, res) {
        try {
            const productId = req.params.id;
            const product = await SanPham.getById(productId);
            
            if (!product) {
                return res.redirect('/khach_hang/san_pham/danh_sach?error=' + encodeURIComponent('Sản phẩm không tồn tại'));
            }
            
            // Lấy thông tin đầy đủ
            const variants = await BienTheSanPham.getByProductId(productId);
            const images = await HinhSanPham.getByProductId(productId);
            const reviews = await DanhGia.getByProductId(productId);
            const category = await DanhMuc.getById(product.danh_muc_id);
            
            console.log('Product reviews:', reviews); // Debug log
            
            // Lấy thông tin khuyến mãi cho từng biến thể
            const variantsWithPromotions = [];
            for (const variant of variants) {
                const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                
                // Lấy thông tin đơn vị bán và vật liệu
                const donViBan = await DonViBan.getById(variant.don_vi_ban_id);
                const vatLieu = await VatLieu.getById(variant.vat_lieu_id);
                
                variantsWithPromotions.push({
                    ...variant,
                    promotion,
                    gia_sau_giam: promotion 
                        ? Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100))
                        : variant.gia_ban,
                    has_promotion: !!promotion,
                    don_vi_ban: donViBan,
                    vat_lieu: vatLieu,
                    chat_lieu: vatLieu ? vatLieu.ten_vat_lieu : 'N/A',
                    don_vi: donViBan ? donViBan.ten_don_vi : 'N/A'
                });
            }
            
            // Tính rating trung bình
            const avgRating = reviews.length > 0 
                ? reviews.reduce((sum, review) => sum + review.diem_danh_gia, 0) / reviews.length 
                : 0;
            
            // Kiểm tra yêu thích
            let isFavorite = false;
            if (req.user) {
                isFavorite = await DanhSachUaThich.isLiked(req.user.id, productId);
            }

            // Tính giá hiện tại, giá gốc và thông tin khuyến mãi
            const currentPrice = variantsWithPromotions.length > 0 
                ? Math.min(...variantsWithPromotions.map(v => v.gia_sau_giam))
                : 0;
            const originalPrice = variantsWithPromotions.length > 0 
                ? variantsWithPromotions.find(v => v.gia_sau_giam === currentPrice)?.gia_ban || currentPrice
                : 0;
            const hasDiscount = variantsWithPromotions.some(v => v.has_promotion);
            const maxDiscountPercent = variantsWithPromotions.length > 0 
                ? Math.max(...variantsWithPromotions.filter(v => v.promotion).map(v => v.promotion.gia_tri_giam))
                : 0;
            const totalStock = variantsWithPromotions.reduce((sum, v) => sum + (v.so_luong_ton_kho || 0), 0);

            res.render('khach_hang/san_pham/chi_tiet', {
                title: `Chi tiết sản phẩm: ${product.ten_san_pham}`,
                layout: 'layouts/khach_hang_dashboard',
                product: {
                    ...product,
                    category_name: category ? category.ten_danh_muc : 'Chưa phân loại',
                    avg_rating: avgRating,
                    review_count: reviews.length,
                    current_price: currentPrice,
                    original_price: originalPrice,
                    total_stock: totalStock,
                    is_new: isNewProduct(product.ngay_tao),
                    has_discount: hasDiscount,
                    discount_percent: maxDiscountPercent
                },
                variants: variantsWithPromotions,
                images,
                reviews,
                isFavorite
            });
        } catch (error) {
            console.error('Error loading product details:', error);
            res.redirect('/khach_hang/san_pham/danh_sach?error=' + encodeURIComponent('Đã xảy ra lỗi khi tải chi tiết sản phẩm'));
        }
    }

    // API để lấy variants của sản phẩm (cập nhật)
    async apiGetProductVariants(req, res) {
        try {
            const productId = req.params.id;
            
            // Lấy tất cả biến thể của sản phẩm với thông tin đầy đủ
            const variants = await BienTheSanPham.getByProductId(productId);
            
            if (!variants || variants.length === 0) {
                return res.json([]);
            }
            
            // Lấy thông tin khuyến mãi cho từng biến thể
            const variantsWithPromotions = [];
            for (const variant of variants) {
                const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                variantsWithPromotions.push({
                    ...variant,
                    promotion,
                    gia_sau_giam: promotion 
                        ? Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100))
                        : variant.gia_ban,
                    has_promotion: !!promotion
                });
            }
            
            res.json(variantsWithPromotions);
        } catch (error) {
            console.error('Error getting product variants:', error);
            res.status(500).json({ error: 'Đã xảy ra lỗi khi tải biến thể sản phẩm' });
        }
    }

    // API để lấy vật liệu của sản phẩm
    async apiGetProductMaterials(req, res) {
        try {
            const productId = req.params.id;
            
            // Lấy tất cả vật liệu từ biến thể của sản phẩm
            const query = `
                SELECT DISTINCT vl.id, vl.ten_vat_lieu
                FROM bien_the_san_pham btsp
                JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                WHERE btsp.san_pham_id = ? AND btsp.trang_thai = 1
                ORDER BY vl.ten_vat_lieu
            `;
            
            const materials = await new Promise((resolve, reject) => {
                require('../config/database').query(query, [productId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
            
            res.json(materials);
        } catch (error) {
            console.error('Error getting product materials:', error);
            res.status(500).json({ error: 'Đã xảy ra lỗi khi tải vật liệu sản phẩm' });
        }
    }

    // API để lấy đơn vị bán theo vật liệu
    async apiGetUnitsByMaterial(req, res) {
        try {
            const { productId, materialId } = req.params;
            
            // Lấy các biến thể theo sản phẩm và vật liệu
            const query = `
                SELECT btsp.*, dvb.ten_don_vi, dvb.so_luong_quy_doi, vl.ten_vat_lieu,
                       IFNULL(kh.so_luong_ton_kho, 0) as so_luong_ton_kho
                FROM bien_the_san_pham btsp
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE btsp.san_pham_id = ? AND btsp.vat_lieu_id = ? AND btsp.trang_thai = 1
                ORDER BY dvb.so_luong_quy_doi ASC
            `;
            
            const variants = await new Promise((resolve, reject) => {
                require('../config/database').query(query, [productId, materialId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
            
            // Lấy thông tin khuyến mãi cho từng biến thể
            const variantsWithPromotions = [];
            for (const variant of variants) {
                const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                variantsWithPromotions.push({
                    ...variant,
                    promotion,
                    gia_sau_giam: promotion 
                        ? Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100))
                        : variant.gia_ban,
                    has_promotion: !!promotion
                });
            }
            
            res.json(variantsWithPromotions);
        } catch (error) {
            console.error('Error getting units by material:', error);
            res.status(500).json({ error: 'Đã xảy ra lỗi khi tải đơn vị bán' });
        }
    }

    // API lấy thông tin biến thể sản phẩm
    async getProductVariants(req, res) {
        try {
            const { productId } = req.params;
            
            // Lấy thông tin sản phẩm
            const product = await SanPham.getById(productId);
            if (!product) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Không tìm thấy sản phẩm' 
                });
            }
            
            // Lấy tất cả biến thể của sản phẩm
            const query = `
                SELECT btsp.*, dvb.ten_don_vi, dvb.so_luong_quy_doi, vl.ten_vat_lieu,
                       IFNULL(kh.so_luong_ton_kho, 0) as so_luong_ton_kho
                FROM bien_the_san_pham btsp
                JOIN don_vi_ban dvb ON btsp.don_vi_ban_id = dvb.id
                JOIN vat_lieu vl ON btsp.vat_lieu_id = vl.id
                LEFT JOIN kho_hang kh ON btsp.id = kh.bien_the_san_pham_id
                WHERE btsp.san_pham_id = ? AND btsp.trang_thai = 1
                ORDER BY btsp.gia_ban ASC
            `;
            
            const variants = await new Promise((resolve, reject) => {
                require('../config/database').query(query, [productId], (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
            
            if (variants.length === 0) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Không tìm thấy biến thể sản phẩm' 
                });
            }
            
            // Lấy thông tin khuyến mãi cho từng biến thể
            const variantsWithPromotions = [];
            for (const variant of variants) {
                const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                variantsWithPromotions.push({
                    ...variant,
                    promotion,
                    gia_sau_giam: promotion 
                        ? Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100))
                        : variant.gia_ban,
                    has_promotion: !!promotion
                });
            }
            
            res.json({ 
                success: true,
                product: product,
                variants: variantsWithPromotions
            });
        } catch (error) {
            console.error('Error getting product variants:', error);
            res.status(500).json({ 
                success: false,
                message: 'Đã xảy ra lỗi khi tải thông tin sản phẩm' 
            });
        }
    }
}

module.exports = new KhachHangSanPhamController();