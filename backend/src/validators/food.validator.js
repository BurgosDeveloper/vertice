import { z } from 'zod';

export const foodSchema = z.object({
  name: z.string().min(3, { message: 'El nombre debe tener al menos 3 caracteres.' }),
  recipe: z.string().min(5, { message: 'La receta debe tener al menos 5 caracteres.' }),
  ingredients: z.array(z.string().min(1)).min(1, { message: 'Debe proporcionar al menos un ingrediente.' }),
  description: z.string().min(5, { message: 'La descripción debe tener al menos 5 caracteres.' }),
  advantages: z.array(z.string().min(1)).min(1, { message: 'Debe proporcionar al menos una ventaja.' }),
  price: z.number().positive({ message: 'El precio debe ser un número positivo.' }),
  isAvailable: z.boolean().optional().default(true),
  category: z.string().min(3, { message: 'La categoría es obligatoria y debe tener al menos 3 caracteres.' }),
  imageUrl: z.string().optional().default('')
});
