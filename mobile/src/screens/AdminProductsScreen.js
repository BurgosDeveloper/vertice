import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from '../components/PremiumInput';
import { NeonTitle } from '../components/NeonTitle';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown } from 'react-native-reanimated';

export const AdminProductsScreen = ({ navigation }) => {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/products', { method: 'GET' }, token);
      if (res.status === 'success') {
        setProducts(res.data || []);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setImageUrl('');
    setImagePreview(null);
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description);
    setPrice(product.price.toString());
    setStock(product.stock.toString());
    setImageUrl(product.imageUrl || '');
    setImagePreview(product.imageUrl || null);
    setErrors({});
    setModalVisible(true);
  };

  const pickCoverImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para poder seleccionar una imagen de portada.');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setImagePreview(asset.uri);

        try {
          setUploadingImage(true);
          const formData = new FormData();
          const uri = asset.uri;
          const filename = uri.split('/').pop() || 'photo.jpg';
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : `image/jpeg`;

          formData.append('file', {
            uri,
            name: filename,
            type
          });

          const uploadRes = await apiRequest('/upload/image', {
            method: 'POST',
            body: formData
          }, token);

          if (uploadRes.status === 'success' && uploadRes.data?.url) {
            setImageUrl(uploadRes.data.url);
          } else {
            // Fallback: use local URI as preview
            setImageUrl(asset.uri);
          }
        } catch (uploadErr) {
          console.warn('Upload error:', uploadErr);
          // Fallback to local
          setImageUrl(asset.uri);
        } finally {
          setUploadingImage(false);
        }
      }
    } catch (err) {
      console.error('Image picker error:', err);
    }
  };

  const validateForm = () => {
    const tempErrors = {};
    if (!name.trim() || name.length < 3) tempErrors.name = 'Mínimo 3 caracteres.';
    if (!description.trim() || description.length < 5) tempErrors.description = 'Mínimo 5 caracteres.';
    if (!price.trim() || parseFloat(price) <= 0 || isNaN(parseFloat(price))) tempErrors.price = 'Monto positivo válido.';
    if (!stock.trim() || parseInt(stock) < 0 || isNaN(parseInt(stock))) tempErrors.stock = 'Stock no negativo válido.';
    if (!imageUrl && !imagePreview) tempErrors.imageUrl = 'Imagen de portada obligatoria.';

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setSubmitting(true);

    const body = {
      name,
      description,
      price: parseFloat(price),
      stock: parseInt(stock),
      imageUrl: imageUrl || imagePreview
    };

    try {
      if (editingId) {
        const res = await apiRequest(`/products/${editingId}`, {
          method: 'PUT',
          body
        }, token);
        if (res.status === 'success') {
          Alert.alert('Éxito', 'Producto actualizado correctamente.');
          fetchProducts();
          setModalVisible(false);
        }
      } else {
        const res = await apiRequest('/products', {
          method: 'POST',
          body
        }, token);
        if (res.status === 'success') {
          Alert.alert('Éxito', 'Producto creado correctamente.');
          fetchProducts();
          setModalVisible(false);
        }
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al guardar el producto.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Confirmar Eliminación',
      '¿Estás seguro de que deseas eliminar este producto de la tienda? Esta acción es irreversible.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/products/${id}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('Éxito', 'Producto eliminado.');
                fetchProducts();
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'Error al eliminar el producto.');
            }
          }
        }
      ]
    );
  };

  const renderProductCard = ({ item, index }) => {
    const isOutOfStock = item.stock === 0;
    const getStockColor = (s) => {
      if (s === 0) return PremiumTheme.colors.error;
      if (s <= 5) return '#FFB74D';
      return PremiumTheme.colors.success;
    };

    return (
      <Pressable onPress={() => openEditModal(item)}>
        <Animated.View
          entering={FadeInDown.delay(index * 60).duration(450)}
          style={styles.card}
        >
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.cardImage} resizeMode="cover" />
          ) : (
            <View style={styles.cardImagePlaceholder}>
              <Ionicons name="bag-handle-outline" size={32} color={PremiumTheme.colors.disabled} />
            </View>
          )}

          <View style={styles.cardBody}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardPrice}>${item.price.toFixed(2)}</Text>
              </View>
              <View style={styles.actionRow}>
                <Pressable
                  style={styles.actionButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    openEditModal(item);
                  }}
                >
                  <Ionicons name="create-outline" size={20} color={PremiumTheme.colors.accent} />
                </Pressable>
                <Pressable
                  style={styles.actionButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleDelete(item.id);
                  }}
                >
                  <Ionicons name="trash-outline" size={20} color={PremiumTheme.colors.error} />
                </Pressable>
              </View>
            </View>

            <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>

            <View style={styles.cardFooter}>
              <View style={[styles.stockBadge, { backgroundColor: getStockColor(item.stock) + '15' }]}>
                <Text style={[styles.stockText, { color: getStockColor(item.stock) }]}>
                  {isOutOfStock ? 'Agotado' : `${item.stock} en stock`}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <NeonTitle text="TIENDA" subtitle="GESTIÓN DE CATÁLOGO" />
        <Pressable style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={20} color={PremiumTheme.colors.background} />
          <Text style={styles.addButtonText}>NUEVO</Text>
        </Pressable>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="bag-handle-outline" size={60} color={PremiumTheme.colors.disabled} />
          <Text style={styles.emptyText}>No hay productos registrados.</Text>
          <Pressable style={styles.emptyButton} onPress={openAddModal}>
            <Text style={styles.emptyButtonText}>REGISTRAR PRIMERO</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProductCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingId ? 'EDITAR PRODUCTO' : 'NUEVO PRODUCTO'}
                </Text>
                <Pressable onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.formContainer}
                contentContainerStyle={{ paddingBottom: 80 }}
                keyboardShouldPersistTaps="handled"
              >
              {/* Cover Image Picker */}
              <Text style={styles.sectionLabel}>IMAGEN DEL PRODUCTO (1080x1080)</Text>
              <Pressable style={styles.imagePickerBtn} onPress={pickCoverImage}>
                {uploadingImage ? (
                  <ActivityIndicator size="small" color={PremiumTheme.colors.accent} />
                ) : imagePreview ? (
                  <Image source={{ uri: imagePreview }} style={styles.imagePickerPreview} resizeMode="cover" />
                ) : (
                  <View style={styles.imagePickerPlaceholder}>
                    <Ionicons name="camera-outline" size={32} color={PremiumTheme.colors.accent} />
                    <Text style={styles.imagePickerText}>SELECCIONAR IMAGEN</Text>
                  </View>
                )}
              </Pressable>
              {errors.imageUrl && (
                <View style={styles.inlineError}>
                  <Ionicons name="alert-circle" size={14} color={PremiumTheme.colors.error} />
                  <Text style={styles.inlineErrorText}>{errors.imageUrl}</Text>
                </View>
              )}

              <PremiumInput
                label="NOMBRE DEL PRODUCTO"
                value={name}
                onChangeText={setName}
                errorMessage={errors.name}
                icon="cube-outline"
                tooltipText="Nombre único del producto físico."
              />

              <PremiumInput
                label="PRECIO"
                value={price}
                onChangeText={setPrice}
                type="numeric"
                errorMessage={errors.price}
                icon="cash-outline"
                tooltipText="Precio de venta unitario."
              />

              <PremiumInput
                label="STOCK DISPONIBLE"
                value={stock}
                onChangeText={setStock}
                type="numeric"
                errorMessage={errors.stock}
                icon="layers-outline"
                tooltipText="Cantidad de stock físico inicial."
              />

              <PremiumInput
                label="DESCRIPCIÓN"
                value={description}
                onChangeText={setDescription}
                errorMessage={errors.description}
                icon="document-text-outline"
                tooltipText="Detalles, material, sabor, tamaño, etc."
                multiline
              />

              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>CANCELAR</Text>
                </Pressable>

                <Pressable
                  style={[styles.modalButton, styles.submitButton]}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={PremiumTheme.colors.background} />
                  ) : (
                    <Text style={styles.submitButtonText}>GUARDAR</Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: PremiumTheme.spacing.lg,
    marginTop: 10,
    marginBottom: PremiumTheme.spacing.md
  },
  addButton: {
    backgroundColor: PremiumTheme.colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6
  },
  addButtonText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1,
    marginLeft: 4
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: PremiumTheme.spacing.xl
  },
  emptyText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    marginTop: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.lg
  },
  emptyButton: {
    borderColor: PremiumTheme.colors.accent,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6
  },
  emptyButtonText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  },
  listContainer: {
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingBottom: 40
  },
  card: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    marginBottom: PremiumTheme.spacing.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3
  },
  cardImage: {
    width: '100%',
    height: 160
  },
  cardImagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: PremiumTheme.colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cardBody: {
    padding: PremiumTheme.spacing.md
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8
  },
  cardTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: 'bold',
    marginBottom: 2
  },
  cardPrice: {
    color: PremiumTheme.colors.accent,
    fontSize: 15,
    fontWeight: 'bold'
  },
  actionRow: {
    flexDirection: 'row'
  },
  actionButton: {
    padding: 6,
    marginLeft: 10,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.03)'
  },
  cardDescription: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-start'
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10
  },
  stockText: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.3
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: PremiumTheme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.15)',
    maxHeight: '92%',
    paddingBottom: 30
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: PremiumTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: PremiumTheme.colors.border
  },
  modalTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 2
  },
  formContainer: {
    padding: PremiumTheme.spacing.lg
  },
  sectionLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 8
  },
  imagePickerBtn: {
    width: '100%',
    height: 160,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: PremiumTheme.colors.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.md
  },
  imagePickerPreview: {
    width: '100%',
    height: '100%',
    borderRadius: 10
  },
  imagePickerPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  imagePickerText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginTop: 8
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.sm,
    marginTop: -8
  },
  inlineErrorText: {
    color: PremiumTheme.colors.error,
    fontSize: 11,
    marginLeft: 4
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    marginBottom: 20
  },
  modalButton: {
    flex: 1,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.35)'
  },
  cancelButtonText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 13,
    letterSpacing: 1
  },
  submitButton: {
    backgroundColor: PremiumTheme.colors.accent
  },
  submitButtonText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 13,
    letterSpacing: 1
  }
});
