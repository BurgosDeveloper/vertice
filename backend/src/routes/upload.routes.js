import { Router } from 'express';
import { uploadImage, uploadVideo } from '../controllers/upload.controller.js';
import { uploadSingle } from '../middlewares/upload.middleware.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/image', protect, authorize('ADMIN'), uploadSingle, uploadImage);
router.post('/video', protect, authorize('ADMIN'), uploadSingle, uploadVideo);

export default router;
