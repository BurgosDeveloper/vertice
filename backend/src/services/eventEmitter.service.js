// src/services/eventEmitter.service.js
// Emisor de eventos centralizado para Socket.io.
// Desacopla la lógica de comunicación en tiempo real de los controladores REST.
import { getIO } from '../config/socket.js';

export const RealTimeEvents = {
  /**
   * Notifica al administrador sobre un nuevo evento (pago, solicitud de baja, etc.)
   * Emite 'NEW_ADMIN_EVENT' a ADMIN_ROOM.
   * @param {Object} eventData - Datos del evento { id, type, description, amount, status, createdAt }
   */
  notifyAdminOfNewEvent: (eventData) => {
    const io = getIO();
    io.to('ADMIN_ROOM').emit('NEW_ADMIN_EVENT', eventData);
    console.log(`📢 [EventEmitter] NEW_ADMIN_EVENT emitido a ADMIN_ROOM:`, eventData.type || eventData.description);
  },

  /**
   * Notifica a la cocina sobre un nuevo pedido de comida.
   * Emite 'NEW_KITCHEN_ORDER' a KITCHEN_ROOM.
   * @param {Object} orderData - Datos del pedido completo con cliente, ítems y tipo de entrega
   */
  notifyKitchenNewOrder: (orderData) => {
    const io = getIO();
    io.to('KITCHEN_ROOM').emit('NEW_KITCHEN_ORDER', orderData);
    console.log(`🍳 [EventEmitter] NEW_KITCHEN_ORDER emitido a KITCHEN_ROOM:`, orderData.id);
  },

  /**
   * Notifica a un cliente específico sobre el cambio de estado de su solicitud.
   * Emite 'EVENT_STATUS_UPDATED' a la sala privada del cliente USER_[clientId].
   * @param {string} clientId - ID del usuario cliente
   * @param {Object} updateData - Datos de la actualización { orderId, newStatus, message }
   */
  notifyClientEventUpdate: (clientId, updateData) => {
    const io = getIO();
    io.to(`USER_${clientId}`).emit('EVENT_STATUS_UPDATED', updateData);
    console.log(`📨 [EventEmitter] EVENT_STATUS_UPDATED emitido a USER_${clientId}`);
  },

  /**
   * Notifica al administrador sobre la actualización de un evento/pedido existente.
   * Emite 'ADMIN_EVENT_UPDATED' a ADMIN_ROOM.
   * @param {Object} updateData - Datos de la actualización { orderId, newStatus }
   */
  notifyAdminEventUpdated: (updateData) => {
    const io = getIO();
    io.to('ADMIN_ROOM').emit('ADMIN_EVENT_UPDATED', updateData);
    console.log(`🔄 [EventEmitter] ADMIN_EVENT_UPDATED emitido a ADMIN_ROOM:`, updateData.orderId);
  }
};
