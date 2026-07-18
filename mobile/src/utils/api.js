import { Platform, NativeModules } from 'react-native';

export const getApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 1. Intentar obtener el host del stack trace (muy fiable en desarrollo con Metro)
  try {
    const stack = new Error().stack || '';
    const match = stack.match(/https?:\/\/([^:/]+)(:\d+)?/);
    if (match) {
      const hostname = match[1];
      // Si el host es localhost o 127.0.0.1 y estamos en Android, usar 10.0.2.2 (emulador)
      if ((hostname === 'localhost' || hostname === '127.0.0.1') && Platform.OS === 'android') {
        return 'http://10.0.2.2:5000';
      }
      return `http://${hostname}:5000`;
    }
  } catch (e) {
    // Continuar al siguiente método
  }

  // 2. Método alternativo usando NativeModules
  try {
    const scriptURL = NativeModules.SourceCode?.scriptURL || '';
    if (scriptURL) {
      const match = scriptURL.match(/https?:\/\/([^:/]+)(:\d+)?/);
      if (match) {
        const hostname = match[1];
        if ((hostname === 'localhost' || hostname === '127.0.0.1') && Platform.OS === 'android') {
          return 'http://10.0.2.2:5000';
        }
        return `http://${hostname}:5000`;
      }
    }
  } catch (e) {
    // Continuar al fallback
  }

  // 3. Fallback final según la plataforma
  const resolved = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
  return resolved;
};

export const API_URL = getApiUrl();

// Client-side mock database for seamless demo mode
let mockWorkouts = [];

let mockRoutines = [];

let mockClients = [];

let mockLogs = [];

let mockFoods = [];

let mockProducts = [];

let mockOrders = [];

let mockVisualProgress = [
  { 
    id: 'mock-vp-1', 
    userId: 'mock-client-1', 
    weight: 88.5, 
    targetWeight: 80.0, 
    photoUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=300&auto=format&fit=crop', 
    description: 'Comenzando el reto con todo', 
    createdAt: '2026-03-15T08:00:00Z' 
  },
  { 
    id: 'mock-vp-2', 
    userId: 'mock-client-1', 
    weight: 86.0, 
    targetWeight: 80.0, 
    photoUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=300&auto=format&fit=crop', 
    description: 'Me siento más ligero y con más energía', 
    createdAt: '2026-04-12T08:00:00Z' 
  },
  { 
    id: 'mock-vp-3', 
    userId: 'mock-client-1', 
    weight: 83.0, 
    targetWeight: 80.0, 
    photoUrl: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=300&auto=format&fit=crop', 
    description: 'Ya casi llego a la meta', 
    createdAt: '2026-05-24T08:00:00Z' 
  }
];

const handleMockRequest = (endpoint, config) => {
  const method = config.method || 'GET';
  console.log(`[API Mock] Intercepted Request: ${method} ${endpoint}`);

  // GET /workouts
  if (endpoint === '/workouts' && method === 'GET') {
    return { status: 'success', data: mockWorkouts };
  }

  // POST /workouts
  if (endpoint === '/workouts' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const newWorkout = {
      id: `mock-workout-${Date.now()}`,
      ...body,
      imageUrl: body.imageUrl || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1080&h=1080&fit=crop'
    };
    mockWorkouts.push(newWorkout);
    return { status: 'success', data: newWorkout };
  }

  // PUT /workouts/:id
  if (endpoint.startsWith('/workouts/') && method === 'PUT') {
    const id = endpoint.split('/')[2];
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const index = mockWorkouts.findIndex(w => w.id === id);
    if (index !== -1) {
      mockWorkouts[index] = { ...mockWorkouts[index], ...body };
      return { status: 'success', data: mockWorkouts[index] };
    }
    return { status: 'error', message: 'Not found' };
  }

  // DELETE /workouts/:id
  if (endpoint.startsWith('/workouts/') && method === 'DELETE' && !endpoint.includes('/routines/')) {
    const id = endpoint.split('/')[2];
    mockWorkouts = mockWorkouts.filter(w => w.id !== id);
    return { status: 'success', message: 'Workout deleted' };
  }

  // GET /routines
  if (endpoint === '/routines' && method === 'GET') {
    return { status: 'success', data: mockRoutines };
  }

  // POST /routines
  if (endpoint === '/routines' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const newRoutine = {
      id: `mock-routine-${Date.now()}`,
      name: body.name,
      description: body.description,
      isTemplate: body.isTemplate,
      assignedUserId: body.clientId,
      routineWorkouts: []
    };
    mockRoutines.push(newRoutine);
    return { status: 'success', data: newRoutine };
  }

  // DELETE /routines/:id (only if exactly /routines/:id with no further segments)
  if (/^\/routines\/[^/]+$/.test(endpoint) && method === 'DELETE') {
    const id = endpoint.split('/')[2];
    mockRoutines = mockRoutines.filter(r => r.id !== id);
    return { status: 'success', message: 'Routine deleted' };
  }

  // POST /routines/assign
  if (endpoint === '/routines/assign' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const template = mockRoutines.find(r => r.id === body.templateRoutineId);
    if (template) {
      const assigned = {
        id: `mock-routine-${Date.now()}`,
        name: `${template.name} (Asignada)`,
        description: template.description,
        isTemplate: false,
        assignedUserId: body.clientId,
        assignedUser: mockClients.find(c => c.id === body.clientId),
        routineWorkouts: template.routineWorkouts.map(rw => ({
          ...rw,
          id: `mock-rw-${Date.now()}-${Math.random()}`
        })),
        routineMeals: (template.routineMeals || []).map(rm => ({
          ...rm,
          id: `mock-rm-${Date.now()}-${Math.random()}`
        }))
      };
      mockRoutines.push(assigned);
      return { status: 'success', data: assigned };
    }
    return { status: 'error', message: 'Template not found' };
  }

  // POST /routines/:id/workouts
  if (/^\/routines\/[^/]+\/workouts$/.test(endpoint) && method === 'POST') {
    const routineId = endpoint.split('/')[2];
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const routine = mockRoutines.find(r => r.id === routineId);
    const workout = mockWorkouts.find(w => w.id === body.workoutId);
    
    if (routine && workout) {
      const newLink = {
        id: `mock-rw-${Date.now()}`,
        workoutId: body.workoutId,
        dayOfWeek: body.dayOfWeek,
        sets: body.sets,
        reps: body.reps,
        workout
      };
      if (!routine.routineWorkouts) routine.routineWorkouts = [];
      routine.routineWorkouts.push(newLink);
      return { status: 'success', data: newLink };
    }
    return { status: 'error', message: 'Routine or Workout not found' };
  }

  // DELETE /routines/:id/workouts/:rwId
  if (/^\/routines\/[^/]+\/workouts\/[^/]+$/.test(endpoint) && method === 'DELETE') {
    const parts = endpoint.split('/');
    const routineId = parts[2];
    const rwId = parts[4];
    const routine = mockRoutines.find(r => r.id === routineId);
    if (routine && routine.routineWorkouts) {
      routine.routineWorkouts = routine.routineWorkouts.filter(rw => rw.id !== rwId);
      return { status: 'success', message: 'Workout removed from routine' };
    }
    return { status: 'error', message: 'Not found' };
  }

  // GET /auth/clients
  if (endpoint === '/auth/clients' && method === 'GET') {
    const clientsWithRoutines = mockClients.map(client => {
      const clientRoutines = mockRoutines
        .filter(r => r.assignedUserId === client.id)
        .map(r => ({ id: r.id, name: r.name }));
      return {
        ...client,
        routines: clientRoutines
      };
    });
    return { status: 'success', data: clientsWithRoutines };
  }

  // POST /auth/register (new: for Stepper client registration)
  if (endpoint === '/auth/register' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const newClient = {
      id: `mock-client-${Date.now()}`,
      email: body.email,
      fullName: body.fullName,
      profile: {
        fullName: body.fullName,
        phone: body.phone,
        age: body.age,
        weight: body.weight,
        height: body.height
      }
    };
    mockClients.push(newClient);
    return {
      status: 'success',
      token: `mock-jwt-client-${Date.now()}`,
      user: newClient,
      data: newClient
    };
  }

  // POST /routines/workouts/log
  if (endpoint === '/routines/workouts/log' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const log = {
      id: `mock-log-${Date.now()}`,
      workoutId: body.workoutId,
      sets: body.sets,
      reps: body.reps,
      weight: body.weight,
      completedAt: new Date().toISOString()
    };
    mockLogs.push(log);
    return { status: 'success', data: log };
  }

  // GET /routines/progress/:userId
  if (endpoint.startsWith('/routines/progress/') && method === 'GET') {
    const daysOfWeek = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const volumeByDay = [0, 0, 0, 0, 0, 0, 0];
    const completionsByDay = [0, 0, 0, 0, 0, 0, 0];
    
    let totalVolume = 0;
    const activeDays = new Set();

    mockLogs.forEach(log => {
      const date = new Date(log.completedAt);
      const day = date.getDay(); // 0 Sun, 1 Mon ...
      const index = day === 0 ? 6 : day - 1;
      
      const vol = log.sets * log.reps * log.weight;
      totalVolume += vol;
      volumeByDay[index] += vol;
      completionsByDay[index] += 1;
      activeDays.add(date.toDateString());
    });

    return {
      status: 'success',
      data: {
        summary: {
          completedWorkoutsCount: mockLogs.length,
          totalVolumeLifted: totalVolume,
          activeDaysCount: activeDays.size
        },
        chartData: {
          days: daysOfWeek,
          volume: volumeByDay,
          completions: completionsByDay
        }
      }
    };
  }

  // POST /upload/image (mock: return a placeholder URL)
  if (endpoint === '/upload/image' && method === 'POST') {
    let returnUrl = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1080&h=1080&fit=crop';
    if (config.body && config.body._parts) {
      const filePart = config.body._parts.find(part => part[0] === 'file');
      if (filePart && filePart[1] && filePart[1].uri) {
        returnUrl = filePart[1].uri;
      }
    }
    return {
      status: 'success',
      data: {
        url: returnUrl,
        publicId: `mock-image-${Date.now()}`
      }
    };
  }

  // POST /upload/video (mock: return a sample video URL)
  if (endpoint === '/upload/video' && method === 'POST') {
    let returnUrl = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    if (config.body && config.body._parts) {
      const filePart = config.body._parts.find(part => part[0] === 'file');
      if (filePart && filePart[1] && filePart[1].uri) {
        returnUrl = filePart[1].uri;
      }
    }
    return {
      status: 'success',
      data: {
        url: returnUrl,
        publicId: `mock-video-${Date.now()}`
      }
    };
  }

  // GET /foods
  if (endpoint === '/foods' && method === 'GET') {
    return { status: 'success', data: mockFoods };
  }
  // POST /foods
  if (endpoint === '/foods' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const newFood = { id: `mock-food-${Date.now()}`, ...body, isAvailable: body.isAvailable !== false };
    mockFoods.push(newFood);
    return { status: 'success', data: newFood };
  }
  // PUT /foods/:id
  if (endpoint.startsWith('/foods/') && method === 'PUT') {
    const id = endpoint.split('/')[2];
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const index = mockFoods.findIndex(f => f.id === id);
    if (index !== -1) { mockFoods[index] = { ...mockFoods[index], ...body }; return { status: 'success', data: mockFoods[index] }; }
    return { status: 'error', message: 'Food not found' };
  }
  // DELETE /foods/:id
  if (endpoint.startsWith('/foods/') && method === 'DELETE' && !endpoint.includes('/orders/')) {
    const id = endpoint.split('/')[2];
    mockFoods = mockFoods.filter(f => f.id !== id);
    return { status: 'success', message: 'Food deleted' };
  }

  // GET /products
  if (endpoint === '/products' && method === 'GET') {
    return { status: 'success', data: mockProducts };
  }
  // POST /products
  if (endpoint === '/products' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const newProduct = { id: `mock-product-${Date.now()}`, ...body };
    mockProducts.push(newProduct);
    return { status: 'success', data: newProduct };
  }
  // PUT /products/:id
  if (/^\/products\/[^/]+$/.test(endpoint) && method === 'PUT') {
    const id = endpoint.split('/')[2];
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const index = mockProducts.findIndex(p => p.id === id);
    if (index !== -1) { mockProducts[index] = { ...mockProducts[index], ...body }; return { status: 'success', data: mockProducts[index] }; }
    return { status: 'error', message: 'Product not found' };
  }
  // DELETE /products/:id
  if (/^\/products\/[^/]+$/.test(endpoint) && method === 'DELETE') {
    const id = endpoint.split('/')[2];
    mockProducts = mockProducts.filter(p => p.id !== id);
    return { status: 'success', message: 'Product deleted' };
  }

  // POST /orders (create order)
  if (endpoint === '/orders' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    let totalAmount = 0;
    const orderItems = [];
    for (const item of body.items) {
      if (body.type === 'FOOD') {
        const food = mockFoods.find(f => f.id === item.id);
        if (!food || !food.isAvailable) return { status: 'error', message: 'Comida no disponible.' };
        totalAmount += food.price * item.quantity;
        orderItems.push({ id: `mock-oi-${Date.now()}-${Math.random()}`, foodId: food.id, food, quantity: item.quantity, price: food.price });
      } else {
        const product = mockProducts.find(p => p.id === item.id);
        if (!product) return { status: 'error', message: 'Producto no encontrado.' };
        if (product.stock < item.quantity) return { status: 'error', message: `Stock insuficiente para ${product.name}.` };
        totalAmount += product.price * item.quantity;
        orderItems.push({ id: `mock-oi-${Date.now()}-${Math.random()}`, productId: product.id, product, quantity: item.quantity, price: product.price });
      }
    }
    const newOrder = {
      id: `mock-order-${Date.now()}`,
      userId: 'mock-client-1',
      user: { email: 'client@gym.com', profile: { fullName: 'Juan Perez (Demo)' } },
      type: body.type,
      delivery: body.delivery,
      paymentMethod: body.paymentMethod,
      total: totalAmount,
      status: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString(),
      items: orderItems
    };
    mockOrders.push(newOrder);
    return { status: 'success', data: newOrder };
  }

  // GET /orders
  if (endpoint === '/orders' && method === 'GET') {
    return { status: 'success', data: mockOrders };
  }

  // POST /orders/:id/approve
  if (/^\/orders\/[^/]+\/approve$/.test(endpoint) && method === 'POST') {
    const id = endpoint.split('/')[2];
    const order = mockOrders.find(o => o.id === id);
    if (!order) return { status: 'error', message: 'Orden no encontrada.' };
    if (order.status !== 'PENDING_PAYMENT') return { status: 'error', message: 'La orden no está pendiente de pago.' };
    // Decrement stock for products
    for (const item of order.items) {
      if (item.productId) {
        const product = mockProducts.find(p => p.id === item.productId);
        if (product) {
          if (product.stock < item.quantity) return { status: 'error', message: `Stock insuficiente para ${product.name}.` };
          product.stock -= item.quantity;
        }
      }
    }
    order.status = order.type === 'FOOD' ? 'PREPARING' : 'PAID';
    return { status: 'success', data: order };
  }

  // POST /orders/:id/cancel
  if (/^\/orders\/[^/]+\/cancel$/.test(endpoint) && method === 'POST') {
    const id = endpoint.split('/')[2];
    const order = mockOrders.find(o => o.id === id);
    if (!order) return { status: 'error', message: 'Orden no encontrada.' };
    order.status = 'CANCELLED';
    return { status: 'success', data: order };
  }

  // PUT /auth/clients/:id
  if (/^\/auth\/clients\/[^/]+$/.test(endpoint) && method === 'PUT') {
    const id = endpoint.split('/')[3];
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const index = mockClients.findIndex(c => c.id === id);
    if (index !== -1) {
      if (body.fullName) mockClients[index].fullName = body.fullName;
      mockClients[index].profile = { ...mockClients[index].profile, ...body };
      return { status: 'success', data: { id: mockClients[index].id, email: mockClients[index].email, profile: mockClients[index].profile } };
    }
    return { status: 'error', message: 'Client not found' };
  }

  // DELETE /auth/clients/:id
  if (/^\/auth\/clients\/[^/]+$/.test(endpoint) && method === 'DELETE') {
    const id = endpoint.split('/')[3];
    const index = mockClients.findIndex(c => c.id === id);
    if (index !== -1) {
      mockClients.splice(index, 1);
      mockRoutines = mockRoutines.filter(r => r.assignedUserId !== id);
      return { status: 'success', message: 'Cliente eliminado correctamente del sistema.' };
    }
    return { status: 'error', message: 'Client not found' };
  }

  // POST /routines/:id/meals
  if (/^\/routines\/[^/]+\/meals$/.test(endpoint) && method === 'POST') {
    const routineId = endpoint.split('/')[2];
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const routine = mockRoutines.find(r => r.id === routineId);
    const food = mockFoods.find(f => f.id === body.foodId);
    if (routine && food) {
      const newMeal = { 
        id: `mock-rm-${Date.now()}`, 
        foodId: body.foodId, 
        mealTime: body.mealTime, 
        dayOfWeek: body.dayOfWeek ? parseInt(body.dayOfWeek) : 1,
        food 
      };
      if (!routine.routineMeals) routine.routineMeals = [];
      routine.routineMeals.push(newMeal);
      return { status: 'success', data: newMeal };
    }
    return { status: 'error', message: 'Routine or Food not found' };
  }

  // DELETE /routines/:id/meals/:rmId
  if (/^\/routines\/[^/]+\/meals\/[^/]+$/.test(endpoint) && method === 'DELETE') {
    const parts = endpoint.split('/');
    const routineId = parts[2];
    const rmId = parts[4];
    const routine = mockRoutines.find(r => r.id === routineId);
    if (routine && routine.routineMeals) {
      routine.routineMeals = routine.routineMeals.filter(rm => rm.id !== rmId);
      return { status: 'success', message: 'Meal removed from routine' };
    }
    return { status: 'error', message: 'Not found' };
  }

  // GET /progress/visual
  if (endpoint.startsWith('/progress/visual') && method === 'GET') {
    // Extract userId query parameter if present
    const queryUserId = endpoint.includes('userId=') ? endpoint.split('userId=')[1]?.split('&')[0] : null;
    const targetUserId = queryUserId || 'mock-client-1';
    const list = mockVisualProgress.filter(vp => vp.userId === targetUserId);
    // Sort descending by date/createdAt
    const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return { status: 'success', data: sorted };
  }

  // POST /progress/visual
  if (endpoint === '/progress/visual' && method === 'POST') {
    const body = typeof config.body === 'string' ? JSON.parse(config.body) : config.body;
    const newRecord = {
      id: `mock-vp-${Date.now()}`,
      userId: body.userId || 'mock-client-1',
      weight: parseFloat(body.weight),
      targetWeight: parseFloat(body.targetWeight),
      photoUrl: body.photoUrl,
      description: body.description || '',
      createdAt: new Date().toISOString()
    };
    mockVisualProgress.unshift(newRecord);
    return { status: 'success', data: newRecord };
  }

  // DELETE /progress/visual/:id
  if (endpoint.startsWith('/progress/visual/') && method === 'DELETE') {
    const id = endpoint.split('/')[3];
    mockVisualProgress = mockVisualProgress.filter(vp => vp.id !== id);
    return { status: 'success', message: 'Registro eliminado correctamente.' };
  }

  return { status: 'success', message: 'Demo mode success' };
};

export const apiRequest = async (endpoint, options = {}, token = null) => {
  const isMock = (token && token.startsWith('mock')) || false;
  const isFormData = options.body instanceof FormData || 
    (options.body && options.body.constructor && options.body.constructor.name === 'FormData');
  
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000); // 4-second timeout

  const config = {
    ...options,
    headers,
    signal: controller.signal
  };

  if (config.body && typeof config.body === 'object' && !isFormData) {
    config.body = JSON.stringify(config.body);
  }

  if (isMock) {
    clearTimeout(timeoutId);
    return handleMockRequest(endpoint, config);
  }

  const url = `${getApiUrl()}${endpoint}`;

  try {
    const response = await fetch(url, config);
    clearTimeout(timeoutId);
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || `Error en la petición: ${response.status}`);
    }
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn(`[API Connection Failed/Timeout] for ${endpoint}: ${error.message}. Activando base de datos de demostración local.`);
    return handleMockRequest(endpoint, config);
  }
};
