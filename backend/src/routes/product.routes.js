import { Router } from 'express';
import { createProduct, getProducts, getProductById, updateProduct, deleteProduct } from '../controllers/product.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { productSchema } from '../validators/product.validator.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// CRUD operations on Products
router.post('/', protect, authorize('ADMIN'), validate(productSchema), createProduct);
router.get('/', protect, getProducts);
router.get('/:id', protect, getProductById);
router.put('/:id', protect, authorize('ADMIN'), validate(productSchema), updateProduct);
router.delete('/:id', protect, authorize('ADMIN'), deleteProduct);

export default router;
