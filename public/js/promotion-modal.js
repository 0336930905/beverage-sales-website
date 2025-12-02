// Product Selection Modal JavaScript for Promotion Management
// Quản lý modal chọn sản phẩm cho khuyến mãi

class PromotionProductModal {
    constructor() {
        this.selectedProducts = new Map();
        this.allProducts = [];
        this.isEditMode = false;
        this.modalElement = null;
        this.init();
    }

    init() {
        console.log('🚀 Initializing Promotion Product Modal...');
        
        // Kiểm tra mode (thêm mới hay chỉnh sửa)
        this.isEditMode = window.location.pathname.includes('chinh_sua');
        console.log('📝 Mode:', this.isEditMode ? 'Edit' : 'Add');
        
        // Setup modal element
        this.modalElement = document.getElementById('productSelectionModal');
        if (!this.modalElement) {
            console.warn('⚠️ Product selection modal not found');
            return;
        }
        
        // Load existing data if in edit mode
        this.loadExistingSelection();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Load categories
        this.loadCategories();
        
        // Setup search
        this.setupSearch();
        
        // Initial display update
        this.updateSelectedProductsDisplay();
        
        console.log('✅ Modal initialization complete');
    }

    loadExistingSelection() {
        // Load from server-side data
        if (window.promotionData && Array.isArray(window.promotionData)) {
            console.log('📦 Loading existing products from promotionData:', window.promotionData.length);
            window.promotionData.forEach(product => {
                const productData = {
                    id: product.bien_the_san_pham_id,
                    name: product.ten_san_pham || 'N/A',
                    sku: product.ma_sku || 'N/A',
                    price: parseInt(product.gia_ban || 0),
                    image: product.hinh_anh_chinh || '',
                    category: product.ten_danh_muc || '',
                    stock: parseInt(product.so_luong_ton_kho || 0)
                };
                
                this.selectedProducts.set(productData.id, productData);
                
                // Check corresponding checkbox in modal
                const checkbox = document.getElementById(`modal_product_${productData.id}`);
                if (checkbox) {
                    checkbox.checked = true;
                }
            });
            console.log('✅ Loaded existing products:', this.selectedProducts.size);
        } else if (window.existingPromotionProducts && Array.isArray(window.existingPromotionProducts)) {
            console.log('📦 Loading existing products from existingPromotionProducts:', window.existingPromotionProducts.length);
            window.existingPromotionProducts.forEach(product => {
                this.selectedProducts.set(product.id, product);
                
                // Check corresponding checkbox in modal
                const checkbox = document.getElementById(`modal_product_${product.id}`);
                if (checkbox) {
                    checkbox.checked = true;
                }
            });
            console.log('✅ Loaded existing products:', this.selectedProducts.size);
        }
    }

    setupEventListeners() {
        // Modal events
        if (this.modalElement) {
            this.modalElement.addEventListener('shown.bs.modal', () => {
                console.log('📂 Modal opened');
                this.onModalOpened();
            });
            
            this.modalElement.addEventListener('hidden.bs.modal', () => {
                console.log('📪 Modal closed');
                this.onModalClosed();
            });
        }

        // Checkbox change events
        document.addEventListener('change', (e) => {
            if (e.target.classList.contains('modal-product-checkbox')) {
                this.updateModalCount();
            }
        });
    }

    onModalOpened() {
        // Focus search input
        const searchInput = document.getElementById('modalSearchProduct');
        if (searchInput) {
            setTimeout(() => searchInput.focus(), 100);
        }
        
        // Update modal count
        this.updateModalCount();
    }

    onModalClosed() {
        // Reset search
        const searchInput = document.getElementById('modalSearchProduct');
        const categoryFilter = document.getElementById('modalCategoryFilter');
        
        if (searchInput) searchInput.value = '';
        if (categoryFilter) categoryFilter.value = '';
        
        // Show all products
        document.querySelectorAll('.modal-product-item').forEach(item => {
            item.style.display = 'block';
        });
    }

    loadCategories() {
        const categories = new Set();
        const categoryFilter = document.getElementById('modalCategoryFilter');
        
        if (!categoryFilter) return;
        
        document.querySelectorAll('.modal-product-item').forEach(item => {
            const category = item.dataset.category;
            if (category && category.trim() !== '') {
                categories.add(category);
            }
        });
        
        console.log('📂 Found categories:', [...categories]);
        
        // Clear existing options (except first one)
        while (categoryFilter.children.length > 1) {
            categoryFilter.removeChild(categoryFilter.lastChild);
        }
        
        // Add categories
        const sortedCategories = [...categories].sort();
        sortedCategories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
    }

    setupSearch() {
        const searchInput = document.getElementById('modalSearchProduct');
        const categoryFilter = document.getElementById('modalCategoryFilter');
        
        if (!searchInput || !categoryFilter) return;
        
        let searchTimeout;
        
        const filterProducts = () => {
            const searchTerm = searchInput.value.toLowerCase().trim();
            const selectedCategory = categoryFilter.value;
            
            console.log('🔍 Filtering - Search:', searchTerm, 'Category:', selectedCategory);
            
            let visibleCount = 0;
            document.querySelectorAll('.modal-product-item').forEach(item => {
                const itemName = (item.dataset.name || '').toLowerCase();
                const itemCategory = item.dataset.category || '';
                
                const matchesSearch = !searchTerm || itemName.includes(searchTerm);
                const matchesCategory = !selectedCategory || itemCategory === selectedCategory;
                
                const shouldShow = matchesSearch && matchesCategory;
                item.style.display = shouldShow ? 'block' : 'none';
                
                if (shouldShow) visibleCount++;
            });
            
            console.log('👁️ Visible products:', visibleCount);
        };
        
        // Search with debounce
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(filterProducts, 300);
        });
        
        categoryFilter.addEventListener('change', filterProducts);
    }

    updateModalCount() {
        const checkedBoxes = document.querySelectorAll('.modal-product-checkbox:checked');
        const count = checkedBoxes.length;
        
        // Update badge in modal
        const selectedCountEl = document.getElementById('modalSelectedCount');
        const applyCountEl = document.getElementById('modalApplyCount');
        
        if (selectedCountEl) {
            selectedCountEl.textContent = `${count} sản phẩm được chọn`;
        }
        
        if (applyCountEl) {
            applyCountEl.textContent = count;
        }
        
        console.log('📊 Modal selection count:', count);
    }

    applySelection() {
        console.log('🎯 Applying product selection...');
        
        // Clear current selection
        this.selectedProducts.clear();
        
        // Get all checked products
        const checkedBoxes = document.querySelectorAll('.modal-product-checkbox:checked');
        console.log('✅ Checked products:', checkedBoxes.length);
        
        checkedBoxes.forEach(checkbox => {
            const productData = {
                id: checkbox.dataset.id,
                name: checkbox.dataset.name || 'N/A',
                sku: checkbox.dataset.sku || 'N/A',
                price: parseInt(checkbox.dataset.price || 0),
                image: checkbox.dataset.image || '',
                category: checkbox.dataset.category || '',
                stock: parseInt(checkbox.dataset.stock || 0)
            };
            
            this.selectedProducts.set(checkbox.dataset.id, productData);
            console.log('➕ Added product:', productData.name);
        });
        
        console.log('📦 Total selected products:', this.selectedProducts.size);
        
        // Update main form display
        this.updateSelectedProductsDisplay();
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(this.modalElement);
        if (modal) {
            modal.hide();
        }
        
        console.log('✅ Selection applied successfully');
    }

    updateSelectedProductsDisplay() {
        const container = document.getElementById('selectedProducts');
        const noProductsMessage = document.getElementById('noProductsMessage');
        const selectedCount = document.getElementById('selectedCount');
        
        if (!container) return;
        
        // Update count
        if (selectedCount) {
            selectedCount.textContent = `(${this.selectedProducts.size} sản phẩm được chọn)`;
        }
        
        if (this.selectedProducts.size === 0) {
            if (noProductsMessage) {
                noProductsMessage.style.display = 'block';
            }
            container.innerHTML = '<div id="noProductsMessage" class="text-muted text-center">Chưa có sản phẩm nào được chọn</div>';
            return;
        }
        
        if (noProductsMessage) {
            noProductsMessage.style.display = 'none';
        }
        
        let html = '<div class="row">';
        this.selectedProducts.forEach(product => {
            html += this.renderSelectedProduct(product);
        });
        html += '</div>';
        
        container.innerHTML = html;
        
        console.log('🖼️ Updated selected products display');
    }

    renderSelectedProduct(product) {
        // Create image HTML with proper path handling
        let imageHtml = '';
        if (product.image && product.image.trim() !== '') {
            // Handle different image path formats
            let imagePath = product.image;
            if (!imagePath.startsWith('/') && !imagePath.startsWith('http')) {
                imagePath = `/images/products/${imagePath}`;
            }
            
            imageHtml = `
                <img src="${imagePath}" 
                     alt="${product.name}" 
                     class="me-2 rounded border" 
                     style="width: 40px; height: 40px; object-fit: cover;"
                     onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                
            `;
        } else {
            imageHtml = `
                <div class="me-2 bg-light d-flex align-items-center justify-content-center rounded border" 
                     style="width: 40px; height: 40px;">
                    <i class="fas fa-image text-muted small"></i>
                </div>
            `;
        }
        
        return `
            <div class="col-md-6 col-lg-4 mb-2">
                <div class="card border">
                    <div class="card-body p-2">
                        <div class="d-flex align-items-center">
                            ${imageHtml}
                            <div class="flex-grow-1 min-w-0">
                                <h6 class="mb-1 small fw-bold text-truncate">${product.name}</h6>
                                <p class="mb-1 text-muted small">SKU: ${product.sku}</p>
                                <p class="mb-0 fw-bold text-primary small">${this.formatPrice(product.price)}</p>
                                ${product.category ? `<span class="badge bg-secondary small">${product.category}</span>` : ''}
                            </div>
                            <button type="button" class="btn btn-outline-danger btn-sm ms-2" onclick="promotionModal.removeProduct('${product.id}')">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        <input type="hidden" name="san_pham_ids" value="${product.id}">
                    </div>
                </div>
            </div>
        `;
    }

    removeProduct(productId) {
        console.log('🗑️ Removing product:', productId);
        
        this.selectedProducts.delete(productId);
        this.updateSelectedProductsDisplay();
        
        // Uncheck in modal if open
        const checkbox = document.getElementById(`modal_product_${productId}`);
        if (checkbox) {
            checkbox.checked = false;
        }
        
        this.updateModalCount();
    }

    clearAllSelected() {
        if (confirm('Bạn có chắc chắn muốn xóa tất cả sản phẩm đã chọn?')) {
            console.log('🧹 Clearing all selected products');
            
            this.selectedProducts.clear();
            this.updateSelectedProductsDisplay();
            
            // Uncheck all checkboxes in modal
            document.querySelectorAll('.modal-product-checkbox').forEach(checkbox => {
                checkbox.checked = false;
            });
            
            this.updateModalCount();
        }
    }

    selectAllVisible() {
        const visibleCheckboxes = document.querySelectorAll('.modal-product-item:not([style*="display: none"]) .modal-product-checkbox');
        console.log('✅ Selecting all visible products:', visibleCheckboxes.length);
        
        visibleCheckboxes.forEach(checkbox => {
            checkbox.checked = true;
        });
        
        this.updateModalCount();
    }

    deselectAllVisible() {
        const visibleCheckboxes = document.querySelectorAll('.modal-product-item:not([style*="display: none"]) .modal-product-checkbox');
        console.log('❌ Deselecting all visible products:', visibleCheckboxes.length);
        
        visibleCheckboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        
        this.updateModalCount();
    }

    formatPrice(price) {
        if (!price || isNaN(price)) return '0đ';
        return parseInt(price).toLocaleString('vi-VN') + 'đ';
    }
}

// Global instance
let promotionModal = null;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    promotionModal = new PromotionProductModal();
});

// Global functions for onclick handlers
function applyProductSelection() {
    if (promotionModal) {
        promotionModal.applySelection();
    }
}

function modalSelectAllVisible() {
    if (promotionModal) {
        promotionModal.selectAllVisible();
    }
}

function modalDeselectAllVisible() {
    if (promotionModal) {
        promotionModal.deselectAllVisible();
    }
}

function clearAllSelected() {
    if (promotionModal) {
        promotionModal.clearAllSelected();
    }
}
