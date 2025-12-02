/**
 * JavaScript cho trang quản lý đơn hàng của nhân viên
 * File: public/js/nhan-vien-don-hang.js
 */

class OrderManagement {
    constructor() {
        this.initEventListeners();
    }

    initEventListeners() {
        // Xử lý form cập nhật trạng thái
        this.bindStatusUpdateButtons();
        
        // Xử lý modal xác nhận
        this.bindConfirmModal();
    }

    bindStatusUpdateButtons() {
        // Tìm tất cả button cập nhật trạng thái
        const statusButtons = document.querySelectorAll('.btn-update-status');
        
        statusButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                
                const orderId = button.dataset.orderId;
                const newStatus = button.dataset.newStatus;
                const orderCode = button.dataset.orderCode;
                
                this.showConfirmModal(orderId, newStatus, orderCode);
            });
        });
    }

    bindConfirmModal() {
        // Xử lý button xác nhận trong modal
        const confirmBtn = document.getElementById('confirm-update-btn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                this.executeStatusUpdate();
            });
        }
    }

    showConfirmModal(orderId, newStatus, orderCode) {
        const modal = document.getElementById('confirmModal');
        const modalTitle = document.getElementById('confirmModalTitle');
        const modalBody = document.getElementById('confirmModalBody');
        const cancelReasonDiv = document.getElementById('cancelReasonDiv');
        
        // Lưu thông tin vào modal
        modal.dataset.orderId = orderId;
        modal.dataset.newStatus = newStatus;
        
        // Cập nhật nội dung modal theo trạng thái
        const statusTexts = {
            '2': 'xác nhận',
            '3': 'chuyển sang đang giao hàng',
            '4': 'hoàn thành',
            '5': 'hủy'
        };
        
        const statusText = statusTexts[newStatus] || 'cập nhật';
        modalTitle.textContent = `Xác nhận ${statusText} đơn hàng`;
        
        // Nội dung modal
        if (newStatus === '2') {
            modalBody.innerHTML = `
                <p>Bạn có chắc chắn muốn <strong>xác nhận</strong> đơn hàng <strong>#${orderCode}</strong>?</p>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i>
                    Hệ thống sẽ tự động trừ số lượng sản phẩm từ kho khi xác nhận.
                </div>
            `;
            cancelReasonDiv.style.display = 'none';
        } else if (newStatus === '4') {
            modalBody.innerHTML = `
                <p>Bạn có chắc chắn đơn hàng <strong>#${orderCode}</strong> đã được <strong>hoàn thành</strong>?</p>
                <div class="alert alert-success">
                    <i class="fas fa-check-circle"></i>
                    Trạng thái thanh toán sẽ được cập nhật thành "Đã thanh toán".
                </div>
            `;
            cancelReasonDiv.style.display = 'none';
        } else if (newStatus === '5') {
            modalBody.innerHTML = `
                <p>Bạn có chắc chắn muốn <strong>hủy</strong> đơn hàng <strong>#${orderCode}</strong>?</p>
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    Nếu đơn hàng đã được xác nhận, hệ thống sẽ tự động hoàn lại số lượng vào kho.
                </div>
            `;
            cancelReasonDiv.style.display = 'block';
        } else {
            modalBody.innerHTML = `
                <p>Bạn có chắc chắn muốn ${statusText} đơn hàng <strong>#${orderCode}</strong>?</p>
            `;
            cancelReasonDiv.style.display = 'none';
        }
        
        // Hiển thị modal
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }

    async executeStatusUpdate() {
        const modal = document.getElementById('confirmModal');
        const orderId = modal.dataset.orderId;
        const newStatus = modal.dataset.newStatus;
        const cancelReason = document.getElementById('cancelReason').value;
        
        // Validate lý do hủy nếu cần
        if (newStatus === '5' && !cancelReason.trim()) {
            this.showAlert('Vui lòng nhập lý do hủy đơn hàng', 'warning');
            return;
        }
        
        // Hiển thị loading
        this.setButtonLoading(true);
        
        try {
            const response = await fetch(`/nhan_vien/don_hang/${orderId}/cap_nhat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({
                    trang_thai_don_hang: parseInt(newStatus),
                    ly_do_huy: newStatus === '5' ? cancelReason : null
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showAlert('Cập nhật trạng thái đơn hàng thành công!', 'success');
                
                // Đóng modal
                const bsModal = bootstrap.Modal.getInstance(modal);
                bsModal.hide();
                
                // Reload trang sau 1.5s
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
                
            } else {
                this.showAlert(data.message || 'Có lỗi xảy ra khi cập nhật đơn hàng', 'danger');
            }
            
        } catch (error) {
            console.error('Error updating order status:', error);
            this.showAlert('Có lỗi xảy ra khi kết nối server', 'danger');
        } finally {
            this.setButtonLoading(false);
        }
    }

    setButtonLoading(isLoading) {
        const confirmBtn = document.getElementById('confirm-update-btn');
        if (isLoading) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xử lý...';
        } else {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = 'Xác nhận';
        }
    }

    showAlert(message, type = 'info') {
        // Tạo alert element
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
        alertDiv.innerHTML = `
            <i class="fas fa-${this.getAlertIcon(type)}"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        // Thêm vào đầu container
        const container = document.querySelector('.container-fluid') || document.body;
        container.insertBefore(alertDiv, container.firstChild);
        
        // Tự động ẩn sau 5s
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    getAlertIcon(type) {
        const icons = {
            'success': 'check-circle',
            'danger': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
}

// Khởi tạo khi DOM ready
document.addEventListener('DOMContentLoaded', () => {
    new OrderManagement();
});

// Export cho module nếu cần
if (typeof module !== 'undefined' && module.exports) {
    module.exports = OrderManagement;
}
