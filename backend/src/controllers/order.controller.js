import prisma from '../config/db.js';
import { RealTimeEvents } from '../services/eventEmitter.service.js';

export const createOrder = async (req, res) => {
  const userId = req.user.id;
  const { type, delivery, paymentMethod, items } = req.body;
  try {
    const order = await prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const orderItemsData = [];

      if (type === 'SHOP_PRODUCT') {
        for (const item of items) {
          const product = await tx.product.findUnique({ where: { id: item.id } });
          if (!product) {
            throw new Error(`Producto con ID ${item.id} no encontrado.`);
          }
          if (product.stock < item.quantity) {
            throw new Error(`Stock insuficiente para "${product.name}". Disponible: ${product.stock}, solicitado: ${item.quantity}.`);
          }
          totalAmount += product.price * item.quantity;
          orderItemsData.push({
            productId: item.id,
            quantity: item.quantity,
            price: product.price
          });
        }
      } else {
        // FOOD
        for (const item of items) {
          const food = await tx.food.findUnique({ where: { id: item.id } });
          if (!food) {
            throw new Error(`Comida con ID ${item.id} no encontrada.`);
          }
          if (!food.isAvailable) {
            throw new Error(`La comida "${food.name}" no está disponible actualmente.`);
          }
          totalAmount += food.price * item.quantity;
          orderItemsData.push({
            foodId: item.id,
            quantity: item.quantity,
            price: food.price
          });
        }
      }

      const newOrder = await tx.order.create({
        data: {
          userId,
          type,
          delivery,
          paymentMethod,
          total: totalAmount,
          status: 'PENDING_PAYMENT',
          items: {
            create: orderItemsData
          }
        },
        include: {
          user: {
            include: { profile: true }
          },
          items: {
            include: {
              food: true,
              product: true
            }
          }
        }
      });

      return newOrder;
    });

    // Notify admin of the new order event
    RealTimeEvents.notifyAdminOfNewEvent({
      id: order.id,
      type: type === 'FOOD' ? 'FOOD_ORDER' : 'SHOP_ORDER',
      description: `Nuevo pedido de ${type === 'FOOD' ? 'comida' : 'tienda'} (${delivery})`,
      amount: order.total,
      status: order.status,
      createdAt: order.createdAt
    });

    return res.status(201).json({ status: 'success', data: order });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(400).json({ status: 'error', message: error.message || 'Error interno al crear el pedido.' });
  }
};

export const approveOrder = async (req, res) => {
  const { id } = req.params;
  try {
    // Find the order first (outside the serializable transaction for the initial check)
    const existingOrder = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            food: true,
            product: true
          }
        },
        user: {
          include: { profile: true }
        }
      }
    });

    if (!existingOrder) {
      return res.status(404).json({ status: 'error', message: 'Pedido no encontrado.' });
    }
    if (existingOrder.status !== 'PENDING_PAYMENT') {
      return res.status(400).json({ status: 'error', message: `El pedido no se puede aprobar porque su estado actual es "${existingOrder.status}".` });
    }

    // Serializable transaction for stock decrement (prevents race conditions)
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Decrement stock for product items
      for (const item of existingOrder.items) {
        if (item.productId) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (product.stock < item.quantity) {
            throw new Error(`Stock insuficiente para "${product.name}". Disponible: ${product.stock}, solicitado: ${item.quantity}.`);
          }
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } }
          });
        }
      }

      // Determine new status
      const newStatus = existingOrder.type === 'FOOD' ? 'PREPARING' : 'PAID';

      const updated = await tx.order.update({
        where: { id },
        data: { status: newStatus },
        include: {
          items: {
            include: {
              food: true,
              product: true
            }
          },
          user: {
            include: { profile: true }
          }
        }
      });

      return updated;
    }, { isolationLevel: 'Serializable' });

    // Real-time notifications after successful transaction
    if (updatedOrder.type === 'FOOD') {
      const clientName = updatedOrder.user?.profile
        ? `${updatedOrder.user.profile.firstName} ${updatedOrder.user.profile.lastName}`
        : updatedOrder.user?.email || 'Cliente';

      RealTimeEvents.notifyKitchenNewOrder({
        id: updatedOrder.id,
        clientName,
        items: updatedOrder.items.map((item) => ({
          name: item.food?.name || item.product?.name || 'Ítem',
          quantity: item.quantity,
          price: item.price
        })),
        delivery: updatedOrder.delivery,
        total: updatedOrder.total
      });
    }

    RealTimeEvents.notifyClientEventUpdate(updatedOrder.userId, {
      orderId: updatedOrder.id,
      newStatus: updatedOrder.status,
      message: `Tu pedido ha sido ${updatedOrder.status === 'PREPARING' ? 'aprobado y se está preparando' : 'aprobado y pagado'}.`
    });

    RealTimeEvents.notifyAdminEventUpdated({
      orderId: updatedOrder.id,
      newStatus: updatedOrder.status
    });

    return res.status(200).json({ status: 'success', data: updatedOrder });
  } catch (error) {
    console.error('Error approving order:', error);
    return res.status(400).json({ status: 'error', message: error.message || 'Error interno al aprobar el pedido.' });
  }
};

export const cancelOrder = async (req, res) => {
  const { id } = req.params;
  const { user } = req;
  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          include: { profile: true }
        }
      }
    });

    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Pedido no encontrado.' });
    }

    // CLIENT can only cancel their own orders
    if (user.role === 'CLIENT' && order.userId !== user.id) {
      return res.status(403).json({ status: 'error', message: 'No tienes permiso para cancelar este pedido.' });
    }

    if (order.status !== 'PENDING_PAYMENT') {
      return res.status(400).json({ status: 'error', message: `El pedido no se puede cancelar porque su estado actual es "${order.status}".` });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: {
        items: {
          include: {
            food: true,
            product: true
          }
        },
        user: {
          include: { profile: true }
        }
      }
    });

    RealTimeEvents.notifyClientEventUpdate(updatedOrder.userId, {
      orderId: updatedOrder.id,
      newStatus: 'CANCELLED',
      message: 'Tu pedido ha sido cancelado.'
    });

    RealTimeEvents.notifyAdminEventUpdated({
      orderId: updatedOrder.id,
      newStatus: 'CANCELLED'
    });

    return res.status(200).json({ status: 'success', data: updatedOrder });
  } catch (error) {
    console.error('Error cancelling order:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al cancelar el pedido.' });
  }
};

export const getOrders = async (req, res) => {
  try {
    const whereClause = req.user.role === 'CLIENT' ? { userId: req.user.id } : {};

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        items: {
          include: {
            food: true,
            product: true
          }
        },
        user: {
          include: { profile: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.status(200).json({ status: 'success', data: orders });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener los pedidos.' });
  }
};
