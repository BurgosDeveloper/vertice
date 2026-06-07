import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().min(3, { message: 'El nombre debe tener al menos 3 caracteres.' }),
  description: z.string().min(5, { message: 'La descripción debe tener al menos 5 caracteres.' }),
  price: z.number().positive({ message: 'El precio debe ser un número positivo.' }),
  stock: z.number().int().nonnegative({ message: 'El stock debe ser un entero no negativo.' }),
  imageUrl: z.string().url({ message: 'Debe ser una URL válida para la imagen.' })
});
