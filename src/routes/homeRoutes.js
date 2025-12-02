const express = require('express');
const router = express.Router();

console.log('Starting homeRoutes import...');

// Import home controller
let homeController;
try {
    homeController = require('../controllers/homeController');
    console.log('HomeController imported successfully');
} catch (error) {
    console.error('Failed to import homeController:', error);
    throw error;
}

console.log('HomeController object keys:', Object.keys(homeController));

// Validate controller functions
const requiredFunctions = ['showHomePage', 'getProductsByCategory', 'searchProducts', 'getProductDetail'];
for (const funcName of requiredFunctions) {
    if (typeof homeController[funcName] !== 'function') {
        throw new Error(`${funcName} is not a function in homeController`);
    }
}

console.log('All required functions validated successfully');

// Destructure functions from controller
const {
    showHomePage,
    getProductsByCategory,
    searchProducts,
    getProductDetail
} = homeController;

// Define routes
console.log('Defining routes...');

// Homepage route
router.get('/', showHomePage);

// API routes for products
router.get('/api/products/category/:categoryId', getProductsByCategory);
router.get('/api/products/search', searchProducts);
router.get('/api/products/:productId', getProductDetail);
router.get('/api/san-pham/:id', homeController.getProductDetail);

// Additional homepage routes (for different URL patterns)
router.get('/trang-chu', showHomePage);
router.get('/home', showHomePage);

console.log('HomeRoutes defined successfully');

module.exports = router;
