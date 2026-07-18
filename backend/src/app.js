import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes.js';
import workoutRoutes from './routes/workout.routes.js';
import routineRoutes from './routes/routine.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import foodRoutes from './routes/food.routes.js';
import productRoutes from './routes/product.routes.js';
import orderRoutes from './routes/order.routes.js';
import visualProgressRoutes from './routes/visualProgress.routes.js';
import { RealTimeEvents } from './services/eventEmitter.service.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/auth', authRoutes);
app.use('/workouts', workoutRoutes);
app.use('/routines', routineRoutes);
app.use('/upload', uploadRoutes);
app.use('/foods', foodRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/progress', visualProgressRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// ── Endpoints de Prueba para WebSockets (Solo Desarrollo) ──
app.post('/test/emit-admin-event', (req, res) => {
  try {
    const testEvent = {
      id: `evt_${Date.now()}`,
      type: req.body.type || 'FOOD_ORDER',
      description: req.body.description || 'Pedido de prueba desde endpoint de desarrollo',
      amount: req.body.amount || 29.99,
      status: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString()
    };
    RealTimeEvents.notifyAdminOfNewEvent(testEvent);
    res.status(200).json({ status: 'success', message: 'Evento emitido a ADMIN_ROOM', data: testEvent });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

app.post('/test/emit-kitchen-order', (req, res) => {
  try {
    const testOrder = {
      id: `ord_${Date.now()}`,
      clientName: req.body.clientName || 'Carlos Pérez',
      clientEmail: req.body.clientEmail || 'carlos@test.com',
      items: req.body.items || [
        { name: 'Pechuga a la plancha', quantity: 2, price: 12.50 },
        { name: 'Batido proteico', quantity: 1, price: 8.00 }
      ],
      delivery: req.body.delivery || 'DINE_IN',
      total: req.body.total || 33.00,
      status: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString()
    };
    RealTimeEvents.notifyKitchenNewOrder(testOrder);
    RealTimeEvents.notifyAdminOfNewEvent({
      id: testOrder.id,
      type: 'FOOD_ORDER',
      description: `Pedido de comida de ${testOrder.clientName} (${testOrder.delivery})`,
      amount: testOrder.total,
      status: 'PENDING_PAYMENT',
      createdAt: testOrder.createdAt
    });
    res.status(200).json({ status: 'success', message: 'Orden emitida a KITCHEN_ROOM y ADMIN_ROOM', data: testOrder });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Generic 404 handler
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Endpoint no encontrado.' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ status: 'error', message: 'Error interno del servidor.' });
});

export default app;
