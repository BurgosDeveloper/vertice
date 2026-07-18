import { z } from 'zod';

export const createRoutineSchema = z.object({
  name: z.string().min(3, { message: 'El nombre de la rutina debe tener al menos 3 caracteres.' }),
  description: z.string().optional(),
  isTemplate: z.boolean().default(false),
  clientId: z.string().uuid().optional().nullable()
});

export const assignRoutineSchema = z.object({
  templateRoutineId: z.string().uuid({ message: 'ID de plantilla inválido.' }),
  clientId: z.string().uuid({ message: 'ID de cliente inválido.' })
});

export const addWorkoutToRoutineSchema = z.object({
  workoutId: z.string().uuid({ message: 'ID de ejercicio inválido.' }),
  dayOfWeek: z.number().int().min(1).max(7, { message: 'El día de la semana debe ser entre 1 (Lunes) y 7 (Domingo).' }),
  sets: z.number().int().positive({ message: 'El número de series debe ser positivo.' }).default(4),
  reps: z.string().min(1, { message: 'Las repeticiones son obligatorias.' }).default('12')
});

export const updateWorkoutInRoutineSchema = z.object({
  dayOfWeek: z.number().int().min(1).max(7).optional(),
  sets: z.number().int().positive().optional(),
  reps: z.string().min(1).optional()
});

export const logWorkoutSchema = z.object({
  workoutId: z.string().uuid({ message: 'ID de ejercicio inválido.' }),
  sets: z.number().int().positive({ message: 'Las series completadas deben ser un número positivo.' }),
  reps: z.number().int().positive({ message: 'Las repeticiones completadas deben ser un número positivo.' }),
  weight: z.number().nonnegative({ message: 'El peso levantado no puede ser negativo.' }).default(0)
});

export const addMealToRoutineSchema = z.object({
  foodId: z.string().uuid({ message: 'ID de comida inválido.' }),
  mealTime: z.enum(['Desayuno', 'Almuerzo', 'Cena', 'Snacks'], { message: 'Horario de comida inválido.' }),
  dayOfWeek: z.number().int().min(1).max(7).optional().default(1)
});
