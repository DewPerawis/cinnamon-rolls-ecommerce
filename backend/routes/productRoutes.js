const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.get('/options', productController.getAllOptions);
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);
router.post('/', requireAdmin, productController.createProduct);
router.put('/:id', requireAdmin, productController.updateProductById);
router.delete('/:id', requireAdmin, productController.deleteProductById);

module.exports = router;
