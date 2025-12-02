const GioHang = require('../models/GioHang');
const SanPham = require('../models/SanPham');
const HinhSanPham = require('../models/HinhSanPham');
const DiaChi = require('../models/DiaChi');
const DonHang = require('../models/DonHang');
const ChiTietDonHang = require('../models/ChiTietDonHang');
const KhuyenMai = require('../models/KhuyenMai');

class KhachHangThanhToanController {
    // Hiển thị trang thanh toán
    async showCheckout(req, res) {
        try {
            if (!req.user) {
                return res.redirect('/auth/login?message=' + encodeURIComponent('Vui lòng đăng nhập để thanh toán'));
            }

            // Lấy giỏ hàng
            const cartItems = await GioHang.getByUserId(req.user.id);
            if (!cartItems || cartItems.length === 0) {
                return res.redirect('/khach_hang/gio_hang/danh_sach?error=' + encodeURIComponent('Giỏ hàng trống'));
            }

            // Lấy tất cả địa chỉ
            const addresses = await DiaChi.getByUserId(req.user.id);
            if (!addresses || addresses.length === 0) {
                return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Vui lòng thêm địa chỉ giao hàng trước khi thanh toán'));
            }

            // Xác định địa chỉ được chọn
            const selectedAddressId = req.session.selectedAddressId;
            let selectedAddress = addresses.find(addr => addr.id == selectedAddressId);
            if (!selectedAddress) {
                selectedAddress = addresses.find(addr => addr.la_dia_chi_mac_dinh === 1) || addresses[0];
            }

            // Xử lý từng item trong giỏ hàng
            const detailedCartItems = [];
            let totalOriginalAmount = 0; // Tổng tiền gốc (trước giảm giá)
            let totalDiscountAmount = 0; // Tổng tiền giảm giá
            let totalFinalAmount = 0;    // Tổng tiền sau giảm giá
            let totalCount = 0;

            for (const item of cartItems) {
                // Lấy thông tin sản phẩm
                const product = await SanPham.getById(item.san_pham_id);

                // Kiểm tra khuyến mãi
                let promotion = null;
                let finalPrice = item.gia_ban;
                let discountPerItem = 0;
                
                try {
                    if (KhuyenMai && KhuyenMai.getActivePromotionForProduct) {
                        promotion = await KhuyenMai.getActivePromotionForProduct(item.bien_the_san_pham_id);
                        if (promotion) {
                            discountPerItem = Math.round(item.gia_ban * (promotion.gia_tri_giam / 100));
                            finalPrice = item.gia_ban - discountPerItem;
                        }
                    }
                } catch (error) {
                    console.log('Promotion check error:', error.message);
                }

                // Tính toán cho từng item
                const originalTotal = item.gia_ban * item.so_luong;      // Tổng tiền gốc
                const discountTotal = discountPerItem * item.so_luong;   // Tổng tiền giảm
                const finalTotal = finalPrice * item.so_luong;           // Tổng tiền sau giảm

                // Cộng dồn vào tổng
                totalOriginalAmount += originalTotal;
                totalDiscountAmount += discountTotal;
                totalFinalAmount += finalTotal;
                totalCount += item.so_luong;

                detailedCartItems.push({
                    ...item,
                    san_pham_id: product ? product.id : item.san_pham_id,
                    hinh_anh: item.hinh_anh || '/images/default-product.png', // Sử dụng ảnh từ query
                    gia_goc: item.gia_ban,                    // Giá gốc
                    gia_sau_giam: finalPrice,                 // Giá sau giảm
                    tien_giam_gia_item: discountPerItem,      // Tiền giảm cho 1 sản phẩm
                    tong_tien_goc: originalTotal,             // Tổng tiền gốc của item
                    tong_tien_giam: discountTotal,            // Tổng tiền giảm của item
                    thanh_tien: finalTotal,                   // Thành tiền sau giảm
                    promotion: promotion,
                    has_promotion: !!promotion
                });
            }

            // Tính phí vận chuyển
            const freeShippingThreshold = 200000;
            const shippingFee = totalFinalAmount >= freeShippingThreshold ? 0 : 30000;
            const grandTotal = totalFinalAmount + shippingFee;

            res.render('khach_hang/thanh_toan/checkout', {
                title: 'Thanh toán đơn hàng',
                layout: 'layouts/khach_hang_dashboard',
                cartItems: detailedCartItems,
                addresses,
                selectedAddress,
                totalOriginalAmount,        // Tổng tiền gốc
                totalDiscountAmount,        // Tổng tiền giảm giá
                totalFinalAmount,           // Tổng tiền sau giảm (tạm tính)
                shippingFee,
                grandTotal,                 // Tổng cuối cùng
                freeShippingThreshold,
                cartCount: totalCount,
                user: req.user,
                error: req.query.error || null,
                success: req.query.success || null
            });
        } catch (error) {
            console.error('Error loading checkout:', error);
            res.redirect('/khach_hang/gio_hang/danh_sach?error=' + encodeURIComponent('Lỗi khi tải trang thanh toán'));
        }
    }

    // Xử lý đặt hàng (cập nhật để chỉ thanh toán sản phẩm được chọn)
    async processOrder(req, res) {
        try {
            const { 
                dia_chi_giao_hang_id, 
                phuong_thuc_thanh_toan, 
                ghi_chu,
                ma_giam_gia,
                cart_items  // Chỉ những sản phẩm được chọn
            } = req.body;

            // Debug: Log toàn bộ request body
            console.log('🔍 DEBUG - Request body:', JSON.stringify(req.body, null, 2));
            console.log('🔍 DEBUG - Cart items raw:', cart_items);
            console.log('🔍 DEBUG - Cart items type:', typeof cart_items);

            // Validate cart_items - Parse JSON string if needed
            let cartItemsArray = cart_items;
            if (typeof cart_items === 'string') {
                try {
                    cartItemsArray = JSON.parse(cart_items);
                    console.log('✅ Parsed cart_items from JSON:', cartItemsArray);
                } catch (parseError) {
                    console.log('❌ Failed to parse cart_items JSON:', parseError.message);
                    return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Dữ liệu sản phẩm không hợp lệ'));
                }
            }

            if (!cartItemsArray) {
                console.log('❌ Cart items is null/undefined');
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Vui lòng chọn ít nhất một sản phẩm để thanh toán'));
            }

            if (!Array.isArray(cartItemsArray)) {
                console.log('❌ Cart items is not array:', typeof cartItemsArray);
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Dữ liệu sản phẩm không hợp lệ'));
            }

            if (cartItemsArray.length === 0) {
                console.log('❌ Cart items array is empty');
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Vui lòng chọn ít nhất một sản phẩm để thanh toán'));
            }

            console.log('✅ Cart items processed:', cartItemsArray);

            // Validate dữ liệu đầu vào
            if (!dia_chi_giao_hang_id || !phuong_thuc_thanh_toan) {
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Thông tin thanh toán không đầy đủ'));
            }

            // Validate phương thức thanh toán
            const validPaymentMethods = ['cod', 'vnpay', 'momo', 'bank'];
            if (!validPaymentMethods.includes(phuong_thuc_thanh_toan)) {
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Phương thức thanh toán không hợp lệ'));
            }

            // Kiểm tra địa chỉ thuộc về user
            const address = await DiaChi.getById(dia_chi_giao_hang_id);
            if (!address || address.nguoi_dung_id !== req.user.id) {
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Địa chỉ giao hàng không hợp lệ'));
            }

            // Lấy toàn bộ giỏ hàng để có thông tin giá
            const fullCartItems = await GioHang.getByUserId(req.user.id);

            // Tính toán đơn hàng với chỉ những sản phẩm được chọn
            let totalOriginalAmount = 0;  // Tổng tiền gốc
            let totalDiscountAmount = 0;  // Tổng tiền giảm giá từ khuyến mãi
            let totalFinalAmount = 0;     // Tổng tiền sau giảm giá
            const orderItems = [];

            // Xử lý từng sản phẩm được chọn
            for (const selectedItem of cartItemsArray) {
                console.log('🔍 Processing selected item:', selectedItem);
                
                // Extract bien_the_id and so_luong
                const bien_the_id = parseInt(selectedItem.bien_the_id);
                const so_luong = parseInt(selectedItem.so_luong);

                console.log('🔍 Extracted - variant_id:', bien_the_id, 'quantity:', so_luong);
                
                if (!bien_the_id || !so_luong || so_luong <= 0 || isNaN(bien_the_id) || isNaN(so_luong)) {
                    console.log('❌ Invalid variant_id or quantity:', { bien_the_id, so_luong });
                    continue; // Bỏ qua item không hợp lệ
                }

                // Tìm thông tin trong giỏ hàng
                const cartItem = fullCartItems.find(item => item.bien_the_san_pham_id == bien_the_id);
                if (!cartItem) {
                    console.log(`❌ Cart item not found for variant ${bien_the_id}`);
                    continue; // Bỏ qua nếu không tìm thấy trong giỏ hàng
                }

                console.log('✅ Found cart item:', cartItem.ten_san_pham);

                // Đảm bảo số lượng không vượt quá số lượng trong giỏ hàng
                const actualQuantity = Math.min(so_luong, cartItem.so_luong);

                // Kiểm tra khuyến mãi
                let finalPrice = cartItem.gia_ban;
                let discountPerItem = 0;
                
                try {
                    if (KhuyenMai && KhuyenMai.getActivePromotionForProduct) {
                        const promotion = await KhuyenMai.getActivePromotionForProduct(bien_the_id);
                        if (promotion) {
                            discountPerItem = Math.round(cartItem.gia_ban * (promotion.gia_tri_giam / 100));
                            finalPrice = cartItem.gia_ban - discountPerItem;
                        }
                    }
                } catch (error) {
                    console.log('Promotion calculation error:', error.message);
                }

                // Tính toán cho từng item
                const originalTotal = cartItem.gia_ban * actualQuantity;
                const discountTotal = discountPerItem * actualQuantity;
                const finalTotal = finalPrice * actualQuantity;

                console.log('💰 Price calculation:', {
                    originalTotal,
                    discountTotal,
                    finalTotal,
                    actualQuantity
                });

                totalOriginalAmount += originalTotal;
                totalDiscountAmount += discountTotal;
                totalFinalAmount += finalTotal;

                orderItems.push({
                    bien_the_san_pham_id: bien_the_id,
                    so_luong: actualQuantity,
                    gia_ban: cartItem.gia_ban,               // Giá gốc
                    gia_giam: discountPerItem,               // Giá giảm cho 1 sản phẩm
                    thanh_tien: finalTotal                   // Thành tiền sau giảm
                });

                console.log('✅ Added order item:', orderItems[orderItems.length - 1]);
            }

            // Kiểm tra có sản phẩm hợp lệ nào không
            if (orderItems.length === 0) {
                console.log('❌ No valid order items found!');
                console.log('📋 Summary:');
                console.log('- Original cart_items array length:', cartItemsArray.length);
                console.log('- Full cart items length:', fullCartItems.length);
                console.log('- Processed order items length:', orderItems.length);
                
                // Log chi tiết từng item trong cart_items để debug
                cartItemsArray.forEach((item, index) => {
                    console.log(`📦 Cart item ${index}:`, {
                        bien_the_id: item.bien_the_id,
                        so_luong: item.so_luong,
                        type_bien_the_id: typeof item.bien_the_id,
                        type_so_luong: typeof item.so_luong,
                        parsed_bien_the_id: parseInt(item.bien_the_id),
                        parsed_so_luong: parseInt(item.so_luong)
                    });
                });
                
                // Log chi tiết full cart để so sánh
                fullCartItems.forEach((item, index) => {
                    console.log(`🛒 Full cart item ${index}:`, {
                        bien_the_san_pham_id: item.bien_the_san_pham_id,
                        ten_san_pham: item.ten_san_pham,
                        so_luong: item.so_luong
                    });
                });
                
                return res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Không có sản phẩm hợp lệ để thanh toán'));
            }

            // Tính phí vận chuyển
            const freeShippingThreshold = 200000;
            const shippingFee = totalFinalAmount >= freeShippingThreshold ? 0 : 30000;

            // TODO: Xử lý mã giảm giá (nếu có)
            let couponDiscountAmount = 0;
            if (ma_giam_gia) {
                // Implement discount code logic here
                console.log('Discount code:', ma_giam_gia);
            }

            // Tổng tiền cuối cùng
            const grandTotal = totalFinalAmount - couponDiscountAmount + shippingFee;

            // Tạo mã đơn hàng
            const orderCode = DonHang.generateOrderCode();

            // Tạo đơn hàng với thông tin chính xác
            const orderId = await DonHang.create({
                ma_don_hang: orderCode,
                nguoi_dung_id: req.user.id,
                dia_chi_giao_hang_id: dia_chi_giao_hang_id,
                tong_tien: totalOriginalAmount,                    // Tổng tiền gốc (trước tất cả giảm giá)
                tien_giam_gia: totalDiscountAmount + couponDiscountAmount, // Tổng tiền giảm giá
                phi_van_chuyen: shippingFee,
                phuong_thuc_thanh_toan: phuong_thuc_thanh_toan,
                ghi_chu: ghi_chu || null
            });

            // Tạo chi tiết đơn hàng
            for (const item of orderItems) {
                await ChiTietDonHang.create({
                    don_hang_id: orderId,
                    bien_the_san_pham_id: item.bien_the_san_pham_id,
                    so_luong: item.so_luong,
                    gia_ban: item.gia_ban,
                    gia_giam: item.gia_giam
                });
            }

            // Xóa hoặc cập nhật giỏ hàng chỉ cho những sản phẩm đã thanh toán
            for (const selectedItem of cartItemsArray) {
                const bien_the_id = parseInt(selectedItem.bien_the_id);
                const so_luong = parseInt(selectedItem.so_luong);
                
                if (!bien_the_id || !so_luong || isNaN(bien_the_id) || isNaN(so_luong)) {
                    continue;
                }
                
                // Lấy thông tin item trong giỏ hàng
                const cartItem = await GioHang.checkItemExists(req.user.id, bien_the_id);
                if (cartItem) {
                    const actualQuantity = Math.min(so_luong, cartItem.so_luong);
                    
                    if (actualQuantity >= cartItem.so_luong) {
                        // Xóa hoàn toàn nếu thanh toán hết số lượng
                        await GioHang.removeFromCart(req.user.id, bien_the_id);
                    } else {
                        // Giảm số lượng nếu chỉ thanh toán một phần
                        const newQuantity = cartItem.so_luong - actualQuantity;
                        await GioHang.updateQuantity(req.user.id, bien_the_id, newQuantity);
                    }
                }
            }

            // Xóa địa chỉ đã chọn khỏi session
            delete req.session.selectedAddressId;

            // Chuyển hướng theo phương thức thanh toán
            if (phuong_thuc_thanh_toan === 'cod') {
                res.redirect(`/khach_hang/thanh_toan/thanh_cong?order_id=${orderId}&order_code=${orderCode}`);
            } else if (phuong_thuc_thanh_toan === 'vnpay') {
                res.redirect(`/khach_hang/thanh_toan/vnpay?order_id=${orderId}`);
            } else if (phuong_thuc_thanh_toan === 'momo') {
                res.redirect(`/khach_hang/thanh_toan/momo?order_id=${orderId}`);
            } else if (phuong_thuc_thanh_toan === 'bank') {
                res.redirect(`/khach_hang/thanh_toan/bank?order_id=${orderId}`);
            } else {
                res.redirect(`/khach_hang/thanh_toan/thanh_cong?order_id=${orderId}&order_code=${orderCode}`);
            }

        } catch (error) {
            console.error('Error processing order:', error);
            res.redirect('/khach_hang/thanh_toan?error=' + encodeURIComponent('Đã xảy ra lỗi khi đặt hàng. Vui lòng thử lại'));
        }
    }

    // Trang đặt hàng thành công
    async orderSuccess(req, res) {
        try {
            const { order_id, order_code } = req.query;

            if (!order_id) {
                return res.redirect('/khach_hang/don_hang');
            }

            // Lấy thông tin đơn hàng
            const order = await DonHang.getByIdAndUser(order_id, req.user.id);
            if (!order) {
                return res.redirect('/khach_hang/don_hang?error=' + encodeURIComponent('Không tìm thấy đơn hàng'));
            }

            // Lấy chi tiết đơn hàng
            const orderDetails = await ChiTietDonHang.getByOrderId(order_id);

            res.render('khach_hang/thanh_toan/success', {
                title: 'Đặt hàng thành công',
                layout: 'layouts/khach_hang_dashboard',
                order,
                orderDetails,
                user: req.user
            });
        } catch (error) {
            console.error('Error loading order success:', error);
            res.redirect('/khach_hang/don_hang?error=' + encodeURIComponent('Lỗi khi tải thông tin đơn hàng'));
        }
    }

    // API thay đổi địa chỉ trong checkout
    async changeCheckoutAddress(req, res) {
        try {
            const { address_id } = req.body;
            
            // Kiểm tra địa chỉ thuộc về user
            const address = await DiaChi.getById(address_id);
            if (!address || address.nguoi_dung_id !== req.user.id) {
                return res.json({ success: false, message: 'Địa chỉ không hợp lệ' });
            }

            // Lưu vào session
            req.session.selectedAddressId = address_id;

            res.json({ 
                success: true, 
                message: 'Đã thay đổi địa chỉ giao hàng',
                address: address
            });
        } catch (error) {
            console.error('Error changing checkout address:', error);
            res.json({ success: false, message: 'Đã xảy ra lỗi khi thay đổi địa chỉ' });
        }
    }
}

module.exports = new KhachHangThanhToanController();