import { createServer } from 'http';
import app from './app.js';
import { initSocket } from './config/socket.js';

const PORT = process.env.PORT || 5000;

// Crear servidor HTTP nativo envolviendo Express para integrar Socket.io
const server = createServer(app);

// Inicializar Socket.io con autenticación JWT y gestión de canales
const io = initSocket(server);

// Arrancar el servidor HTTP (Express + Socket.io)
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor Vértice corriendo en puerto ${PORT}`);
  console.log(`⚡ Socket.io inicializado y escuchando conexiones WebSocket`);
});
