// Test script to verify promotion functionality
// Run this in browser console after page loads

function testPromotionDisplay() {
    console.log('=== Testing Promotion Display ===');
    
    // Test 1: Check if products have promotion data
    const promotionBadges = document.querySelectorAll('.badge.bg-danger');
    console.log('Promotion badges found:', promotionBadges.length);
    
    promotionBadges.forEach((badge, index) => {
        console.log(`Badge ${index + 1}:`, badge.textContent.trim());
    });
    
    // Test 2: Check price display
    const priceContainers = document.querySelectorAll('.price-container');
    console.log('Price containers found:', priceContainers.length);
    
    priceContainers.forEach((container, index) => {
        const originalPrice = container.querySelector('.price-original');
        const discountedPrice = container.querySelector('.price-discounted');
        const savings = container.querySelector('.text-success');
        
        if (originalPrice && discountedPrice) {
            console.log(`Product ${index + 1} has promotion:`, {
                original: originalPrice.textContent.trim(),
                discounted: discountedPrice.textContent.trim(),
                savings: savings ? savings.textContent.trim() : 'No savings text'
            });
        } else {
            console.log(`Product ${index + 1} has regular price:`, container.textContent.trim());
        }
    });
    
    // Test 3: Check unit selection
    const unitRadios = document.querySelectorAll('input[name^="unit_"]');
    console.log('Unit radio buttons found:', unitRadios.length);
    
    unitRadios.forEach((radio, index) => {
        const hasPromotion = radio.dataset.hasPromotion === 'true';
        const originalPrice = radio.dataset.originalPrice;
        const discountPrice = radio.dataset.discountPrice;
        
        console.log(`Unit ${index + 1}:`, {
            hasPromotion,
            originalPrice,
            discountPrice,
            unit: radio.closest('.form-check').querySelector('.unit-name')?.textContent
        });
    });
    
    // Test 4: Test price update function
    const firstRadio = document.querySelector('input[name^="unit_"]');
    if (firstRadio) {
        console.log('Testing price update...');
        updateProductPrice(firstRadio);
    }
}

// Format price in VND
function formatVND(price) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        minimumFractionDigits: 0
    }).format(price);
}

// Test price formatting
function testPriceFormatting() {
    console.log('=== Testing Price Formatting ===');
    
    const testPrices = [15000, 25000, 100000, 250000, 1000000];
    
    testPrices.forEach(price => {
        console.log(`${price} -> ${formatVND(price)}`);
        console.log(`${price} -> ${price.toLocaleString('vi-VN')}₫`);
    });
}

// Export functions for manual testing
window.testPromotionDisplay = testPromotionDisplay;
window.testPriceFormatting = testPriceFormatting;
window.formatVND = formatVND;

// Auto-run tests after page loads
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        testPromotionDisplay();
        testPriceFormatting();
    }, 1000);
});
