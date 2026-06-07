import { Router } from 'express';
import { createFood, getFoods, getFoodById, updateFood, deleteFood } from '../controllers/food.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { foodSchema } from '../validators/food.validator.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// CRUD operations on Foods
router.post('/', protect, authorize('ADMIN'), validate(foodSchema), createFood);
router.get('/', protect, getFoods);
router.get('/:id', protect, getFoodById);
router.put('/:id', protect, authorize('ADMIN'), validate(foodSchema), updateFood);
router.delete('/:id', protect, authorize('ADMIN'), deleteFood);

export default router;
