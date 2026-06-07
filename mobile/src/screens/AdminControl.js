import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Alert } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  FadeInDown,
  FadeIn,
  Layout
} from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { apiRequest } from '../utils/api';
import { NeonTitle } from '../components/NeonTitle';

// ── Componente de Tarjeta de Evento con animación de parpadeo dorado ──
const EventCard = ({ item, isNew, onApprove, onCancel }) => {
  const glowOpacity = useSharedValue(0);

  useEffect(() => {
    if (isNew) {
      // Efecto de parpadeo dorado para tarjetas nuevas
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 400 }),
          withTiming(0.1, { duration: 400 })
        ),
        3, // 3 repeticiones
        false
      );
      // Después de las repeticiones, desvanecer
      const timeout = setTimeout(() => {
        glowOpacity.value = withTiming(0, { duration: 600 });
      }, 2600);
      return () => clearTimeout(timeout);
    }
  }, [isNew]);

  const animatedGlowStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(212, 175, 55, ${0.15 + glowOpacity.value * 0.65})`,
    shadowOpacity: glowOpacity.value * 0.5
  }));

  // Icono y color según tipo de evento
  const getEventIcon = (type) => {
    switch (type) {
      case 'FOOD_ORDER':
        return { icon: 'restaurant-outline', color: '#FFB74D' };
      case 'PRODUCT_ORDER':
      case 'SHOP_ORDER':
        return { icon: 'cart-outline', color: '#64B5F6' };
      case 'SUBSCRIPTION_EXPIRED':
        return { icon: 'warning-outline', color: PremiumTheme.colors.error };
      case 'ACCOUNT_DELETE_REQUEST':
        return { icon: 'person-remove-outline', color: '#EF5350' };
      default:
        return { icon: 'notifications-outline', color: PremiumTheme.colors.accent };
    }
  };

  const { icon, color } = getEventIcon(item.type);

  // Formatear la hora del evento
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  };

  // Label del status
  const getStatusLabel = (status) => {
    switch (status) {
      case 'PENDING_PAYMENT': return 'Pago Pendiente';
      case 'PAID': return 'Pagado';
      case 'PREPARING': return 'Preparando';
      case 'READY': return 'Listo';
      case 'CANCELLED': return 'Cancelado';
      default: return status;
    }
  };

  const isOrder = item.type === 'FOOD_ORDER' || item.type === 'PRODUCT_ORDER' || item.type === 'SHOP_ORDER';

  return (
    <Animated.View
      entering={FadeInDown.duration(500).springify().damping(14)}
      layout={Layout.springify()}
      style={[styles.eventCard, animatedGlowStyle]}
    >
      {/* Fila superior: ícono + descripción + hora */}
      <View style={styles.eventCardHeader}>
        <View style={[styles.eventIconCircle, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={styles.eventCardInfo}>
          <Text style={styles.eventTitle} numberOfLines={2}>{item.description}</Text>
          <Text style={styles.eventTime}>{formatTime(item.createdAt)}</Text>
        </View>
      </View>

      {/* Fila inferior: Monto + Estado */}
      <View style={styles.eventCardFooter}>
        <Text style={styles.eventAmount}>
          ${typeof item.amount === 'number' ? item.amount.toFixed(2) : '0.00'}
        </Text>
        <View style={[
          styles.statusBadge,
          item.status === 'PENDING_PAYMENT' && styles.statusPending,
          item.status === 'PAID' && styles.statusPaid,
          item.status === 'PREPARING' && styles.statusPaid, // visual badge color for preparing same as paid/green
          item.status === 'CANCELLED' && styles.statusCancelled
        ]}>
          <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
        </View>
      </View>

      {/* Fila de acciones para pedidos pendientes */}
      {item.status === 'PENDING_PAYMENT' && isOrder && (
        <View style={styles.actionRow}>
          <Pressable
            style={[styles.actionButton, styles.approveBtn]}
            onPress={() => onApprove && onApprove(item.id)}
          >
            <Ionicons name="checkmark-outline" size={14} color="#FFF" />
            <Text style={styles.actionBtnText}>Aprobar</Text>
          </Pressable>
          <Pressable
            style={[styles.actionButton, styles.cancelBtn]}
            onPress={() => onCancel && onCancel(item.id)}
          >
            <Ionicons name="close-outline" size={14} color="#FFF" />
            <Text style={styles.actionBtnText}>Rechazar</Text>
          </Pressable>
        </View>
      )}
    </Animated.View>
  );
};

// ── Componente Principal: Panel de Eventos del Administrador ──
export const AdminControl = ({ navigation }) => {
  const { user, token, logout } = useAuth();
  const { connected, subscribeToEvent } = useSocket();
  const [events, setEvents] = useState([]);
  const [newEventIds, setNewEventIds] = useState(new Set());
  const flatListRef = useRef(null);

  // Badge de conexión con pulso animado
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    if (connected) {
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.4, { duration: 1000 }),
          withTiming(1, { duration: 1000 })
        ),
        -1,
        true
      );
    } else {
      pulseOpacity.value = withTiming(1, { duration: 300 });
    }
  }, [connected]);

  const animatedPulse = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value
  }));

  // Fetch initial orders
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const result = await apiRequest('/orders', { method: 'GET' }, token);
        if (result.status === 'success' && result.data) {
          const pendingEvents = result.data
            .filter(o => o.status === 'PENDING_PAYMENT')
            .map(o => ({
              id: o.id,
              type: o.type === 'FOOD' ? 'FOOD_ORDER' : 'PRODUCT_ORDER',
              description: `Pedido de ${o.user?.profile?.fullName || o.user?.email || 'Cliente'} (${o.type === 'FOOD' ? 'Comida' : 'Tienda'})`,
              amount: o.total,
              status: o.status,
              createdAt: o.createdAt
            }));
          setEvents(prev => {
            const existingIds = new Set(prev.map(e => e.id));
            const newEvents = pendingEvents.filter(e => !existingIds.has(e.id));
            return [...newEvents, ...prev];
          });
        }
      } catch (e) {
        console.warn('Error fetching orders:', e);
      }
    };
    if (token) {
      fetchOrders();
    }
  }, [token]);

  // Suscripción a eventos de admin en tiempo real
  useEffect(() => {
    const unsubscribe = subscribeToEvent('NEW_ADMIN_EVENT', (newEvent) => {
      setEvents((prev) => {
        // Evitar duplicar si ya se cargó por REST
        if (prev.some(e => e.id === newEvent.id)) return prev;
        return [newEvent, ...prev];
      });
      setNewEventIds((prev) => new Set(prev).add(newEvent.id));

      // Quitar el flag de "nuevo" después de 3 segundos
      setTimeout(() => {
        setNewEventIds((prev) => {
          const next = new Set(prev);
          next.delete(newEvent.id);
          return next;
        });
      }, 3000);
    });

    return () => {
      unsubscribe();
    };
  }, [connected, subscribeToEvent]);

  // Suscripción a actualizaciones de estado de órdenes
  useEffect(() => {
    const unsubscribe = subscribeToEvent('ADMIN_EVENT_UPDATED', (update) => {
      setEvents(prev => prev.map(evt => 
        evt.id === update.orderId ? { ...evt, status: update.newStatus } : evt
      ));
    });
    return () => unsubscribe();
  }, [connected, subscribeToEvent]);

  const handleApprove = async (orderId) => {
    try {
      const result = await apiRequest(`/orders/${orderId}/approve`, { method: 'POST' }, token);
      if (result.status === 'success') {
        setEvents(prev => prev.map(evt => evt.id === orderId ? { ...evt, status: result.data.status } : evt));
      } else {
        Alert.alert('Error', result.message || 'No se pudo aprobar el pedido.');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Error al aprobar el pedido.');
    }
  };

  const handleCancel = async (orderId) => {
    try {
      const result = await apiRequest(`/orders/${orderId}/cancel`, { method: 'POST' }, token);
      if (result.status === 'success') {
        setEvents(prev => prev.map(evt => evt.id === orderId ? { ...evt, status: 'CANCELLED' } : evt));
      } else {
        Alert.alert('Error', result.message || 'No se pudo cancelar el pedido.');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Error al rechazar el pedido.');
    }
  };

  const renderEvent = ({ item }) => (
    <EventCard 
      item={item} 
      isNew={newEventIds.has(item.id)} 
      onApprove={handleApprove}
      onCancel={handleCancel}
    />
  );

  return (
    <View style={styles.container}>
      {/* ── Header con badge de conexión ── */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <NeonTitle text="PANEL DE CONTROL" />

        <Animated.View style={[
          styles.connectionBadge,
          connected ? styles.badgeOnline : styles.badgeOffline,
          animatedPulse
        ]}>
          <View style={[
            styles.connectionDot,
            { backgroundColor: connected ? PremiumTheme.colors.success : PremiumTheme.colors.error }
          ]} />
          <Text style={[
            styles.connectionText,
            { color: connected ? PremiumTheme.colors.success : PremiumTheme.colors.error }
          ]}>
            {connected ? 'Realtime Activo' : 'Desconectado'}
          </Text>
        </Animated.View>
      </Animated.View>

      {/* ── Información del usuario ── */}
      <View style={styles.userInfoRow}>
        <View style={styles.userInfoLeft}>
          <Ionicons name="person-circle-outline" size={20} color={PremiumTheme.colors.textSecondary} />
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>
        <Text style={styles.roleLabel}>ADMINISTRADOR</Text>
      </View>

      {/* ── Divider dorado ── */}
      <View style={styles.divider} />



      {/* ── Sección de título de eventos ── */}
      <View style={styles.sectionHeader}>
        <Ionicons name="flash-outline" size={18} color={PremiumTheme.colors.accent} />
        <Text style={styles.sectionTitle}>Eventos en Tiempo Real</Text>
        <View style={styles.eventCountBadge}>
          <Text style={styles.eventCountText}>{events.length}</Text>
        </View>
      </View>

      {/* ── Lista de eventos ── */}
      <FlatList
        ref={flatListRef}
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="hourglass-outline" size={48} color={PremiumTheme.colors.disabled} />
            <Text style={styles.emptyTitle}>Sin eventos pendientes</Text>
            <Text style={styles.emptySubtitle}>
              Las solicitudes de compras, suscripciones y pedidos aparecerán aquí en tiempo real.
            </Text>
          </View>
        }
      />

      {/* ── Botón de cerrar sesión ── */}
      <Pressable style={styles.logoutButton} onPress={logout}>
        <Ionicons name="log-out-outline" size={18} color={PremiumTheme.colors.accent} />
        <Text style={styles.logoutText}>CERRAR SESIÓN</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background,
    paddingTop: 60,
    paddingHorizontal: PremiumTheme.spacing.md
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.sm
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  headerTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    fontFamily: PremiumTheme.typography.fontFamilyBold
  },

  // ── Badge de conexión ──
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6
  },
  badgeOnline: {
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.35)'
  },
  badgeOffline: {
    backgroundColor: 'rgba(207, 102, 121, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(207, 102, 121, 0.35)'
  },
  connectionDot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  connectionText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5
  },

  // ── User Info ──
  userInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.md
  },
  userInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  userEmail: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    fontFamily: PremiumTheme.typography.fontFamilyRegular
  },
  roleLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: 'hidden'
  },

  // ── Divider ──
  divider: {
    height: 1,
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    marginBottom: PremiumTheme.spacing.md
  },

  // ── Section Header ──
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.md,
    gap: 8
  },
  sectionTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: '600',
    flex: 1
  },
  eventCountBadge: {
    backgroundColor: PremiumTheme.colors.accent,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  eventCountText: {
    color: PremiumTheme.colors.background,
    fontSize: 11,
    fontWeight: 'bold'
  },

  // ── Event Cards ──
  listContainer: {
    paddingBottom: 20
  },
  eventCard: {
    backgroundColor: PremiumTheme.colors.surface,
    padding: PremiumTheme.spacing.md,
    borderRadius: 12,
    marginBottom: PremiumTheme.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3
  },
  eventCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10
  },
  eventIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  eventCardInfo: {
    flex: 1
  },
  eventTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    fontWeight: '600',
    lineHeight: 20
  },
  eventTime: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11,
    marginTop: 3
  },
  eventCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 10
  },
  eventAmount: {
    color: PremiumTheme.colors.accent,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: 'bold'
  },

  // ── Status badges ──
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10
  },
  statusPending: {
    backgroundColor: 'rgba(255, 183, 77, 0.15)'
  },
  statusPaid: {
    backgroundColor: 'rgba(76, 175, 80, 0.15)'
  },
  statusCancelled: {
    backgroundColor: 'rgba(239, 83, 80, 0.15)'
  },
  statusText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
  },
  approveBtn: {
    backgroundColor: PremiumTheme.colors.success,
  },
  cancelBtn: {
    backgroundColor: PremiumTheme.colors.error,
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // ── Empty state ──
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: PremiumTheme.spacing.lg
  },
  emptyTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: '600',
    marginTop: PremiumTheme.spacing.md,
    marginBottom: 6
  },
  emptySubtitle: {
    color: PremiumTheme.colors.disabled,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    textAlign: 'center',
    lineHeight: 18
  },

  // ── Logout ──
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 30
  },
  logoutText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 13,
    letterSpacing: 1
  },
  catalogManagementSection: {
    marginBottom: PremiumTheme.spacing.md,
  },
  catalogSectionTitle: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  catalogButtonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  catalogBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PremiumTheme.colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  catalogBtnPressed: {
    opacity: 0.8,
    backgroundColor: 'rgba(212, 175, 55, 0.05)',
  },
  catalogBtnText: {
    color: PremiumTheme.colors.textPrimary,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 0.3,
  },
  subDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: PremiumTheme.spacing.md,
  }
});
