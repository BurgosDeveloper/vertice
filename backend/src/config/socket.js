// src/config/socket.js
// Servidor Socket.io con autenticación JWT y gestión de canales/rooms por rol.
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io;

/**
 * Inicializa Socket.io integrado con el servidor HTTP de Express.
 * Implementa middleware de autenticación JWT en el handshake y gestión de salas por rol.
 * @param {import('http').Server} server - Servidor HTTP nativo de Node.js
 * @returns {Server} Instancia de Socket.io
 */
export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*', // Ajustar al dominio de producción en despliegue
      methods: ['GET', 'POST']
    }
  });

  // ── Middleware de Autenticación para WebSockets ──
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization;

    if (!token) {
      return next(new Error('Autenticación fallida: Token no proporcionado.'));
    }

    try {
      const cleanToken = token.startsWith('Bearer ') ? token.split(' ')[1] : token;

      // Bypass para tokens de demostración local (mock-jwt-*)
      if (cleanToken.startsWith('mock-jwt-')) {
        let role = 'CLIENT';
        let email = 'client@gym.com';
        let id = 'client-id';

        if (cleanToken.includes('-admin')) {
          role = 'ADMIN';
          email = 'admin@gym.com';
          id = 'admin-id';
        } else if (cleanToken.includes('-kitchen')) {
          role = 'KITCHEN';
          email = 'kitchen@gym.com';
          id = 'kitchen-id';
        }

        socket.user = { id, role, email };
        return next();
      }

      // Verificación real de JWT
      const decoded = jwt.verify(cleanToken, process.env.JWT_SECRET);
      socket.user = decoded; // Adjuntar datos del usuario (id, role, email) al socket
      next();
    } catch (err) {
      next(new Error('Autenticación fallida: Token inválido o expirado.'));
    }
  });

  // ── Manejo de Conexiones ──
  io.on('connection', (socket) => {
    console.log(`⚡ [Socket.io] Usuario conectado: ${socket.user.email} (Rol: ${socket.user.role})`);

    // Canal privado de comunicación para el usuario
    socket.join(`USER_${socket.user.id}`);

    // Unirse a canales específicos según el rol del usuario
    if (socket.user.role === 'ADMIN') {
      socket.join('ADMIN_ROOM');
      console.log(`🛡️  [Socket.io] ${socket.user.email} se unió a ADMIN_ROOM`);
    } else if (socket.user.role === 'KITCHEN') {
      socket.join('KITCHEN_ROOM');
      console.log(`🍳 [Socket.io] ${socket.user.email} se unió a KITCHEN_ROOM`);
    }

    // ── Evento de Desconexión ──
    socket.on('disconnect', (reason) => {
      console.log(`🔌 [Socket.io] Usuario desconectado: ${socket.user.email} (Razón: ${reason})`);
    });
  });

  return io;
};

/**
 * Obtiene la instancia activa de Socket.io.
 * Lanza un error si el socket no ha sido inicializado.
 * @returns {Server}
 */
export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io no ha sido inicializado. Llama a initSocket(server) primero.');
  }
  return io;
};
