const db = require('../config/database');
const SanPham = require('../models/SanPham');
const BienTheSanPham = require('../models/BienTheSanPham');
const HinhSanPham = require('../models/HinhSanPham');
const KhuyenMai = require('../models/KhuyenMai');

console.log('HomeController loading...');

// Helper function to check if product is new
function isNewProduct(ngayTao) {
    const now = new Date();
    const created = new Date(ngayTao);
    const diffTime = Math.abs(now - created);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30; // Product is new within 30 days
}

// Get categories
async function getCategories() {
    try {
        const query = `
            SELECT id, ten_danh_muc, mo_ta
            FROM danh_muc 
            WHERE trang_thai = 1
            ORDER BY ten_danh_muc
        `;
        
        const results = await new Promise((resolve, reject) => {
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
        
        return results;
    } catch (error) {
        console.error('Error getting categories:', error);
        return [];
    }
}

// Get materials
async function getMaterials() {
    try {
        const query = `
            SELECT id, ten_vat_lieu
            FROM vat_lieu 
            ORDER BY ten_vat_lieu
        `;
        
        const results = await new Promise((resolve, reject) => {
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
        
        return results;
    } catch (error) {
        console.error('Error getting materials:', error);
        return [];
    }
}

// Get units
async function getUnits() {
    try {
        const query = `
            SELECT id, ten_don_vi, so_luong_quy_doi
            FROM don_vi_ban 
            ORDER BY so_luong_quy_doi
        `;
        
        const results = await new Promise((resolve, reject) => {
            db.query(query, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });
        
        return results;
    } catch (error) {
        console.error('Error getting units:', error);
        return [];
    }
}

// Get active promotions
async function getActivePromotions() {
    try {
        const results = await KhuyenMai.getAll();
        const activePromotions = results.filter(promo => {
            const now = new Date();
            const startDate = new Date(promo.ngay_bat_dau);
            const endDate = new Date(promo.ngay_ket_thuc);
            return promo.trang_thai === 1 && now >= startDate && now <= endDate;
        });
        
        return activePromotions;
    } catch (error) {
        console.error('Error getting active promotions:', error);
        return [];
    }
}

// Get products with variants, images, and promotions
async function getProductsWithDetails(limit = 16) {
    try {
        console.log('🔍 Getting products with details...');
        
        // 1. Lấy tất cả sản phẩm
        const allProducts = await SanPham.getAllWithVariants();
        console.log(`📦 Found ${allProducts.length} raw product records`);
        
        // 2. Nhóm theo sản phẩm
        const productMap = new Map();
        
        for (const item of allProducts) {
            if (!productMap.has(item.id)) {
                // Lấy hình ảnh cho sản phẩm
                const images = await HinhSanPham.getByProductId(item.id);
                console.log(`🖼️ Product ${item.id}: ${images.length} images`);
                
                // Lấy biến thể cho sản phẩm
                const variants = await BienTheSanPham.getByProductId(item.id);
                console.log(`📋 Product ${item.id}: ${variants.length} variants`);
                
                // Xử lý biến thể với khuyến mãi
                const variantsWithPromotions = [];
                let hasAnyPromotion = false;
                let maxDiscountPercent = 0;
                let minPromotionalPrice = null;
                let minOriginalPrice = null;
                
                for (const variant of variants) {
                    console.log(`  🔍 Checking promotion for variant ${variant.id}`);
                    
                    // Lấy khuyến mãi cho biến thể
                    const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                    
                    let giaAfterDiscount = variant.gia_ban;
                    let hasPromotion = false;
                    
                    if (promotion) {
                        console.log(`  🎯 Found promotion: ${promotion.ten_khuyen_mai} (-${promotion.gia_tri_giam}%)`);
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
                
                // Xử lý hình ảnh
                const processedImages = images.map(img => ({
                    ...img,
                    duong_dan_hinh: img.duong_dan_hinh && !img.duong_dan_hinh.startsWith('/') && !img.duong_dan_hinh.startsWith('http') 
                        ? `/uploads/products/${img.duong_dan_hinh}` 
                        : img.duong_dan_hinh || '/images/products/default.jpg'
                }));
                
                // Tạo object sản phẩm đầy đủ
                const productData = {
                    ...item,
                    images: processedImages,
                    variants: variantsWithPromotions,
                    has_promotion: hasAnyPromotion,
                    max_discount_percent: maxDiscountPercent,
                    min_price: minPromotionalPrice || minOriginalPrice || 0,
                    min_original_price: minOriginalPrice || 0,
                    min_discounted_price: hasAnyPromotion ? minPromotionalPrice : null,
                    is_new: isNewProduct(item.ngay_tao),
                    hinh_anh_chinh: processedImages.find(img => img.la_hinh_chinh === 1)?.duong_dan_hinh || 
                                   processedImages[0]?.duong_dan_hinh || 
                                   '/images/products/default.jpg'
                };
                
                console.log(`✅ Product ${item.id} processed:`, {
                    name: productData.ten_san_pham,
                    variants: productData.variants.length,
                    images: processedImages.length,
                    has_promotion: hasAnyPromotion,
                    max_discount: maxDiscountPercent
                });
                
                productMap.set(item.id, productData);
            }
        }
        
        const products = Array.from(productMap.values()).slice(0, limit);
        console.log(`📊 Final products: ${products.length}`);
        
        return products;
        
    } catch (error) {
        console.error('❌ Error getting products with details:', error);
        return [];
    }
}

// Get promotional products specifically
async function getPromotionalProducts(limit = 8) {
    try {
        console.log('🎯 Getting promotional products...');
        
        const promotionalProductsRaw = await KhuyenMai.getAllProductsWithActivePromotions();
        console.log(`🔥 Found ${promotionalProductsRaw.length} promotional variants`);
        
        // Nhóm theo sản phẩm và lấy thông tin đầy đủ
        const productMap = new Map();
        
        for (const item of promotionalProductsRaw) {
            if (!productMap.has(item.san_pham_id)) {
                // Lấy thông tin sản phẩm đầy đủ
                const product = await SanPham.getById(item.san_pham_id);
                if (!product) continue;
                
                // Lấy hình ảnh
                const images = await HinhSanPham.getByProductId(item.san_pham_id);
                
                // Lấy tất cả biến thể
                const variants = await BienTheSanPham.getByProductId(item.san_pham_id);
                
                // Xử lý biến thể với khuyến mãi
                const variantsWithPromotions = [];
                for (const variant of variants) {
                    const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
                    const giaAfterDiscount = promotion ? 
                        Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100)) : 
                        variant.gia_ban;
                    
                    variantsWithPromotions.push({
                        ...variant,
                        promotion,
                        gia_sau_giam: giaAfterDiscount,
                        has_promotion: !!promotion
                    });
                }
                
                // Xử lý hình ảnh
                const processedImages = images.map(img => ({
                    ...img,
                    duong_dan_hinh: img.duong_dan_hinh && !img.duong_dan_hinh.startsWith('/') && !img.duong_dan_hinh.startsWith('http') 
                        ? `/uploads/products/${img.duong_dan_hinh}` 
                        : img.duong_dan_hinh || '/images/products/default.jpg'
                }));
                
                const productData = {
                    ...product,
                    ...item, // Ghi đè với thông tin khuyến mãi
                    id: product.id, // Đảm bảo dùng product.id
                    images: processedImages,
                    variants: variantsWithPromotions,
                    has_promotion: true,
                    hinh_anh_chinh: processedImages.find(img => img.la_hinh_chinh === 1)?.duong_dan_hinh || 
                                   processedImages[0]?.duong_dan_hinh || 
                                   '/images/products/default.jpg'
                };
                
                productMap.set(item.san_pham_id, productData);
            }
        }
        
        const promotionalProducts = Array.from(productMap.values()).slice(0, limit);
        console.log(`🎉 Final promotional products: ${promotionalProducts.length}`);
        
        return promotionalProducts;
        
    } catch (error) {
        console.error('❌ Error getting promotional products:', error);
        return [];
    }
}

// Main homepage function
async function showHomePage(req, res) {
    try {
        console.log('🚀 Loading homepage...');
        
        // Get all required data in parallel
        const [products, categories, materials, units, activePromotions, promotionalProducts] = await Promise.all([
            getProductsWithDetails(16),
            getCategories(),
            getMaterials(),
            getUnits(),
            getActivePromotions(),
            getPromotionalProducts(8)
        ]);
        
        // Calculate stats
        const stats = {
            totalProducts: products.length,
            totalCategories: categories.length,
            totalPromotions: activePromotions.length,
            totalMaterials: materials.length,
            totalPromotionalProducts: promotionalProducts.length
        };
        
        console.log('📊 Homepage data loaded:', {
            products: products.length,
            promotionalProducts: promotionalProducts.length,
            categories: categories.length,
            materials: materials.length,
            units: units.length,
            activePromotions: activePromotions.length
        });
        
        res.render('pages/trang_chu', {
            title: 'Trang chủ - Cửa hàng nước uống',
            layout: 'layouts/main',
            allProducts: products,
            promotionalProducts,
            categories,
            materials,
            units,
            activePromotions,
            stats
        });
        
    } catch (error) {
        console.error('❌ Error loading homepage:', error);
        res.render('pages/trang_chu', {
            title: 'Trang chủ - Cửa hàng nước uống',
            layout: 'layouts/main',
            allProducts: [],
            promotionalProducts: [],
            categories: [],
            materials: [],
            units: [],
            activePromotions: [],
            stats: { 
                totalProducts: 0, 
                totalCategories: 0, 
                totalPromotions: 0, 
                totalMaterials: 0,
                totalPromotionalProducts: 0 
            }
        });
    }
}

// API endpoints for AJAX requests
async function getProductsByCategory(req, res) {
    try {
        const categoryId = req.params.categoryId;
        const products = await getProductsWithDetails(50); // Get more for filtering
        const filteredProducts = products.filter(p => p.danh_muc_id == categoryId);
        
        res.json({
            success: true,
            products: filteredProducts
        });
    } catch (error) {
        console.error('Error getting products by category:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Internal server error' 
        });
    }
}

async function searchProducts(req, res) {
    try {
        const searchTerm = req.query.q || '';
        const products = await getProductsWithDetails(100); // Get more for searching
        
        const filteredProducts = products.filter(product => 
            product.ten_san_pham.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (product.thuong_hieu && product.thuong_hieu.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        
        res.json({
            success: true,
            products: filteredProducts
        });
    } catch (error) {
        console.error('Error searching products:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Internal server error' 
        });
    }
}

async function getProductDetail(req, res) {
    try {
        const productId = req.params.id;
        console.log('🔍 Getting product detail for ID:', productId);
        
        // Lấy thông tin sản phẩm cơ bản
        const product = await SanPham.getById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy sản phẩm'
            });
        }
        
        // Lấy tất cả biến thể với thông tin chi tiết
        const variants = await BienTheSanPham.getByProductId(productId);
        console.log(`📦 Found ${variants.length} variants for product ${productId}`);
        
        // Lấy tất cả hình ảnh sản phẩm
        const images = await HinhSanPham.getByProductId(productId);
        console.log(`📸 Found ${images.length} images for product ${productId}`);
        
        // Xử lý đường dẫn hình ảnh
        const processedImages = images.map(img => ({
            ...img,
            duong_dan_hinh: img.duong_dan_hinh.startsWith('/') ? img.duong_dan_hinh : `/uploads/products/${img.duong_dan_hinh}`
        }));
        
        // Lấy thông tin khuyến mãi cho từng biến thể
        const variantsWithPromotions = [];
        
        for (const variant of variants) {
            console.log(`🎯 Checking promotion for variant ${variant.id}`);
            
            const promotion = await KhuyenMai.getActivePromotionForProduct(variant.id);
            
            let giaAfterDiscount = variant.gia_ban;
            let hasPromotion = false;
            
            if (promotion) {
                console.log(`✅ Found promotion: ${promotion.ten_khuyen_mai}, Discount: ${promotion.gia_tri_giam}%`);
                giaAfterDiscount = Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100));
                hasPromotion = true;
            }
            
            variantsWithPromotions.push({
                ...variant,
                promotion,
                gia_sau_giam: giaAfterDiscount,
                has_promotion: hasPromotion,
                gia_tiet_kiem: hasPromotion ? (variant.gia_ban - giaAfterDiscount) : 0
            });
        }
        
        // Chuẩn bị dữ liệu trả về
        const productDetail = {
            ...product,
            images: processedImages,
            mainImage: processedImages.find(img => img.la_hinh_chinh === 1) || processedImages[0] || null,
            variants: variantsWithPromotions,
            totalVariants: variantsWithPromotions.length,
            promotionalVariants: variantsWithPromotions.filter(v => v.has_promotion).length,
            priceRange: {
                min: Math.min(...variantsWithPromotions.map(v => v.gia_sau_giam)),
                max: Math.max(...variantsWithPromotions.map(v => v.gia_sau_giam)),
                originalMin: Math.min(...variantsWithPromotions.map(v => v.gia_ban)),
                originalMax: Math.max(...variantsWithPromotions.map(v => v.gia_ban))
            }
        };
        
        console.log('✅ Product detail prepared successfully');
        
        res.json({
            success: true,
            data: productDetail
        });
        
    } catch (error) {
        console.error('❌ Error getting product detail:', error);
        res.status(500).json({
            success: false,
            message: 'Đã xảy ra lỗi khi lấy thông tin sản phẩm',
            error: error.message
        });
    }
}

module.exports = {
    showHomePage,
    getProductsByCategory,
    searchProducts,
    getProductDetail
};
