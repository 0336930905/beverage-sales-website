// Test file to verify material filter functionality
// This can be opened in browser console to debug

function testMaterialFilter() {
    console.log('=== Material Filter Debug ===');
    
    // Check if materials are loaded
    const materialButtons = document.querySelectorAll('.material-filter');
    console.log('Material filter buttons found:', materialButtons.length);
    
    materialButtons.forEach((button, index) => {
        console.log(`Button ${index + 1}:`, button.dataset.material, button.textContent.trim());
    });
    
    // Check product cards
    const productCards = document.querySelectorAll('.product-card');
    console.log('Product cards found:', productCards.length);
    
    // Check unit radios in each product
    productCards.forEach((card, index) => {
        const unitRadios = card.querySelectorAll('input[type="radio"][name^="unit_"]');
        console.log(`Product ${index + 1} has ${unitRadios.length} unit options`);
        
        unitRadios.forEach((radio, radioIndex) => {
            const label = radio.nextElementSibling;
            console.log(`  Unit ${radioIndex + 1}:`, label ? label.textContent.trim() : 'No label');
        });
    });
}

// Run test when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Wait a bit for everything to load
    setTimeout(testMaterialFilter, 1000);
});

// Manual test function
function testFilter(material) {
    console.log('Testing filter for material:', material);
    filterProductsByMaterial(material);
    
    // Count visible products
    const visibleCards = document.querySelectorAll('.product-card').length - 
                        document.querySelectorAll('.product-card[style*="display: none"]').length;
    console.log('Visible products after filter:', visibleCards);
}

// Export for manual testing
window.testMaterialFilter = testMaterialFilter;
window.testFilter = testFilter;
