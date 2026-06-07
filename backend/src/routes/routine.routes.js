import { Router } from 'express';
import {
  createRoutine,
  getRoutines,
  getRoutineById,
  updateRoutine,
  deleteRoutine,
  assignTemplateToClient,
  addWorkoutToRoutine,
  updateWorkoutInRoutine,
  removeWorkoutFromRoutine,
  logWorkoutCompletion,
  getProgressStats,
  addMealToRoutine,
  removeMealFromRoutine
} from '../controllers/routine.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createRoutineSchema,
  assignRoutineSchema,
  addWorkoutToRoutineSchema,
  updateWorkoutInRoutineSchema,
  logWorkoutSchema,
  addMealToRoutineSchema
} from '../validators/routine.validator.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// Routine CRUD (Admin only creates templates/custom routines, both can read)
router.post('/', protect, authorize('ADMIN'), validate(createRoutineSchema), createRoutine);
router.get('/', protect, getRoutines);
router.get('/:id', protect, getRoutineById);
router.put('/:id', protect, authorize('ADMIN'), validate(createRoutineSchema), updateRoutine);
router.delete('/:id', protect, authorize('ADMIN'), deleteRoutine);

// Special assignment route
router.post('/assign', protect, authorize('ADMIN'), validate(assignRoutineSchema), assignTemplateToClient);

// Log exercises/workouts completion (Client tracking)
router.post('/workouts/log', protect, validate(logWorkoutSchema), logWorkoutCompletion);

// User progress statistics
router.get('/progress/:userId', protect, getProgressStats);

// Customization of active routines (Accessible by admin and the client themselves)
router.post('/:id/workouts', protect, validate(addWorkoutToRoutineSchema), addWorkoutToRoutine);
router.put('/:id/workouts/:routineWorkoutId', protect, validate(updateWorkoutInRoutineSchema), updateWorkoutInRoutine);
router.delete('/:id/workouts/:routineWorkoutId', protect, removeWorkoutFromRoutine);

// Meal management for routines (Admin only)
router.post('/:id/meals', protect, authorize('ADMIN'), validate(addMealToRoutineSchema), addMealToRoutine);
router.delete('/:id/meals/:routineMealId', protect, authorize('ADMIN'), removeMealFromRoutine);

export default router;
