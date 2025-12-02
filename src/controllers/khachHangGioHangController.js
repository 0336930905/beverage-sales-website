const GioHang = require('../models/GioHang');
const BienTheSanPham = require('../models/BienTheSanPham');
const SanPham = require('../models/SanPham');
const HinhSanPham = require('../models/HinhSanPham');
const KhuyenMai = require('../models/KhuyenMai');
const DiaChi = require('../models/DiaChi');

class KhachHangGioHangController {
    // Hiển thị giỏ hàng
    async danhSach(req, res) {
        try {
            if (!req.user) {
                return res.redirect('/auth/login?message=' + encodeURIComponent('Vui lòng đăng nhập để xem giỏ hàng'));
            }

            // Lấy tất cả địa chỉ của khách hàng
            let addresses = [];
            let defaultAddress = null;
            try {
                addresses = await DiaChi.getByUserId(req.user.id);
                defaultAddress = addresses.find(addr => addr.la_dia_chi_mac_dinh === 1) || addresses[0] || null;
            } catch (error) {
                console.log('Error getting addresses:', error.message);
            }

            // Sử dụng method có sẵn trong model GioHang
            const cartItems = await GioHang.getByUserId(req.user.id);
            
            // Lấy thông tin đầy đủ cho từng item trong giỏ hàng
            const detailedCartItems = [];
            let totalAmount = 0;
            let totalCount = 0;
            
            for (const item of cartItems) {
                // Lấy thông tin sản phẩm
                const product = await SanPham.getById(item.san_pham_id);
                
                // Kiểm tra khuyến mãi (nếu có)
                let promotion = null;
                let finalPrice = item.gia_ban;
                
                try {
                    if (KhuyenMai && KhuyenMai.getActivePromotionForProduct) {
                        promotion = await KhuyenMai.getActivePromotionForProduct(item.bien_the_san_pham_id);
                        if (promotion) {
                            finalPrice = Math.round(item.gia_ban * (1 - promotion.gia_tri_giam / 100));
                        }
                    }
                } catch (error) {
                    console.log('Promotion check error:', error.message);
                }
                
                const itemTotal = finalPrice * item.so_luong;
                totalAmount += itemTotal;
                totalCount += item.so_luong;
                
                detailedCartItems.push({
                    ...item,
                    san_pham_id: product ? product.id : item.san_pham_id,
                    hinh_anh: item.hinh_anh || '/images/default-product.png', // Sử dụng ảnh từ query
                    gia_sau_giam: finalPrice,
                    promotion: promotion,
                    thanh_tien: itemTotal,
                    has_promotion: !!promotion
                });
            }

            // Tính phí vận chuyển
            const freeShippingThreshold = 200000; // 200.000đ
            const shippingFee = totalAmount >= freeShippingThreshold ? 0 : 30000; // 30.000đ
            const finalTotal = totalAmount + shippingFee;

            res.render('khach_hang/gio_hang/danh_sach', {
                title: 'Giỏ hàng của tôi',
                layout: 'layouts/khach_hang_dashboard',
                cartItems: detailedCartItems,
                totalAmount,
                shippingFee,
                finalTotal,
                freeShippingThreshold,
                cartCount: totalCount,
                addresses, // Tất cả địa chỉ
                defaultAddress, // Địa chỉ mặc định
                selectedAddressId: req.session.selectedAddressId || (defaultAddress ? defaultAddress.id : null), // Địa chỉ đã chọn
                user: req.user,
                error: null,
                success: req.query.success || null
            });
        } catch (error) {
            console.error('Error loading cart:', error);
            res.render('khach_hang/gio_hang/danh_sach', {
                title: 'Giỏ hàng của tôi',
                layout: 'layouts/khach_hang_dashboard',
                cartItems: [],
                totalAmount: 0,
                shippingFee: 0,
                finalTotal: 0,
                freeShippingThreshold: 200000,
                cartCount: 0,
                addresses: [],
                defaultAddress: null,
                selectedAddressId: null,
                user: req.user,
                error: 'Đã xảy ra lỗi khi tải giỏ hàng',
                success: null
            });
        }
    }

    // API để thay đổi địa chỉ giao hàng
    async changeDeliveryAddress(req, res) {
        try {
            const { address_id } = req.body;
            
            // Kiểm tra địa chỉ có thuộc về user không
            const address = await DiaChi.getById(address_id);
            if (!address || address.nguoi_dung_id !== req.user.id) {
                return res.json({ success: false, message: 'Địa chỉ không hợp lệ' });
            }

            // Lưu địa chỉ đã chọn vào session
            req.session.selectedAddressId = address_id;

            res.json({ 
                success: true, 
                message: 'Đã thay đổi địa chỉ giao hàng',
                address: address
            });
        } catch (error) {
            console.error('Error changing delivery address:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi thay đổi địa chỉ' });
        }
    }

    // Thêm sản phẩm vào giỏ hàng
    async themVaoGioHang(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng' 
                });
            }

            const { bien_the_san_pham_id, so_luong = 1 } = req.body;

            if (!bien_the_san_pham_id) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Thiếu thông tin biến thể sản phẩm' 
                });
            }

            // Kiểm tra số lượng hợp lệ
            const quantity = parseInt(so_luong);
            if (isNaN(quantity) || quantity < 1) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Số lượng không hợp lệ' 
                });
            }

            // Kiểm tra biến thể sản phẩm có tồn tại không
            const variant = await BienTheSanPham.getDetailById(bien_the_san_pham_id);
            if (!variant) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Sản phẩm không tồn tại' 
                });
            }

            // Thêm vào giỏ hàng
            await GioHang.addToCart({
                nguoi_dung_id: req.user.id,
                bien_the_san_pham_id: bien_the_san_pham_id,
                so_luong: quantity
            });

            // Lấy số lượng mới trong giỏ hàng
            const cartCount = await GioHang.getCartCount(req.user.id);

            res.json({ 
                success: true, 
                message: 'Đã thêm sản phẩm vào giỏ hàng',
                cartCount: cartCount
            });

        } catch (error) {
            console.error('Error adding to cart:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi thêm sản phẩm vào giỏ hàng' 
            });
        }
    }

    // API cập nhật số lượng sản phẩm trong giỏ hàng
    async apiUpdateQuantity(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập' 
                });
            }

            const { bien_the_san_pham_id, so_luong } = req.body;

            if (!bien_the_san_pham_id || !so_luong) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Thiếu thông tin cần thiết' 
                });
            }

            const quantity = parseInt(so_luong);
            if (isNaN(quantity) || quantity < 1) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Số lượng không hợp lệ' 
                });
            }

            await GioHang.updateQuantity(req.user.id, bien_the_san_pham_id, quantity);
            const cartCount = await GioHang.getCartCount(req.user.id);

            res.json({ 
                success: true, 
                message: 'Đã cập nhật số lượng',
                cartCount: cartCount
            });

        } catch (error) {
            console.error('Error updating quantity:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi cập nhật số lượng' 
            });
        }
    }

    // API xóa sản phẩm khỏi giỏ hàng
    async apiRemoveFromCart(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập' 
                });
            }

            const { bien_the_san_pham_id } = req.body;

            if (!bien_the_san_pham_id) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Thiếu thông tin sản phẩm' 
                });
            }

            await GioHang.removeFromCart(req.user.id, bien_the_san_pham_id);
            const cartCount = await GioHang.getCartCount(req.user.id);

            res.json({ 
                success: true, 
                message: 'Đã xóa sản phẩm khỏi giỏ hàng',
                cartCount: cartCount
            });

        } catch (error) {
            console.error('Error removing from cart:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi xóa sản phẩm' 
            });
        }
    }

    // API lấy số lượng sản phẩm trong giỏ hàng
    async apiGetCartCount(req, res) {
        try {
            if (!req.user) {
                return res.json({ count: 0 });
            }

            const count = await GioHang.getCartCount(req.user.id);
            res.json({ count: count || 0 });
        } catch (error) {
            console.error('Error getting cart count:', error);
            res.json({ count: 0 });
        }
    }

    // API lấy items trong giỏ hàng cho sidebar
    async apiGetCartItems(req, res) {
        try {
            if (!req.user) {
                return res.json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập',
                    items: [],
                    total: 0,
                    count: 0
                });
            }

            const cartItems = await GioHang.getByUserId(req.user.id);
            const detailedCartItems = [];
            let totalAmount = 0;
            let totalCount = 0;
            
            for (const item of cartItems) {
                // Lấy thông tin sản phẩm
                const product = await SanPham.getById(item.san_pham_id);
                
                // Lấy hình ảnh sản phẩm
                let productImage = null;
                try {
                    if (HinhSanPham.getMainImageByProductId) {
                        productImage = await HinhSanPham.getMainImageByProductId(item.san_pham_id);
                    } else if (HinhSanPham.getByProductId) {
                        const images = await HinhSanPham.getByProductId(item.san_pham_id);
                        productImage = images.find(img => img.la_hinh_chinh === 1) || images[0];
                    }
                } catch (error) {
                    console.log('Error getting product image:', error.message);
                }
                
                // Lấy biến thể sản phẩm với thông tin đầy đủ
                const variant = await BienTheSanPham.getDetailById(item.bien_the_san_pham_id);
                
                // Kiểm tra khuyến mãi
                let finalPrice = variant.gia_ban;
                let hasPromotion = false;
                let discountPercent = 0;
                try {
                    const promotion = await KhuyenMai.getActivePromotionForProduct(item.bien_the_san_pham_id);
                    if (promotion) {
                        finalPrice = Math.round(variant.gia_ban * (1 - promotion.gia_tri_giam / 100));
                        hasPromotion = true;
                        discountPercent = promotion.gia_tri_giam;
                    }
                } catch (error) {
                    console.log('Error getting promotion:', error.message);
                }
                
                const itemTotal = finalPrice * item.so_luong;
                totalAmount += itemTotal;
                totalCount += item.so_luong;
                
                detailedCartItems.push({
                    id: item.bien_the_san_pham_id,
                    product_id: item.san_pham_id,
                    name: product.ten_san_pham,
                    variant: variant,
                    image: productImage ? productImage.duong_dan_hinh : '/img/no-image.png',
                    price: finalPrice,
                    originalPrice: variant.gia_ban,
                    quantity: item.so_luong,
                    total: itemTotal,
                    hasPromotion: hasPromotion,
                    discountPercent: discountPercent
                });
            }

            res.json({
                success: true,
                items: detailedCartItems,
                total: totalAmount,
                count: totalCount
            });

        } catch (error) {
            console.error('Error getting cart items:', error);
            res.json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi lấy dữ liệu giỏ hàng',
                items: [],
                total: 0,
                count: 0
            });
        }
    }

    // API xóa sản phẩm khỏi giỏ hàng
    async apiRemoveFromCart(req, res) {
        try {
            if (!req.user) {
                return res.json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập' 
                });
            }

            const { bien_the_san_pham_id } = req.body;

            if (!bien_the_san_pham_id) {
                return res.json({ 
                    success: false, 
                    message: 'Thiếu thông tin biến thể sản phẩm' 
                });
            }

            await GioHang.removeFromCart(req.user.id, bien_the_san_pham_id);
            const cartCount = await GioHang.getCartCount(req.user.id);

            res.json({ 
                success: true, 
                message: 'Đã xóa sản phẩm khỏi giỏ hàng',
                cartCount: cartCount
            });

        } catch (error) {
            console.error('Error removing from cart:', error);
            res.json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi xóa sản phẩm' 
            });
        }
    }

    // API lấy số lượng sản phẩm trong giỏ hàng
    async apiGetCartCount(req, res) {
        try {
            if (!req.user) {
                return res.json({ 
                    success: false, 
                    count: 0 
                });
            }

            const cartCount = await GioHang.getCartCount(req.user.id);
            res.json({ 
                success: true, 
                count: cartCount 
            });

        } catch (error) {
            console.error('Error getting cart count:', error);
            res.json({ 
                success: false, 
                count: 0 
            });
        }
    }

    // API xóa toàn bộ giỏ hàng
    async apiClearCart(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập' 
                });
            }

            await GioHang.clearCart(req.user.id);

            res.json({ 
                success: true, 
                message: 'Đã xóa toàn bộ giỏ hàng',
                cartCount: 0
            });
        } catch (error) {
            console.error('Error clearing cart:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi xóa giỏ hàng' 
            });
        }
    }

    // API endpoint để cập nhật số lượng sản phẩm
    async apiUpdateQuantity(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập' 
                });
            }

            const { bien_the_san_pham_id, so_luong } = req.body;
            const khach_hang_id = req.user.id;
            
            if (!bien_the_san_pham_id || !so_luong || so_luong <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Thông tin không hợp lệ' 
                });
            }
            
            await GioHang.updateQuantity(khach_hang_id, bien_the_san_pham_id, so_luong);
            
            res.json({ 
                success: true, 
                message: 'Cập nhật số lượng thành công' 
            });
        } catch (error) {
            console.error('Error updating cart quantity:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Lỗi server' 
            });
        }
    }

    // API thêm sản phẩm vào giỏ hàng (alias cho themVaoGioHang)
    async apiAddToCart(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng' 
                });
            }

            const { bien_the_san_pham_id, so_luong } = req.body;
            const khach_hang_id = req.user.id;
            
            if (!bien_the_san_pham_id || !so_luong || so_luong <= 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Thông tin sản phẩm không hợp lệ' 
                });
            }

            // Kiểm tra biến thể sản phẩm có tồn tại không
            const variant = await BienTheSanPham.getDetailById(bien_the_san_pham_id);
            if (!variant) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Biến thể sản phẩm không tồn tại' 
                });
            }

            // Kiểm tra tồn kho
            if (variant.so_luong_ton_kho < so_luong) {
                return res.status(400).json({ 
                    success: false, 
                    message: `Chỉ còn ${variant.so_luong_ton_kho} sản phẩm trong kho` 
                });
            }
            
            await GioHang.addToCart({
                nguoi_dung_id: khach_hang_id,
                bien_the_san_pham_id: bien_the_san_pham_id,
                so_luong: so_luong
            });
            
            res.json({ 
                success: true, 
                message: 'Đã thêm sản phẩm vào giỏ hàng thành công' 
            });
        } catch (error) {
            console.error('Error adding to cart:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi thêm sản phẩm vào giỏ hàng' 
            });
        }
    }

    // API thêm sản phẩm vào giỏ hàng legacy method
    async apiAddToCartLegacy(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng' 
                });
            }

            const { bien_the_san_pham_id, so_luong = 1 } = req.body;

            if (!bien_the_san_pham_id) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Thiếu thông tin biến thể sản phẩm' 
                });
            }

            // Kiểm tra số lượng hợp lệ
            const quantity = parseInt(so_luong);
            if (isNaN(quantity) || quantity < 1) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Số lượng không hợp lệ' 
                });
            }

            // Kiểm tra biến thể sản phẩm có tồn tại không
            const variant = await BienTheSanPham.getDetailById(bien_the_san_pham_id);
            if (!variant) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Sản phẩm không tồn tại' 
                });
            }

            // Thêm vào giỏ hàng
            await GioHang.addToCart({
                nguoi_dung_id: req.user.id,
                bien_the_san_pham_id: bien_the_san_pham_id,
                so_luong: quantity
            });

            // Lấy số lượng mới trong giỏ hàng
            const cartCount = await GioHang.getCartCount(req.user.id);

            res.json({ 
                success: true, 
                message: 'Đã thêm sản phẩm vào giỏ hàng',
                cartCount: cartCount
            });

        } catch (error) {
            console.error('Error adding to cart:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Đã xảy ra lỗi khi thêm sản phẩm vào giỏ hàng' 
            });
        }
    }

    // Lấy số lượng sản phẩm trong giỏ hàng (non-API version)
    async getCartCount(req, res) {
        try {
            if (!req.user) {
                return res.json({ count: 0 });
            }

            const count = await GioHang.getCartCount(req.user.id);
            res.json({ count: count || 0 });
        } catch (error) {
            console.error('Error getting cart count:', error);
            res.json({ count: 0 });
        }
    }
}

module.exports = new KhachHangGioHangController();