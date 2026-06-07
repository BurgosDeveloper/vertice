import { Router } from 'express';
import { register, login, getProfile, getClients, updateClient, deleteClient } from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/profile', protect, getProfile);
router.get('/clients', protect, authorize('ADMIN'), getClients);
router.put('/clients/:id', protect, authorize('ADMIN'), updateClient);
router.delete('/clients/:id', protect, authorize('ADMIN'), deleteClient);

export default router;
