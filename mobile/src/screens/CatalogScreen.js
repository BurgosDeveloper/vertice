import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
  Modal,
  ScrollView,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ── Toast de confirmación animado ──
const AddedToast = ({ visible }) => {
  if (!visible) return null;
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.toast}>
      <Ionicons name="checkmark-circle" size={16} color={PremiumTheme.colors.success} />
      <Text style={styles.toastText}>Agregado</Text>
    </Animated.View>
  );
};

// ── Tarjeta de Comida ──
const FoodCard = ({ item, index, onAdd, onPress }) => {
  const buttonScale = useSharedValue(1);
  const [showToast, setShowToast] = useState(false);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleAdd = () => {
    buttonScale.value = withSequence(
      withSpring(0.8, { damping: 4 }),
      withSpring(1, { damping: 6 })
    );
    onAdd(item);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 1200);
  };

  const defaultFoodImage = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=400&fit=crop';

  return (
    <Pressable onPress={() => onPress && onPress(item)}>
      <Animated.View
        entering={FadeInDown.duration(400).delay(index * 80).springify().damping(14)}
        layout={Layout.springify()}
        style={styles.foodCard}
      >
        <View style={styles.foodCardContent}>
          <ExpoImage
            source={{ uri: item.imageUrl || defaultFoodImage }}
            style={styles.foodImage}
            contentFit="cover"
            transition={300}
          />
          <View style={styles.foodCardMiddle}>
            <Text style={styles.foodName} numberOfLines={1}>{item.name}</Text>
            {item.description ? (
              <Text style={styles.foodDescription} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
            
            <View style={styles.foodAdvantagesRow}>
              {item.advantages && item.advantages.slice(0, 2).map((adv, idx) => (
                <View key={idx} style={styles.foodAdvBadge}>
                  <Text style={styles.foodAdvText} numberOfLines={1}>{adv}</Text>
                </View>
              ))}
            </View>

            <View style={styles.foodCardBottom}>
              <Text style={styles.foodPrice}>${item.price.toFixed(2)}</Text>
              {item.isAvailable && (
                <View style={styles.availableBadge}>
                  <Ionicons name="checkmark-circle" size={10} color={PremiumTheme.colors.success} />
                  <Text style={styles.availableText}>Disponible</Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.foodCardRight}>
            <AnimatedPressable
              onPress={(e) => {
                e.stopPropagation();
                handleAdd();
              }}
              style={[styles.addButton, animatedButtonStyle]}
            >
              <Ionicons name="add" size={22} color="#000" />
            </AnimatedPressable>
            <AddedToast visible={showToast} />
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

// ── Tarjeta de Producto ──
const ProductCard = ({ item, index, onAdd, onPress }) => {
  const buttonScale = useSharedValue(1);
  const [showToast, setShowToast] = useState(false);
  const isOutOfStock = item.stock === 0;

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const getStockColor = (stock) => {
    if (stock === 0) return PremiumTheme.colors.error;
    if (stock <= 5) return '#FFB74D';
    return PremiumTheme.colors.success;
  };

  const getStockLabel = (stock) => {
    if (stock === 0) return 'Agotado';
    if (stock <= 5) return `Quedan ${stock}`;
    return `${stock} disponibles`;
  };

  const handleAdd = () => {
    if (isOutOfStock) return;
    buttonScale.value = withSequence(
      withSpring(0.8, { damping: 4 }),
      withSpring(1, { damping: 6 })
    );
    onAdd(item);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 1200);
  };

  return (
    <Pressable onPress={() => onPress && onPress(item)}>
      <Animated.View
        entering={FadeInDown.duration(400).delay(index * 80).springify().damping(14)}
        layout={Layout.springify()}
        style={styles.productCard}
      >
        {/* Image area */}
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.productImage} resizeMode="cover" />
        ) : (
          <View style={styles.productImagePlaceholder}>
            <Ionicons name="image-outline" size={36} color={PremiumTheme.colors.disabled} />
          </View>
        )}

        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.productDescription} numberOfLines={2}>{item.description}</Text>
          <View style={styles.productBottom}>
            <Text style={styles.productPrice}>${item.price.toFixed(2)}</Text>
            <View style={[styles.stockBadge, { backgroundColor: getStockColor(item.stock) + '18' }]}>
              <Text style={[styles.stockText, { color: getStockColor(item.stock) }]}>
                {getStockLabel(item.stock)}
              </Text>
            </View>
          </View>
        </View>

        {/* Add button */}
        <View style={styles.productAddArea}>
          <AnimatedPressable
            onPress={(e) => {
              e.stopPropagation();
              handleAdd();
            }}
            style={[
              styles.addButton,
              isOutOfStock && styles.addButtonDisabled,
              animatedButtonStyle,
            ]}
            disabled={isOutOfStock}
          >
            <Ionicons name="add" size={22} color={isOutOfStock ? PremiumTheme.colors.disabled : '#000'} />
          </AnimatedPressable>
          <AddedToast visible={showToast} />
        </View>
      </Animated.View>
    </Pressable>
  );
};

// ── Pantalla Principal del Catálogo ──
export const CatalogScreen = () => {
  const { token } = useAuth();
  const { addToCart } = useCart();
  const [activeTab, setActiveTab] = useState(0); // 0 = Food, 1 = Products
  const [foods, setFoods] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Category Filter state
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  // Detail Modal state
  const [selectedFood, setSelectedFood] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // Product Detail Modal state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productModalVisible, setProductModalVisible] = useState(false);

  // Animated tab underline
  const tabUnderlineX = useSharedValue(0);
  const TAB_WIDTH = (SCREEN_WIDTH - PremiumTheme.spacing.md * 2) / 2;

  const animatedUnderlineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabUnderlineX.value }],
    width: TAB_WIDTH,
  }));

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [foodsResult, productsResult] = await Promise.all([
        apiRequest('/foods', { method: 'GET' }, token),
        apiRequest('/products', { method: 'GET' }, token),
      ]);
      if (foodsResult.status === 'success') setFoods(foodsResult.data || []);
      if (productsResult.status === 'success') setProducts(productsResult.data || []);
    } catch (e) {
      console.warn('Error fetching catalog:', e);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (index) => {
    setActiveTab(index);
    tabUnderlineX.value = withTiming(index * TAB_WIDTH, { duration: 280 });
    setSelectedCategory('Todos'); // Reset filter on tab switch
  };

  const handleAddFood = (food) => {
    try {
      addToCart(food, 'FOOD');
    } catch (e) {
      Alert.alert('Carrito', e.message);
    }
  };

  const handleAddProduct = (product) => {
    try {
      addToCart(product, 'SHOP_PRODUCT');
    } catch (e) {
      Alert.alert('Carrito', e.message);
    }
  };

  const renderFoodItem = ({ item, index }) => (
    <FoodCard
      item={item}
      index={index}
      onAdd={handleAddFood}
      onPress={(food) => {
        setSelectedFood(food);
        setDetailModalVisible(true);
      }}
    />
  );

  const renderProductItem = ({ item, index }) => (
    <ProductCard
      item={item}
      index={index}
      onAdd={handleAddProduct}
      onPress={(product) => {
        setSelectedProduct(product);
        setProductModalVisible(true);
      }}
    />
  );

  const EmptyState = ({ type }) => (
    <View style={styles.emptyContainer}>
      <Ionicons
        name={type === 'food' ? 'restaurant-outline' : 'bag-outline'}
        size={52}
        color={PremiumTheme.colors.disabled}
      />
      <Text style={styles.emptyTitle}>
        {type === 'food' ? 'Sin platos disponibles' : 'Sin productos disponibles'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {type === 'food'
          ? 'El menú nutricional se actualizará pronto.'
          : 'La tienda oficial se actualizará pronto.'}
      </Text>
    </View>
  );

  const filteredFoods = selectedCategory === 'Todos'
    ? foods
    : foods.filter(f => f.category && f.category.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <Ionicons name="storefront-outline" size={26} color={PremiumTheme.colors.accent} />
        <Text style={styles.headerTitle}>CATÁLOGO</Text>
      </Animated.View>

      {/* ── Tab Selector ── */}
      <View style={styles.tabContainer}>
        <Pressable
          onPress={() => switchTab(0)}
          style={[styles.tabButton, activeTab === 0 && styles.tabButtonActive]}
        >
          <Ionicons
            name="restaurant-outline"
            size={16}
            color={activeTab === 0 ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled}
          />
          <Text style={[styles.tabText, activeTab === 0 && styles.tabTextActive]}>
            Menú Nutricional
          </Text>
        </Pressable>
        <Pressable
          onPress={() => switchTab(1)}
          style={[styles.tabButton, activeTab === 1 && styles.tabButtonActive]}
        >
          <Ionicons
            name="bag-outline"
            size={16}
            color={activeTab === 1 ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled}
          />
          <Text style={[styles.tabText, activeTab === 1 && styles.tabTextActive]}>
            Tienda Oficial
          </Text>
        </Pressable>
        {/* Animated gold underline */}
        <Animated.View style={[styles.tabUnderline, animatedUnderlineStyle]} />
      </View>

      {/* ── Content ── */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
          <Text style={styles.loadingText}>Cargando catálogo...</Text>
        </View>
      ) : activeTab === 0 ? (
        <View style={{ flex: 1 }}>
          {/* Category Selector Bar */}
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryScroll}
              contentContainerStyle={{ paddingHorizontal: PremiumTheme.spacing.md }}
            >
              {['Todos', 'Desayuno', 'Almuerzo', 'Cena', 'Snack'].map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.categoryPill,
                      isSelected && styles.categoryPillActive
                    ]}
                  >
                    <Text style={[
                      styles.categoryPillText,
                      isSelected && styles.categoryPillTextActive
                    ]}>
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <FlatList
            data={filteredFoods}
            keyExtractor={(item) => item.id}
            renderItem={renderFoodItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={<EmptyState type="food" />}
          />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={renderProductItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<EmptyState type="product" />}
        />
      )}

      {/* ── Modal de Detalle de Comida ── */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={detailModalVisible}
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {selectedFood?.name?.toUpperCase()}
              </Text>
              <Pressable onPress={() => setDetailModalVisible(false)} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalFormContainer} showsVerticalScrollIndicator={false}>
              {/* Recipe Image */}
              <ExpoImage
                source={{ uri: selectedFood?.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=400&fit=crop' }}
                style={styles.modalFoodImage}
                contentFit="cover"
                transition={300}
              />

              {/* Price, Category & Availability */}
              <View style={styles.modalInfoRow}>
                <Text style={styles.modalFoodPrice}>
                  ${selectedFood?.price?.toFixed(2)}
                </Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {selectedFood?.category && (
                    <View style={styles.modalCategoryBadge}>
                      <Text style={styles.modalCategoryText}>{selectedFood.category.toUpperCase()}</Text>
                    </View>
                  )}
                  {selectedFood?.isAvailable && (
                    <View style={styles.modalAvailableBadge}>
                      <Ionicons name="checkmark-circle" size={12} color={PremiumTheme.colors.success} />
                      <Text style={styles.modalAvailableText}>Disponible</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Description */}
              <Text style={styles.modalSectionLabel}>BENEFICIOS</Text>
              <Text style={styles.modalFoodDescription}>
                {selectedFood?.description}
              </Text>

              {/* Recipe / Instructions */}
              <Text style={styles.modalSectionLabel}>PREPARACIÓN / RECETA</Text>
              <Text style={styles.modalFoodRecipe}>
                {selectedFood?.recipe}
              </Text>

              {/* Ingredients (Ordered List with Premium Icons) */}
              <Text style={styles.modalSectionLabel}>INGREDIENTES</Text>
              {selectedFood?.ingredients && selectedFood.ingredients.length > 0 ? (
                selectedFood.ingredients.map((ing, idx) => (
                  <View key={idx} style={styles.ingredientListItem}>
                    <Ionicons name="nutrition-outline" size={14} color={PremiumTheme.colors.accent} style={{ marginRight: 8, marginTop: 2 }} />
                    <Text style={styles.ingredientText}>{ing}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.modalFoodDescription}>Sin ingredientes especificados.</Text>
              )}

              {/* Advantages */}
              <Text style={styles.modalSectionLabel}>VENTAJAS</Text>
              <View style={styles.modalAdvantagesRow}>
                {selectedFood?.advantages && selectedFood.advantages.map((adv, idx) => (
                  <View key={idx} style={styles.modalAdvBadge}>
                    <Ionicons name="sparkles-outline" size={10} color={PremiumTheme.colors.accent} style={{ marginRight: 4 }} />
                    <Text style={styles.modalAdvText}>{adv}</Text>
                  </View>
                ))}
              </View>

              {/* Add to Cart Button */}
              <Pressable
                style={[styles.modalAddButton, !selectedFood?.isAvailable && styles.modalAddButtonDisabled]}
                disabled={!selectedFood?.isAvailable}
                onPress={() => {
                  if (selectedFood) {
                    handleAddFood(selectedFood);
                    setDetailModalVisible(false);
                  }
                }}
              >
                <Ionicons name="cart-outline" size={20} color="#000" style={{ marginRight: 8 }} />
                <Text style={styles.modalAddButtonText}>AGREGAR AL CARRITO</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Modal de Detalle de Producto ── */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={productModalVisible}
        onRequestClose={() => setProductModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {selectedProduct?.name?.toUpperCase()}
              </Text>
              <Pressable onPress={() => setProductModalVisible(false)} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalFormContainer} showsVerticalScrollIndicator={false}>
              {/* Product Image */}
              {selectedProduct?.imageUrl ? (
                <Image
                  source={{ uri: selectedProduct.imageUrl }}
                  style={styles.modalFoodImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.productImagePlaceholder, { height: 200, borderRadius: 12, marginBottom: 16 }]}>
                  <Ionicons name="image-outline" size={52} color={PremiumTheme.colors.disabled} />
                </View>
              )}

              {/* Price & Stock */}
              <View style={styles.modalInfoRow}>
                <Text style={styles.modalFoodPrice}>
                  ${selectedProduct?.price?.toFixed(2)}
                </Text>
                
                <View style={[
                  styles.stockBadge,
                  {
                    backgroundColor: (selectedProduct?.stock === 0
                      ? PremiumTheme.colors.error
                      : selectedProduct?.stock <= 5
                        ? '#FFB74D'
                        : PremiumTheme.colors.success) + '18',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }
                ]}>
                  <Text style={[
                    styles.stockText,
                    {
                      color: selectedProduct?.stock === 0
                        ? PremiumTheme.colors.error
                        : selectedProduct?.stock <= 5
                          ? '#FFB74D'
                          : PremiumTheme.colors.success,
                      fontSize: 12,
                    }
                  ]}>
                    {selectedProduct?.stock === 0
                      ? 'Agotado'
                      : selectedProduct?.stock <= 5
                        ? `Quedan ${selectedProduct.stock}`
                        : `${selectedProduct?.stock} disponibles`}
                  </Text>
                </View>
              </View>

              {/* Description */}
              <Text style={styles.modalSectionLabel}>DESCRIPCIÓN DETALLADA</Text>
              <Text style={styles.modalFoodDescription}>
                {selectedProduct?.description}
              </Text>

              <View style={{ height: 20 }} />

              {/* Add to Cart Button */}
              <Pressable
                style={[styles.modalAddButton, selectedProduct?.stock === 0 && styles.modalAddButtonDisabled]}
                disabled={selectedProduct?.stock === 0}
                onPress={() => {
                  if (selectedProduct) {
                    handleAddProduct(selectedProduct);
                    setProductModalVisible(false);
                  }
                }}
              >
                <Ionicons name="cart-outline" size={20} color="#000" style={{ marginRight: 8 }} />
                <Text style={styles.modalAddButtonText}>
                  {selectedProduct?.stock === 0 ? 'AGOTADO' : 'AGREGAR AL CARRITO'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    marginBottom: PremiumTheme.spacing.md,
  },
  headerTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
  },

  // Tab Selector
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: PremiumTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    marginBottom: PremiumTheme.spacing.md,
    position: 'relative',
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  tabButtonActive: {},
  tabText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  tabTextActive: {
    color: PremiumTheme.colors.accent,
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2.5,
    backgroundColor: PremiumTheme.colors.accent,
    borderRadius: 2,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: PremiumTheme.colors.disabled,
    fontSize: PremiumTheme.typography.fontSizeCaption,
  },

  // List
  listContent: {
    paddingHorizontal: PremiumTheme.spacing.md,
    paddingBottom: 30,
  },

  // Food Card
  foodCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    padding: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.sm + 4,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  foodCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foodCardLeft: {
    flex: 1,
    marginRight: 12,
  },
  foodName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginBottom: 4,
  },
  foodDescription: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    lineHeight: 17,
    marginBottom: 8,
  },
  foodCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  foodPrice: {
    color: PremiumTheme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
  },
  availableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  availableText: {
    color: PremiumTheme.colors.success,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  foodCardRight: {
    alignItems: 'center',
  },

  // Product Card
  productCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    marginBottom: PremiumTheme.spacing.sm + 4,
    overflow: 'hidden',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  productImage: {
    width: '100%',
    height: 160,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: PremiumTheme.colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    padding: PremiumTheme.spacing.md,
    paddingBottom: PremiumTheme.spacing.sm,
  },
  productName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: 'bold',
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginBottom: 4,
  },
  productDescription: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    lineHeight: 17,
    marginBottom: 8,
  },
  productBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productPrice: {
    color: PremiumTheme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  stockText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  productAddArea: {
    position: 'absolute',
    right: PremiumTheme.spacing.md,
    bottom: PremiumTheme.spacing.md,
    alignItems: 'center',
  },

  // Add Button
  addButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: PremiumTheme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 5,
  },
  addButtonDisabled: {
    backgroundColor: PremiumTheme.colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },

  // Toast
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    marginTop: 6,
  },
  toastText: {
    color: PremiumTheme.colors.success,
    fontSize: 10,
    fontWeight: '700',
  },

  // Empty State
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: PremiumTheme.spacing.lg,
  },
  emptyTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: '600',
    marginTop: PremiumTheme.spacing.md,
    marginBottom: 6,
  },
  emptySubtitle: {
    color: PremiumTheme.colors.disabled,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    textAlign: 'center',
    lineHeight: 18,
  },
  foodImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 12,
  },
  foodCardMiddle: {
    flex: 1,
    marginRight: 8,
    justifyContent: 'center',
  },
  foodAdvantagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 6,
    marginTop: 2,
  },
  foodAdvBadge: {
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  foodAdvText: {
    color: PremiumTheme.colors.accent,
    fontSize: 9,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: PremiumTheme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.15)',
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: PremiumTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: PremiumTheme.colors.border,
  },
  modalTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    flex: 1,
    marginRight: 10,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalFormContainer: {
    padding: PremiumTheme.spacing.lg,
  },
  modalFoodImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  modalInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalFoodPrice: {
    color: PremiumTheme.colors.accent,
    fontSize: 22,
    fontWeight: 'bold',
  },
  modalAvailableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  modalAvailableText: {
    color: PremiumTheme.colors.success,
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalCategoryBadge: {
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  modalCategoryText: {
    color: PremiumTheme.colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
  },
  categoryScroll: {
    marginBottom: PremiumTheme.spacing.md,
    height: 44,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    marginRight: 8,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryPillActive: {
    backgroundColor: PremiumTheme.colors.accent,
    borderColor: PremiumTheme.colors.accent,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: PremiumTheme.colors.accent,
    letterSpacing: 0.5,
  },
  categoryPillTextActive: {
    color: '#000000',
  },
  modalSectionLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginTop: 18,
    marginBottom: 8,
  },
  modalFoodDescription: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  modalFoodRecipe: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  ingredientListItem: {
    flexDirection: 'row',
    marginBottom: 6,
    paddingLeft: 8,
  },
  ingredientNumber: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 14,
  },
  ingredientText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 14,
  },
  modalAdvantagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  modalAdvBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  modalAdvText: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  modalAddButton: {
    flexDirection: 'row',
    backgroundColor: PremiumTheme.colors.accent,
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 40,
  },
  modalAddButtonDisabled: {
    backgroundColor: PremiumTheme.colors.disabled,
  },
  modalAddButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 1,
  },
});
