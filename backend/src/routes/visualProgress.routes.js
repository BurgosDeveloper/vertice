import { Router } from 'express';
import { createVisualProgress, getVisualProgress, deleteVisualProgress } from '../controllers/visualProgress.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/visual', protect, createVisualProgress);
router.get('/visual', protect, getVisualProgress);
router.delete('/visual/:id', protect, deleteVisualProgress);

export default router;
