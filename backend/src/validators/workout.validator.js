import { z } from 'zod';

export const workoutSchema = z.object({
  title: z.string().min(3, { message: 'El título debe tener al menos 3 caracteres.' }),
  description: z.string().min(5, { message: 'La descripción debe tener al menos 5 caracteres.' }),
  videoUrl: z.string().url({ message: 'Debe ser una URL válida para el video.' }),
  imageUrl: z.string().url({ message: 'Debe ser una URL válida para la imagen de portada.' }),
  advantages: z.array(z.string().min(1)).min(1, { message: 'Debe proporcionar al menos una ventaja.' }),
  targetMuscle: z.string().min(2, { message: 'El músculo objetivo debe tener al menos 2 caracteres.' })
});
