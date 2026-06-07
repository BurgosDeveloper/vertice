import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  FadeInDown,
  FadeIn,
  Layout,
} from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../utils/api';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ── PremiumTooltip ──
const PremiumTooltip = () => (
  <Animated.View entering={FadeIn.duration(500).delay(300)} style={styles.tooltip}>
    <Ionicons name="information-circle-outline" size={18} color={PremiumTheme.colors.accent} />
    <Text style={styles.tooltipText}>
      Tu pedido será validado por un administrador antes de procesarse. Recibirás una notificación en tiempo real cuando sea aprobado.
    </Text>
  </Animated.View>
);

// ── Pill Button Selector ──
const PillSelector = ({ options, selected, onSelect }) => (
  <View style={styles.pillRow}>
    {options.map((option) => {
      const isActive = selected === option.value;
      return (
        <Pressable
          key={option.value}
          onPress={() => onSelect(option.value)}
          style={[styles.pill, isActive ? styles.pillActive : styles.pillInactive]}
        >
          {option.icon && (
            <Ionicons
              name={option.icon}
              size={15}
              color={isActive ? '#000' : PremiumTheme.colors.accent}
            />
          )}
          <Text style={[styles.pillText, isActive ? styles.pillTextActive : styles.pillTextInactive]}>
            {option.label}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

// ── Cart Item Row ──
const CartItemRow = ({ item, index, onUpdateQuantity, onRemove }) => {
  const minusScale = useSharedValue(1);
  const plusScale = useSharedValue(1);

  const animatedMinusStyle = useAnimatedStyle(() => ({
    transform: [{ scale: minusScale.value }],
  }));
  const animatedPlusStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusScale.value }],
  }));

  const handleMinus = () => {
    minusScale.value = withSequence(withSpring(0.8), withSpring(1));
    onUpdateQuantity(item.id, -1);
  };

  const handlePlus = () => {
    plusScale.value = withSequence(withSpring(0.8), withSpring(1));
    onUpdateQuantity(item.id, 1);
  };

  const subtotal = item.price * item.quantity;

  return (
    <Animated.View
      entering={FadeInDown.duration(350).delay(index * 60).springify().damping(14)}
      layout={Layout.springify()}
      style={styles.cartItem}
    >
      <View style={styles.cartItemTop}>
        <View style={styles.cartItemInfo}>
          <Text style={styles.cartItemName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.cartItemPrice}>${item.price.toFixed(2)} c/u</Text>
        </View>
        <Pressable onPress={() => onRemove(item.id)} style={styles.removeButton}>
          <Ionicons name="trash-outline" size={16} color={PremiumTheme.colors.error} />
        </Pressable>
      </View>

      <View style={styles.cartItemBottom}>
        {/* Quantity controls */}
        <View style={styles.quantityControls}>
          <AnimatedPressable onPress={handleMinus} style={[styles.quantityButton, animatedMinusStyle]}>
            <Ionicons name="remove" size={16} color={PremiumTheme.colors.accent} />
          </AnimatedPressable>
          <Text style={styles.quantityText}>{item.quantity}</Text>
          <AnimatedPressable onPress={handlePlus} style={[styles.quantityButton, animatedPlusStyle]}>
            <Ionicons name="add" size={16} color={PremiumTheme.colors.accent} />
          </AnimatedPressable>
        </View>
        <Text style={styles.cartItemSubtotal}>${subtotal.toFixed(2)}</Text>
      </View>
    </Animated.View>
  );
};

// ── Pantalla del Carrito ──
export const CartScreen = ({ navigation }) => {
  const { token } = useAuth();
  const { cartItems, cartType, updateQuantity, removeFromCart, clearCart, getCartTotal, getCartCount } = useCart();
  const [delivery, setDelivery] = useState('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [submitting, setSubmitting] = useState(false);

  const total = getCartTotal();
  const count = getCartCount();
  const isEmpty = cartItems.length === 0;

  const handleRemove = useCallback((itemId) => {
    removeFromCart(itemId);
  }, [removeFromCart]);

  const handleUpdateQuantity = useCallback((itemId, change) => {
    updateQuantity(itemId, change);
  }, [updateQuantity]);

  const handleConfirm = async () => {
    if (isEmpty) return;

    setSubmitting(true);
    try {
      const result = await apiRequest('/orders', {
        method: 'POST',
        body: {
          type: cartType,
          delivery,
          paymentMethod,
          items: cartItems.map((i) => ({ id: i.id, quantity: i.quantity })),
        },
      }, token);

      if (result.status === 'success') {
        Alert.alert(
          '✨ Pedido Enviado',
          'Tu pedido ha sido registrado exitosamente. Un administrador lo validará pronto.',
          [{
            text: 'Ir al Catálogo',
            onPress: () => {
              clearCart();
              if (navigation && navigation.navigate) {
                navigation.navigate('Catálogo');
              }
            },
          }]
        );
      } else {
        Alert.alert('Error', result.message || 'No se pudo procesar el pedido.');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Error al enviar el pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Empty State ──
  if (isEmpty) {
    return (
      <View style={styles.container}>
        <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
          <Ionicons name="cart-outline" size={26} color={PremiumTheme.colors.accent} />
          <Text style={styles.headerTitle}>MI CARRITO</Text>
        </Animated.View>

        <View style={styles.emptyContainer}>
          <Animated.View entering={FadeInDown.duration(500).springify()}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="bag-outline" size={52} color={PremiumTheme.colors.disabled} />
            </View>
          </Animated.View>
          <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
          <Text style={styles.emptySubtitle}>
            Explora nuestro menú nutricional y tienda oficial para agregar productos.
          </Text>
          <Pressable
            onPress={() => navigation && navigation.navigate('Catálogo')}
            style={styles.exploreCta}
          >
            <Ionicons name="storefront-outline" size={18} color="#000" />
            <Text style={styles.exploreCtaText}>Explorar Catálogo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ── Cart with Items ──
  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <Ionicons name="cart-outline" size={26} color={PremiumTheme.colors.accent} />
        <Text style={styles.headerTitle}>MI CARRITO</Text>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>{count}</Text>
        </View>
      </Animated.View>

      {/* Cart type label */}
      <View style={styles.cartTypeRow}>
        <Ionicons
          name={cartType === 'FOOD' ? 'restaurant-outline' : 'bag-outline'}
          size={14}
          color={PremiumTheme.colors.accent}
        />
        <Text style={styles.cartTypeLabel}>
          {cartType === 'FOOD' ? 'Menú Nutricional' : 'Tienda Oficial'}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Cart Items */}
        {cartItems.map((item, index) => (
          <CartItemRow
            key={item.id}
            item={item}
            index={index}
            onUpdateQuantity={handleUpdateQuantity}
            onRemove={handleRemove}
          />
        ))}

        {/* Divider */}
        <View style={styles.divider} />

        {/* ── Checkout Form ── */}
        <Animated.View entering={FadeIn.duration(400).delay(200)}>
          {/* Delivery Method */}
          <View style={styles.sectionHeader}>
            <Ionicons name="bicycle-outline" size={18} color={PremiumTheme.colors.accent} />
            <Text style={styles.sectionTitle}>Método de Entrega</Text>
          </View>
          <PillSelector
            options={[
              { value: 'DELIVERY', label: 'Delivery', icon: 'car-outline' },
              { value: 'DINE_IN', label: 'Comer en Sitio', icon: 'location-outline' },
            ]}
            selected={delivery}
            onSelect={setDelivery}
          />

          {/* Payment Method */}
          <View style={[styles.sectionHeader, { marginTop: PremiumTheme.spacing.lg }]}>
            <Ionicons name="card-outline" size={18} color={PremiumTheme.colors.accent} />
            <Text style={styles.sectionTitle}>Método de Pago</Text>
          </View>
          <PillSelector
            options={[
              { value: 'CASH', label: 'Efectivo en Recepción', icon: 'cash-outline' },
              { value: 'TRANSFER', label: 'Transferencia', icon: 'swap-horizontal-outline' },
            ]}
            selected={paymentMethod}
            onSelect={setPaymentMethod}
          />

          {/* Order Summary */}
          <View style={styles.summaryBox}>
            <Text style={styles.summaryTitle}>RESUMEN DEL PEDIDO</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Artículos ({count})</Text>
              <Text style={styles.summaryValue}>${total.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryTotalLabel}>TOTAL</Text>
              <Text style={styles.summaryTotalValue}>${total.toFixed(2)}</Text>
            </View>
          </View>

          {/* Confirm Button */}
          <Pressable
            onPress={handleConfirm}
            disabled={submitting}
            style={[styles.confirmButton, submitting && styles.confirmButtonDisabled]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#000" />
                <Text style={styles.confirmButtonText}>CONFIRMAR PEDIDO</Text>
              </>
            )}
          </Pressable>

          {/* Premium Tooltip */}
          <PremiumTooltip />
        </Animated.View>
      </ScrollView>
    </View>
  );
};

// ── Styles ──
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background,
    paddingTop: 60,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.sm,
  },
  headerTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
  },
  headerBadge: {
    backgroundColor: PremiumTheme.colors.accent,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  headerBadgeText: {
    color: '#000',
    fontSize: 11,
    fontWeight: 'bold',
  },

  // Cart type
  cartTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.md,
  },
  cartTypeLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Scroll
  scrollContent: {
    paddingHorizontal: PremiumTheme.spacing.md,
    paddingBottom: 40,
  },

  // Cart Item
  cartItem: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.12)',
    padding: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.sm,
  },
  cartItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  cartItemInfo: {
    flex: 1,
    marginRight: 8,
  },
  cartItemName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginBottom: 2,
  },
  cartItemPrice: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeCaption,
  },
  removeButton: {
    padding: 6,
    backgroundColor: 'rgba(207, 102, 121, 0.1)',
    borderRadius: 8,
  },
  cartItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  // Quantity Controls
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    borderRadius: 20,
    overflow: 'hidden',
  },
  quantityButton: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 24,
    textAlign: 'center',
  },
  cartItemSubtotal: {
    color: PremiumTheme.colors.accent,
    fontSize: 15,
    fontWeight: 'bold',
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    marginVertical: PremiumTheme.spacing.lg,
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: PremiumTheme.spacing.sm + 2,
  },
  sectionTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },

  // Pill Selector
  pillRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 25,
    gap: 6,
  },
  pillActive: {
    backgroundColor: PremiumTheme.colors.accent,
  },
  pillInactive: {
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    backgroundColor: 'transparent',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  pillTextActive: {
    color: '#000',
  },
  pillTextInactive: {
    color: PremiumTheme.colors.accent,
  },

  // Summary Box
  summaryBox: {
    backgroundColor: PremiumTheme.colors.surfaceVariant,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    padding: PremiumTheme.spacing.md,
    marginTop: PremiumTheme.spacing.lg,
    marginBottom: PremiumTheme.spacing.md,
  },
  summaryTitle: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: PremiumTheme.spacing.sm + 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 13,
  },
  summaryValue: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 8,
  },
  summaryTotalLabel: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  summaryTotalValue: {
    color: PremiumTheme.colors.accent,
    fontSize: 20,
    fontWeight: 'bold',
  },

  // Confirm Button
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: PremiumTheme.spacing.md,
  },
  confirmButtonDisabled: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: '#000',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 1.2,
  },

  // Premium Tooltip
  tooltip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    borderRadius: 12,
    padding: PremiumTheme.spacing.md - 2,
    gap: 10,
    marginBottom: PremiumTheme.spacing.lg,
  },
  tooltipText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: PremiumTheme.spacing.lg,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: PremiumTheme.colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
  },
  emptyTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: '600',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: PremiumTheme.colors.disabled,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: PremiumTheme.spacing.lg,
  },
  exploreCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  exploreCtaText: {
    color: '#000',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
