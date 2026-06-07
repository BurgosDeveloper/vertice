import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList } from 'react-native';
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

// ── Componente de Tarjeta de Pedido ──
const OrderCard = ({ item, isNew, onComplete }) => {
  const glowOpacity = useSharedValue(0);

  useEffect(() => {
    if (isNew) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 350 }),
          withTiming(0.1, { duration: 350 })
        ),
        3,
        false
      );
      const timeout = setTimeout(() => {
        glowOpacity.value = withTiming(0, { duration: 500 });
      }, 2400);
      return () => clearTimeout(timeout);
    }
  }, [isNew]);

  const animatedGlow = useAnimatedStyle(() => ({
    borderColor: `rgba(212, 175, 55, ${0.15 + glowOpacity.value * 0.6})`,
    shadowOpacity: glowOpacity.value * 0.4
  }));

  const deliveryConfig = item.delivery === 'DELIVERY'
    ? { icon: 'bicycle-outline', label: 'Delivery', color: '#64B5F6' }
    : { icon: 'restaurant-outline', label: 'Comer en sitio', color: '#FFB74D' };

  // Formatear hora
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(500).springify().damping(14)}
      layout={Layout.springify()}
      style={[styles.orderCard, animatedGlow]}
    >
      {/* ── Cabecera del pedido ── */}
      <View style={styles.orderHeader}>
        <View style={styles.orderIdRow}>
          <Ionicons name="receipt-outline" size={16} color={PremiumTheme.colors.accent} />
          <Text style={styles.orderId}>#{item.id?.slice(-6).toUpperCase()}</Text>
        </View>
        <View style={[styles.deliveryBadge, { backgroundColor: deliveryConfig.color + '18' }]}>
          <Ionicons name={deliveryConfig.icon} size={14} color={deliveryConfig.color} />
          <Text style={[styles.deliveryText, { color: deliveryConfig.color }]}>{deliveryConfig.label}</Text>
        </View>
      </View>

      {/* ── Información del cliente ── */}
      <View style={styles.clientRow}>
        <Ionicons name="person-outline" size={15} color={PremiumTheme.colors.textSecondary} />
        <Text style={styles.clientName}>{item.clientName || 'Cliente'}</Text>
        <Text style={styles.orderTime}>{formatTime(item.createdAt)}</Text>
      </View>

      {/* ── Separador ── */}
      <View style={styles.cardDivider} />

      {/* ── Lista de ítems ── */}
      <View style={styles.itemsContainer}>
        <Text style={styles.itemsLabel}>ITEMS DEL PEDIDO</Text>
        {item.items && item.items.map((foodItem, index) => (
          <View key={index} style={styles.itemRow}>
            <View style={styles.itemLeft}>
              <View style={styles.quantityBadge}>
                <Text style={styles.quantityText}>{foodItem.quantity}x</Text>
              </View>
              <Text style={styles.itemName}>{foodItem.name}</Text>
            </View>
            <Text style={styles.itemPrice}>${(foodItem.price * foodItem.quantity).toFixed(2)}</Text>
          </View>
        ))}
      </View>

      {/* ── Separador ── */}
      <View style={styles.cardDivider} />

      {/* ── Footer: Total + Acción ── */}
      <View style={styles.orderFooter}>
        <View>
          <Text style={styles.totalLabel}>TOTAL</Text>
          <Text style={styles.totalAmount}>${typeof item.total === 'number' ? item.total.toFixed(2) : '0.00'}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.completeButton, pressed && styles.completeButtonPressed]}
          onPress={() => onComplete(item.id)}
        >
          <Ionicons name="checkmark-circle-outline" size={18} color={PremiumTheme.colors.background} />
          <Text style={styles.completeButtonText}>LISTO</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
};

// ── Componente Principal: Cola de Cocina ──
export const KitchenQueue = () => {
  const { user, token, logout } = useAuth();
  const { connected, subscribeToEvent, emitEvent } = useSocket();
  const [orders, setOrders] = useState([]);
  const [newOrderIds, setNewOrderIds] = useState(new Set());

  // Pulso para badge de conexión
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

  // Fetch initial preparing orders
  useEffect(() => {
    const fetchPreparingOrders = async () => {
      try {
        const result = await apiRequest('/orders', { method: 'GET' }, token);
        if (result.status === 'success' && result.data) {
          const preparingOrders = result.data
            .filter(o => o.status === 'PREPARING' && o.type === 'FOOD')
            .map(o => {
              const clientName = o.user?.profile
                ? `${o.user.profile.firstName || ''} ${o.user.profile.lastName || ''}`.trim() || o.user.profile.fullName
                : o.user?.email || 'Cliente';
              return {
                id: o.id,
                clientName: clientName || 'Cliente',
                delivery: o.delivery,
                total: o.total,
                createdAt: o.createdAt,
                items: o.items.map(item => ({
                  name: item.food?.name || item.product?.name || 'Ítem',
                  quantity: item.quantity,
                  price: item.price
                }))
              };
            });
          setOrders(prev => {
            const existingIds = new Set(prev.map(o => o.id));
            const newOrders = preparingOrders.filter(o => !existingIds.has(o.id));
            return [...newOrders, ...prev];
          });
        }
      } catch (e) {
        console.warn('Error fetching preparing orders:', e);
      }
    };
    if (token) {
      fetchPreparingOrders();
    }
  }, [token]);

  // Suscripción al evento de nuevos pedidos de cocina
  useEffect(() => {
    const unsubscribe = subscribeToEvent('NEW_KITCHEN_ORDER', (newOrder) => {
      setOrders((prev) => {
        if (prev.some(o => o.id === newOrder.id)) return prev;
        return [newOrder, ...prev];
      });
      setNewOrderIds((prev) => new Set(prev).add(newOrder.id));

      // Quitar flag de "nuevo" después de 3 segundos
      setTimeout(() => {
        setNewOrderIds((prev) => {
          const next = new Set(prev);
          next.delete(newOrder.id);
          return next;
        });
      }, 3000);
    });

    return () => {
      unsubscribe();
    };
  }, [connected, subscribeToEvent]);

  // Marcar un pedido como completado (lo elimina de la cola local)
  const handleComplete = (orderId) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    // Opcional: emitir evento al servidor para actualizar estado
    emitEvent('ORDER_COMPLETED', { orderId, status: 'READY' });
  };

  const renderOrder = ({ item }) => (
    <OrderCard item={item} isNew={newOrderIds.has(item.id)} onComplete={handleComplete} />
  );

  return (
    <View style={styles.container}>
      {/* ── Header con badge de conexión ── */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="flame-outline" size={28} color={PremiumTheme.colors.accent} />
          <Text style={styles.headerTitle}>COLA DE COCINA</Text>
        </View>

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
        <Text style={styles.roleLabel}>COCINERO</Text>
      </View>

      {/* ── Divider ── */}
      <View style={styles.divider} />

      {/* ── Contador de pedidos activos ── */}
      <View style={styles.sectionHeader}>
        <Ionicons name="timer-outline" size={18} color={PremiumTheme.colors.accent} />
        <Text style={styles.sectionTitle}>Pedidos Activos</Text>
        <View style={[
          styles.orderCountBadge,
          orders.length > 0 && styles.orderCountActive
        ]}>
          <Text style={styles.orderCountText}>{orders.length}</Text>
        </View>
      </View>

      {/* ── Lista de pedidos ── */}
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={48} color={PremiumTheme.colors.disabled} />
            <Text style={styles.emptyTitle}>Sin pedidos pendientes</Text>
            <Text style={styles.emptySubtitle}>
              Los pedidos de comida aparecerán aquí automáticamente cuando los clientes realicen sus órdenes.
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

  // ── Connection Badge ──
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
  orderCountBadge: {
    backgroundColor: PremiumTheme.colors.disabled,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center'
  },
  orderCountActive: {
    backgroundColor: PremiumTheme.colors.accent
  },
  orderCountText: {
    color: PremiumTheme.colors.background,
    fontSize: 12,
    fontWeight: 'bold'
  },

  // ── Order Cards ──
  listContainer: {
    paddingBottom: 20
  },
  orderCard: {
    backgroundColor: PremiumTheme.colors.surface,
    padding: PremiumTheme.spacing.md,
    borderRadius: 14,
    marginBottom: PremiumTheme.spacing.sm + 4,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  orderIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  orderId: {
    color: PremiumTheme.colors.accent,
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  deliveryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5
  },
  deliveryText: {
    fontSize: 11,
    fontWeight: '600'
  },

  // ── Client Info ──
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10
  },
  clientName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    fontWeight: '600',
    flex: 1
  },
  orderTime: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11
  },

  // ── Card Divider ──
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 10
  },

  // ── Items ──
  itemsContainer: {
    marginBottom: 0
  },
  itemsLabel: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 8
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1
  },
  quantityBadge: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6
  },
  quantityText: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: 'bold'
  },
  itemName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    flex: 1
  },
  itemPrice: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeBody
  },

  // ── Footer ──
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  totalLabel: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 2
  },
  totalAmount: {
    color: PremiumTheme.colors.accent,
    fontSize: 20,
    fontWeight: 'bold'
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PremiumTheme.colors.success,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    shadowColor: PremiumTheme.colors.success,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3
  },
  completeButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }]
  },
  completeButtonText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 13,
    letterSpacing: 1
  },

  // ── Empty State ──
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
  }
});
