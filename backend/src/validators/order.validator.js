import { z } from 'zod';

export const orderSchema = z.object({
  type: z.enum(['FOOD', 'SHOP_PRODUCT'], { message: 'El tipo debe ser FOOD o SHOP_PRODUCT.' }),
  delivery: z.enum(['DELIVERY', 'DINE_IN'], { message: 'La entrega debe ser DELIVERY o DINE_IN.' }),
  paymentMethod: z.string().min(1, { message: 'El método de pago es obligatorio.' }),
  items: z.array(
    z.object({
      id: z.string().uuid({ message: 'El ID del ítem debe ser un UUID válido.' }),
      quantity: z.number().int().min(1, { message: 'La cantidad debe ser al menos 1.' })
    })
  ).min(1, { message: 'Debe proporcionar al menos un ítem.' })
});
