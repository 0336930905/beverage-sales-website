// Main JavaScript file for the beverage website

// Global variables
let searchTimeout;
let isSearching = false;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeSearch();
    initializeToast();
    initializeModals();
    initializeAnimations();
});

// Search functionality
function initializeSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    const searchForm = document.getElementById('searchForm');

    if (searchInput && searchResults) {
        // Handle search input
        searchInput.addEventListener('input', function(e) {
            const query = e.target.value.trim();
            
            if (query.length < 2) {
                hideSearchResults();
                return;
            }

            // Clear previous timeout
            clearTimeout(searchTimeout);
            
            // Set new timeout for search
            searchTimeout = setTimeout(() => {
                performSearch(query);
            }, 300);
        });

        // Handle form submission
        if (searchForm) {
            searchForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const query = searchInput.value.trim();
                if (query) {
                    window.location.href = `/san-pham?q=${encodeURIComponent(query)}`;
                }
            });
        }

        // Hide results when clicking outside
        document.addEventListener('click', function(e) {
            if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
                hideSearchResults();
            }
        });
    }
}

// Perform search
function performSearch(query) {
    if (isSearching) return;
    
    isSearching = true;
    const searchResults = document.getElementById('searchResults');
    
    // Show loading
    searchResults.innerHTML = '<div class="p-3 text-center"><div class="loading-spinner"></div> Đang tìm kiếm...</div>';
    searchResults.style.display = 'block';

    // Make API call
    fetch(`/api/products/search?q=${encodeURIComponent(query)}&limit=5`)
        .then(response => response.json())
        .then(data => {
            displaySearchResults(data);
        })
        .catch(error => {
            console.error('Search error:', error);
            searchResults.innerHTML = '<div class="p-3 text-center text-danger">Có lỗi xảy ra khi tìm kiếm</div>';
        })
        .finally(() => {
            isSearching = false;
        });
}

// Display search results
function displaySearchResults(products) {
    const searchResults = document.getElementById('searchResults');
    
    if (!products || products.length === 0) {
        searchResults.innerHTML = '<div class="p-3 text-center text-muted">Không tìm thấy sản phẩm nào</div>';
        return;
    }

    let html = '<div class="list-group list-group-flush">';
    
    products.forEach(product => {
        const price = product.gia_ban ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.gia_ban) : 'Liên hệ';
        const image = product.main_image || '/img/default-product.jpg';
        
        html += `
            <a href="/san-pham/${product.id}" class="list-group-item list-group-item-action">
                <div class="d-flex align-items-center">
                    <img src="${image}" alt="${product.ten_san_pham}" class="me-3 rounded" style="width: 50px; height: 50px; object-fit: cover;">
                    <div class="flex-grow-1">
                        <h6 class="mb-1">${product.ten_san_pham}</h6>
                        <p class="mb-1 text-muted small">${product.ten_danh_muc || 'Chưa phân loại'}</p>
                        <small class="text-primary fw-bold">${price}</small>
                    </div>
                </div>
            </a>
        `;
    });
    
    html += '</div>';
    searchResults.innerHTML = html;
}

// Hide search results
function hideSearchResults() {
    const searchResults = document.getElementById('searchResults');
    if (searchResults) {
        searchResults.style.display = 'none';
    }
}

// Toast functionality
function initializeToast() {
    // Create toast if not exists
    if (!document.getElementById('liveToast')) {
        const toastContainer = document.querySelector('.toast-container');
        if (toastContainer) {
            toastContainer.innerHTML = `
                <div id="liveToast" class="toast" role="alert" aria-live="assertive" aria-atomic="true">
                    <div class="toast-header">
                        <i class="fas fa-info-circle text-primary me-2"></i>
                        <strong class="me-auto">Thông báo</strong>
                        <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
                    </div>
                    <div class="toast-body">
                        <!-- Toast message will be inserted here -->
                    </div>
                </div>
            `;
        }
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('liveToast');
    if (!toast) return;

    const toastBody = toast.querySelector('.toast-body');
    const toastHeader = toast.querySelector('.toast-header');
    
    toastBody.textContent = message;
    
    // Remove existing color classes
    toast.classList.remove('bg-success', 'bg-danger', 'bg-warning', 'bg-info', 'text-white');
    
    // Add color based on type
    switch (type) {
        case 'success':
            toast.classList.add('bg-success', 'text-white');
            toastHeader.innerHTML = '<i class="fas fa-check-circle text-white me-2"></i><strong class="me-auto text-white">Thành công</strong><button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>';
            break;
        case 'error':
            toast.classList.add('bg-danger', 'text-white');
            toastHeader.innerHTML = '<i class="fas fa-exclamation-circle text-white me-2"></i><strong class="me-auto text-white">Lỗi</strong><button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>';
            break;
        case 'warning':
            toast.classList.add('bg-warning', 'text-dark');
            toastHeader.innerHTML = '<i class="fas fa-exclamation-triangle text-dark me-2"></i><strong class="me-auto text-dark">Cảnh báo</strong><button type="button" class="btn-close" data-bs-dismiss="toast"></button>';
            break;
        default:
            toast.classList.add('bg-info', 'text-white');
            toastHeader.innerHTML = '<i class="fas fa-info-circle text-white me-2"></i><strong class="me-auto text-white">Thông báo</strong><button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>';
    }
    
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
}

// Initialize modals
function initializeModals() {
    // Newsletter modal
    const newsletterModal = document.getElementById('newsletterModal');
    if (newsletterModal) {
        const modal = new bootstrap.Modal(newsletterModal);
        
        // Show newsletter modal after 30 seconds (if not shown before)
        if (!localStorage.getItem('newsletter_shown')) {
            setTimeout(() => {
                modal.show();
                localStorage.setItem('newsletter_shown', 'true');
            }, 30000);
        }
        
        // Handle newsletter form
        const newsletterForm = document.getElementById('newsletterForm');
        if (newsletterForm) {
            newsletterForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const email = this.querySelector('input[type="email"]').value;
                
                // Simulate API call
                setTimeout(() => {
                    showToast('Đăng ký thành công! Cảm ơn bạn đã quan tâm.', 'success');
                    modal.hide();
                    this.reset();
                }, 1000);
            });
        }
    }
}

// Initialize animations
function initializeAnimations() {
    // Animate elements on scroll
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animationDelay = Math.random() * 0.5 + 's';
                entry.target.classList.add('animate-in');
            }
        });
    }, { threshold: 0.1 });

    // Observe all cards
    document.querySelectorAll('.category-card, .product-card, .promotion-card').forEach(card => {
        observer.observe(card);
    });
}

// Cart functionality
function loadCartCount() {
    const cartCount = document.getElementById('cartCount');
    if (!cartCount) return;

    fetch('/khach_hang/gio_hang/count')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                cartCount.textContent = data.count || 0;
                cartCount.style.display = data.count > 0 ? 'inline' : 'none';
            }
        })
        .catch(error => {
            console.error('Error loading cart count:', error);
        });
}

// Add to cart function
function addToCart(variantId, quantity = 1) {
    const btn = event.target;
    const originalText = btn.innerHTML;
    
    // Show loading
    btn.innerHTML = '<div class="loading-spinner"></div> Đang thêm...';
    btn.disabled = true;

    fetch('/khach_hang/gio_hang/add', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            bien_the_san_pham_id: variantId,
            so_luong: quantity
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Đã thêm vào giỏ hàng!', 'success');
            loadCartCount();
        } else {
            showToast(data.message || 'Có lỗi xảy ra', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Có lỗi xảy ra khi thêm vào giỏ hàng', 'error');
    })
    .finally(() => {
        // Restore button
        btn.innerHTML = originalText;
        btn.disabled = false;
    });
}

// Add to wishlist function
function addToWishlist(productId) {
    const btn = event.target;
    const originalText = btn.innerHTML;
    
    // Show loading
    btn.innerHTML = '<div class="loading-spinner"></div>';
    btn.disabled = true;

    fetch('/khach_hang/yeu_thich/add', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            san_pham_id: productId
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Đã thêm vào danh sách yêu thích!', 'success');
            btn.classList.add('btn-danger');
            btn.classList.remove('btn-outline-danger');
        } else {
            showToast(data.message || 'Có lỗi xảy ra', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Có lỗi xảy ra', 'error');
    })
    .finally(() => {
        // Restore button
        btn.innerHTML = originalText;
        btn.disabled = false;
    });
}

// Filter products by category
function filterByCategory(categoryId) {
    const productCards = document.querySelectorAll('.product-card');
    
    productCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        
        if (categoryId === 'all' || cardCategory === categoryId) {
            card.style.display = 'block';
            card.classList.add('animate-in');
        } else {
            card.style.display = 'none';
        }
    });
}

// Scroll to top function
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Add scroll to top button
window.addEventListener('scroll', function() {
    const scrollBtn = document.getElementById('scrollToTop');
    if (scrollBtn) {
        if (window.pageYOffset > 300) {
            scrollBtn.style.display = 'block';
        } else {
            scrollBtn.style.display = 'none';
        }
    }
});

// Utility functions
function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(price);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('vi-VN');
}

function truncateText(text, maxLength = 100) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// Export functions for global use
window.showToast = showToast;
window.addToCart = addToCart;
window.addToWishlist = addToWishlist;
window.filterByCategory = filterByCategory;
window.loadCartCount = loadCartCount;
window.scrollToTop = scrollToTop;