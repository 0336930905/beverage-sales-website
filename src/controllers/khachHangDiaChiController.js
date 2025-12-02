const DiaChi = require('../models/DiaChi');
const NguoiDung = require('../models/NguoiDung');

exports.list = async (req, res) => {
    try {
        // Lấy thông tin user đầy đủ
        const user = await NguoiDung.findById(req.user.id);
        const addresses = await DiaChi.getByUserId(req.user.id);
        
        // Thêm thông tin về việc có thể xóa địa chỉ không
        const addressesWithDeleteInfo = await Promise.all(
            addresses.map(async (address) => {
                const canDelete = await DiaChi.canDelete(address.id);
                const orderCount = await DiaChi.getOrderCount(address.id);
                return {
                    ...address,
                    canDelete,
                    orderCount
                };
            })
        );
        
        res.render('khach_hang/dia_chi/danh_sach', { 
            title: 'Địa chỉ giao hàng',
            layout: 'layouts/khach_hang_dashboard',
            addresses: addressesWithDeleteInfo, 
            user, 
            success: req.query.success, 
            error: req.query.error 
        });
    } catch (error) {
        console.error('Error loading addresses:', error);
        res.render('khach_hang/dia_chi/danh_sach', { 
            title: 'Địa chỉ giao hàng',
            layout: 'layouts/khach_hang_dashboard',
            addresses: [], 
            user: req.user, 
            error: 'Lỗi khi tải địa chỉ',
            success: null
        });
    }
};

exports.create = async (req, res) => {
    try {
        // Lấy thông tin user để log
        const user = await NguoiDung.findById(req.user.id);
        console.log('Creating address for user:', {
            id: user.id,
            ho_ten: user.ho_ten,
            so_dien_thoai: user.so_dien_thoai
        });
        
        // Tự động set địa chỉ đầu tiên làm mặc định
        const existingAddresses = await DiaChi.getByUserId(req.user.id);
        if (existingAddresses.length === 0) {
            req.body.la_dia_chi_mac_dinh = 1;
        }
        
        await DiaChi.create({ 
            ...req.body, 
            nguoi_dung_id: req.user.id 
        });
        
        res.redirect('/khach_hang/dia_chi?success=' + encodeURIComponent('Thêm địa chỉ thành công'));
    } catch (error) {
        console.error('Error creating address:', error);
        res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không thể thêm địa chỉ'));
    }
};

exports.editForm = async (req, res) => {
    try {
        const user = await NguoiDung.findById(req.user.id);
        const address = await DiaChi.getById(req.params.id);
        
        if (!address || address.nguoi_dung_id !== req.user.id) {
            return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không tìm thấy địa chỉ'));
        }
        
        res.render('khach_hang/dia_chi/sua', { 
            title: 'Sửa địa chỉ',
            layout: 'layouts/khach_hang_dashboard',
            address, 
            user 
        });
    } catch (error) {
        console.error('Error loading address for edit:', error);
        res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Lỗi khi tải địa chỉ'));
    }
};

exports.update = async (req, res) => {
    try {
        // Kiểm tra quyền sở hữu địa chỉ
        const address = await DiaChi.getById(req.params.id);
        if (!address || address.nguoi_dung_id !== req.user.id) {
            return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không có quyền sửa địa chỉ này'));
        }
        
        await DiaChi.update(req.params.id, req.body);
        res.redirect('/khach_hang/dia_chi?success=' + encodeURIComponent('Cập nhật địa chỉ thành công'));
    } catch (error) {
        console.error('Error updating address:', error);
        res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không thể cập nhật địa chỉ'));
    }
};

exports.delete = async (req, res) => {
    try {
        // Kiểm tra quyền sở hữu địa chỉ
        const address = await DiaChi.getById(req.params.id);
        if (!address || address.nguoi_dung_id !== req.user.id) {
            return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không có quyền xóa địa chỉ này'));
        }
        
        await DiaChi.delete(req.params.id);
        res.redirect('/khach_hang/dia_chi?success=' + encodeURIComponent('Đã xóa địa chỉ thành công'));
    } catch (error) {
        console.error('Error deleting address:', error);
        
        // Handle specific error for address in use
        if (error.code === 'ADDRESS_IN_USE') {
            return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent(error.message));
        }
        
        // Handle foreign key constraint error
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không thể xóa địa chỉ này vì đang được sử dụng bởi đơn hàng'));
        }
        
        res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không thể xóa địa chỉ'));
    }
};

exports.setDefault = async (req, res) => {
    try {
        // Kiểm tra quyền sở hữu địa chỉ
        const address = await DiaChi.getById(req.params.id);
        if (!address || address.nguoi_dung_id !== req.user.id) {
            return res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không có quyền thay đổi địa chỉ này'));
        }
        
        await DiaChi.setDefault(req.params.id);
        res.redirect('/khach_hang/dia_chi?success=' + encodeURIComponent('Đã đặt địa chỉ mặc định'));
    } catch (error) {
        console.error('Error setting default address:', error);
        res.redirect('/khach_hang/dia_chi?error=' + encodeURIComponent('Không thể đặt mặc định'));
    }
};