import { Router } from 'express';
import { createOrder, getOrders, approveOrder, cancelOrder } from '../controllers/order.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { orderSchema } from '../validators/order.validator.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// Order operations
router.post('/', protect, validate(orderSchema), createOrder);
router.get('/', protect, getOrders);
router.post('/:id/approve', protect, authorize('ADMIN'), approveOrder);
router.post('/:id/cancel', protect, cancelOrder);

export default router;
