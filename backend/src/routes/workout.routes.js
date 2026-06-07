import { Router } from 'express';
import { createWorkout, getWorkouts, getWorkoutById, updateWorkout, deleteWorkout } from '../controllers/workout.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { workoutSchema } from '../validators/workout.validator.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// CRUD operations on Workouts
router.post('/', protect, authorize('ADMIN'), validate(workoutSchema), createWorkout);
router.get('/', protect, getWorkouts);
router.get('/:id', protect, getWorkoutById);
router.put('/:id', protect, authorize('ADMIN'), validate(workoutSchema), updateWorkout);
router.delete('/:id', protect, authorize('ADMIN'), deleteWorkout);

export default router;
