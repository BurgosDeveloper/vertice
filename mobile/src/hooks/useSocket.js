// src/hooks/useSocket.js
// Hook personalizado para manejar la conexión WebSocket con Socket.io
// con autenticación JWT, reconexión automática y cleanup de memoria.
import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { getApiUrl } from '../utils/api';

/**
 * Hook personalizado para la gestión segura de conexiones WebSocket.
 * - Recupera el JWT del AuthContext y se conecta reactivamente.
 * - Maneja reconexión automática (5 intentos, delay 2s).
 * - Previene fugas de memoria al limpiar listeners y cerrar el socket en cleanup.
 *
 * @returns {{ connected: boolean, subscribeToEvent: Function, emitEvent: Function }}
 */
export const useSocket = () => {
  const { token } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!token) {
      setConnected(false);
      return;
    }

    let active = true;
    const socketUrl = getApiUrl();

    console.log('🔌 [useSocket] Conectando a Socket.io en:', socketUrl);

    socketRef.current = io(socketUrl, {
      auth: { token },
      transports: ['polling', 'websocket'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000
    });

    socketRef.current.on('connect', () => {
      if (active) setConnected(true);
      console.log('⚡ [useSocket] Conectado al servidor WebSocket.');
    });

    socketRef.current.on('disconnect', (reason) => {
      if (active) setConnected(false);
      console.log(`🔌 [useSocket] Desconectado: ${reason}`);
    });

    socketRef.current.on('connect_error', (err) => {
      if (active) setConnected(false);
      console.warn(`⚠️ [useSocket] Error de conexión con ${socketUrl}: ${err.message}`);
    });

    // Cleanup: cerrar socket y limpiar todos los listeners al desmontar
    return () => {
      active = false;
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [token]);

  /**
   * Suscribirse a un evento específico del servidor de forma segura.
   * Devuelve una función de desuscripción para usar en el cleanup del useEffect del componente.
   * @param {string} eventName - Nombre del evento (e.g. 'NEW_ADMIN_EVENT')
   * @param {Function} callback - Función a ejecutar al recibir el evento
   * @returns {Function} Función de desuscripción
   */
  const subscribeToEvent = useCallback((eventName, callback) => {
    if (socketRef.current) {
      socketRef.current.on(eventName, callback);
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.off(eventName, callback);
      }
    };
  }, []);

  /**
   * Emitir un evento al servidor.
   * @param {string} eventName - Nombre del evento
   * @param {any} data - Datos a enviar
   */
  const emitEvent = useCallback((eventName, data) => {
    if (socketRef.current) {
      socketRef.current.emit(eventName, data);
    }
  }, []);

  return { connected, subscribeToEvent, emitEvent };
};
