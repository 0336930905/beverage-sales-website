/**
 * Script xử lý đăng xuất an toàn - xóa sạch mọi thông tin đã lưu
 * File: public/js/secure-logout.js
 */

class SecureLogout {
    constructor() {
        this.initLogoutHandlers();
        this.clearBrowserData();
    }

    initLogoutHandlers() {
        // Tìm tất cả các link/button đăng xuất
        const logoutLinks = document.querySelectorAll('a[href*="dang_xuat"], .logout-btn, [data-action="logout"]');
        
        logoutLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                this.handleLogout(e);
            });
        });
    }

    handleLogout(event) {
        // Xóa tất cả dữ liệu trong browser trước khi redirect
        this.clearAllStorageData();
        
        // Thêm confirm dialog để đảm bảo user thực sự muốn đăng xuất
        if (!confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            event.preventDefault();
            return false;
        }
        
        // Nếu user xác nhận, cho phép redirect đăng xuất
        console.log('🔐 Đang thực hiện đăng xuất an toàn...');
        
        // Delay nhỏ để đảm bảo cleanup hoàn tất
        setTimeout(() => {
            window.location.href = '/dang_xuat';
        }, 100);
        
        event.preventDefault();
        return false;
    }

    clearAllStorageData() {
        try {
            // Xóa localStorage
            localStorage.clear();
            
            // Xóa sessionStorage
            sessionStorage.clear();
            
            // Xóa các specific items có thể còn sót lại
            const itemsToRemove = [
                'user_session',
                'remember_email',
                'user_preferences',
                'cart_data',
                'form_data',
                'auth_token',
                'refresh_token'
            ];
            
            itemsToRemove.forEach(item => {
                localStorage.removeItem(item);
                sessionStorage.removeItem(item);
            });
            
            console.log('✅ Đã xóa sạch dữ liệu localStorage và sessionStorage');
            
        } catch (error) {
            console.error('❌ Lỗi khi xóa storage data:', error);
        }
    }

    clearBrowserData() {
        // Nếu trang được load với message logout_success, xóa dữ liệu
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('message') === 'logout_success') {
            this.clearAllStorageData();
            
            // Xóa URL parameters sau khi xử lý
            if (window.history && window.history.replaceState) {
                const cleanUrl = window.location.pathname;
                window.history.replaceState({}, document.title, cleanUrl);
            }
        }
    }

    // Method để xóa cookies thủ công (backup)
    clearCookies() {
        const cookies = document.cookie.split(";");
        
        for (let cookie of cookies) {
            const eqPos = cookie.indexOf("=");
            const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
            
            // Xóa cookie bằng cách set expired date
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${window.location.hostname}`;
        }
        
        console.log('🍪 Đã cố gắng xóa tất cả cookies');
    }
}

// Auto-initialize khi DOM ready
document.addEventListener('DOMContentLoaded', () => {
    new SecureLogout();
});

// Xử lý khi user đóng tab/window
window.addEventListener('beforeunload', () => {
    // Chỉ xóa sessionStorage, giữ lại localStorage cho trường hợp user quay lại
    // (trừ khi họ đã đăng xuất)
    const isLoggedOut = sessionStorage.getItem('logged_out') === 'true';
    if (isLoggedOut) {
        localStorage.clear();
    }
});

// Export class nếu cần sử dụng ở nơi khác
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SecureLogout;
}
