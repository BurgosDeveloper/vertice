import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email({ message: 'Formato de correo electrónico inválido.' }),
  password: z.string().min(8, { message: 'La contraseña debe tener al menos 8 caracteres.' }),
  role: z.enum(['CLIENT', 'ADMIN', 'KITCHEN']).default('CLIENT'),
  fullName: z.string().min(2, { message: 'El nombre completo debe tener al menos 2 caracteres.' }),
  phone: z.string().optional(),
  age: z.number().int().positive().optional(),
  weight: z.number().positive().optional(),
  height: z.number().positive().optional(),
  additionalDetails: z.object({
    fitnessGoals: z.array(z.string()).optional()
  }).optional()
});

export const loginSchema = z.object({
  email: z.string().email({ message: 'Formato de correo electrónico inválido.' }),
  password: z.string().min(1, { message: 'La contraseña es requerida.' })
});
