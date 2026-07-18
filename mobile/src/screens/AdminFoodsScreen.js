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
  Switch,
  TextInput,
  Image,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from '../components/PremiumInput';
import { NeonTitle } from '../components/NeonTitle';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown } from 'react-native-reanimated';

export const AdminFoodsScreen = ({ navigation }) => {
  const { token } = useAuth();
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [recipe, setRecipe] = useState('');
  const [ingredients, setIngredients] = useState(['']);
  const [description, setDescription] = useState('');
  const [advantagesText, setAdvantagesText] = useState('');
  const [price, setPrice] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [category, setCategory] = useState('Almuerzo');
  
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchFoods();
  }, []);

  const fetchFoods = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/foods', { method: 'GET' }, token);
      if (res.status === 'success') {
        setFoods(res.data || []);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudieron cargar los platos.');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setRecipe('');
    setIngredients(['']);
    setDescription('');
    setAdvantagesText('');
    setPrice('');
    setIsAvailable(true);
    setCategory('Almuerzo');
    setImageUrl('');
    setImagePreview(null);
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (food) => {
    setEditingId(food.id);
    setName(food.name);
    setRecipe(food.recipe);
    setIngredients(food.ingredients && food.ingredients.length > 0 ? food.ingredients : ['']);
    setDescription(food.description);
    setAdvantagesText(food.advantages ? food.advantages.join(', ') : '');
    setPrice(food.price.toString());
    setIsAvailable(food.isAvailable !== false);
    setCategory(food.category || 'Almuerzo');
    setImageUrl(food.imageUrl || '');
    setImagePreview(food.imageUrl || null);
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
            setImageUrl(asset.uri);
          }
        } catch (uploadErr) {
          console.warn('Upload error:', uploadErr);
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
    if (!recipe.trim() || recipe.length < 5) tempErrors.recipe = 'Mínimo 5 caracteres.';
    if (!description.trim() || description.length < 5) tempErrors.description = 'Mínimo 5 caracteres.';
    if (!price.trim() || parseFloat(price) <= 0 || isNaN(parseFloat(price))) tempErrors.price = 'Monto positivo válido.';
    if (!advantagesText.trim()) tempErrors.advantages = 'Al menos una ventaja.';

    // Check ingredients
    const validIngredients = ingredients.filter(i => i.trim().length > 0);
    if (validIngredients.length === 0) {
      tempErrors.ingredients = 'Debe agregar al menos un ingrediente válido.';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setSubmitting(true);

    const advantages = advantagesText
      .split(',')
      .map(item => item.trim())
      .filter(item => item.length > 0);

    const validIngredients = ingredients
      .map(item => item.trim())
      .filter(item => item.length > 0);

    const body = {
      name,
      recipe,
      ingredients: validIngredients,
      description,
      advantages,
      price: parseFloat(price),
      isAvailable,
      category,
      imageUrl: imageUrl || imagePreview
    };

    try {
      if (editingId) {
        const res = await apiRequest(`/foods/${editingId}`, {
          method: 'PUT',
          body
        }, token);
        if (res.status === 'success') {
          Alert.alert('Éxito', 'Plato actualizado correctamente.');
          fetchFoods();
          setModalVisible(false);
        }
      } else {
        const res = await apiRequest('/foods', {
          method: 'POST',
          body
        }, token);
        if (res.status === 'success') {
          Alert.alert('Éxito', 'Plato creado correctamente.');
          fetchFoods();
          setModalVisible(false);
        }
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al guardar el plato.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Confirmar Eliminación',
      '¿Estás seguro de que deseas eliminar este plato? Esta acción es irreversible.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/foods/${id}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('Éxito', 'Plato eliminado correctamente.');
                fetchFoods();
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'Error al eliminar el plato.');
            }
          }
        }
      ]
    );
  };

  const renderFoodCard = ({ item, index }) => (
    <Pressable onPress={() => openEditModal(item)}>
      <Animated.View
        entering={FadeInDown.delay(index * 60).duration(450)}
        style={styles.card}
      >
        <View style={styles.cardRow}>
          {/* Foto del plato a la izquierda */}
          <View style={styles.cardImageContainer}>
            {item.imageUrl ? (
              <ExpoImage
                source={{ uri: item.imageUrl }}
                style={styles.foodImageLeft}
                contentFit="cover"
                transition={300}
              />
            ) : (
              <View style={styles.foodPlaceholderLeft}>
                <Ionicons name="restaurant-outline" size={24} color={PremiumTheme.colors.disabled} />
              </View>
            )}
          </View>

          {/* Contenido a la derecha */}
          <View style={styles.cardContentRight}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1, marginRight: 6 }}>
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

            <View style={styles.badgeLabelContainer}>
              <Text style={styles.badgeLabel}>VENTAJAS:</Text>
            </View>
            <View style={styles.badgeContainer}>
              {item.advantages && item.advantages.map((adv, idx) => (
                <View key={idx} style={styles.advantageBadge}>
                  <Ionicons name="sparkles-outline" size={10} color={PremiumTheme.colors.accent} style={{ marginRight: 4 }} />
                  <Text style={styles.advantageText} numberOfLines={1}>{adv}</Text>
                </View>
              ))}
            </View>

            <View style={styles.badgeLabelContainer}>
              <Text style={styles.badgeLabel}>INGREDIENTES:</Text>
            </View>
            <Text style={styles.cardIngredients} numberOfLines={2}>
              {item.ingredients ? item.ingredients.join(', ') : 'Ninguno'}
            </Text>

            <View style={styles.cardFooter}>
              <View style={[
                styles.availabilityBadge,
                item.isAvailable ? styles.availableBg : styles.unavailableBg
              ]}>
                <Ionicons
                  name={item.isAvailable ? 'checkmark-circle-outline' : 'close-circle-outline'}
                  size={12}
                  color={item.isAvailable ? PremiumTheme.colors.success : PremiumTheme.colors.error}
                />
                <Text style={[
                  styles.availabilityText,
                  { color: item.isAvailable ? PremiumTheme.colors.success : PremiumTheme.colors.error }
                ]}>
                  {item.isAvailable ? 'Disponible' : 'Agotado'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <NeonTitle text="COMIDAS" subtitle="GESTIÓN DE MENÚ" />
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
      ) : foods.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="restaurant-outline" size={60} color={PremiumTheme.colors.disabled} />
          <Text style={styles.emptyText}>No hay comidas registradas.</Text>
          <Pressable style={styles.emptyButton} onPress={openAddModal}>
            <Text style={styles.emptyButtonText}>REGISTRAR PRIMERO</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={foods}
          renderItem={renderFoodCard}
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
                  {editingId ? 'EDITAR PLATO' : 'NUEVO PLATO'}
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
                <Text style={styles.sectionLabel}>IMAGEN DEL PLATO (1080x1080)</Text>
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
                label="NOMBRE DEL PLATO"
                value={name}
                onChangeText={setName}
                errorMessage={errors.name}
                icon="restaurant-outline"
                tooltipText="Nombre del plato que se listará en el catálogo."
              />

              <PremiumInput
                label="PRECIO"
                value={price}
                onChangeText={setPrice}
                type="numeric"
                errorMessage={errors.price}
                icon="cash-outline"
                tooltipText="Precio decimal de venta al público."
              />

              {/* Selector de Categoría Premium */}
              <Text style={styles.sectionLabel}>CATEGORÍA</Text>
              <View style={styles.categoryPillRow}>
                {['Desayuno', 'Almuerzo', 'Cena', 'Snack'].map((cat) => {
                  const isSelected = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.categoryPill,
                        isSelected ? styles.categoryPillActive : styles.categoryPillInactive
                      ]}
                    >
                      <Text style={[
                        styles.categoryPillText,
                        isSelected ? styles.categoryPillTextActive : styles.categoryPillTextInactive
                      ]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <PremiumInput
                label="DESCRIPCIÓN BREVE"
                value={description}
                onChangeText={setDescription}
                errorMessage={errors.description}
                icon="document-text-outline"
                tooltipText="Resumen de los beneficios nutricionales (ej: Alto en proteínas)."
              />

              <PremiumInput
                label="INSTRUCCIONES / RECETA"
                value={recipe}
                onChangeText={setRecipe}
                errorMessage={errors.recipe}
                icon="receipt-outline"
                tooltipText="Cómo preparar el plato o instrucciones adicionales para cocina."
                multiline
              />

              {/* Dynamic Ingredients Section */}
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionLabel}>INGREDIENTES</Text>
                {errors.ingredients && (
                  <Text style={styles.sectionErrorText}>{errors.ingredients}</Text>
                )}
              </View>

              {ingredients.map((ingredient, index) => (
                <View key={index} style={styles.ingredientRow}>
                  <View style={styles.ingredientInputWrapper}>
                    <Ionicons name="chevron-forward-outline" size={14} color={PremiumTheme.colors.accent} style={{ marginRight: 6 }} />
                    <TextInput
                      style={styles.ingredientInput}
                      value={ingredient}
                      onChangeText={(text) => {
                        const updated = [...ingredients];
                        updated[index] = text;
                        setIngredients(updated);
                      }}
                      placeholder={`Ingrediente ${index + 1}`}
                      placeholderTextColor="#555555"
                    />
                  </View>
                  <Pressable
                    onPress={() => {
                      const updated = ingredients.filter((_, idx) => idx !== index);
                      setIngredients(updated.length > 0 ? updated : ['']);
                    }}
                    style={styles.removeIngredientBtn}
                  >
                    <Ionicons name="trash-outline" size={16} color={PremiumTheme.colors.error} />
                  </Pressable>
                </View>
              ))}

              <Pressable
                onPress={() => setIngredients([...ingredients, ''])}
                style={styles.addIngredientBtn}
              >
                <Ionicons name="add-circle-outline" size={16} color={PremiumTheme.colors.accent} />
                <Text style={styles.addIngredientText}>AGREGAR INGREDIENTE</Text>
              </Pressable>

              <View style={{ height: 16 }} />

              <PremiumInput
                label="VENTAJAS (SEPARADAS POR COMAS)"
                value={advantagesText}
                onChangeText={setAdvantagesText}
                errorMessage={errors.advantages}
                icon="star-outline"
                tooltipText="Ejemplos: Alto en Proteína, Bajo en grasa, Receta fitness"
              />

              {/* Availability Switch */}
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>DISPONIBLE PARA COMPRA</Text>
                <Switch
                  value={isAvailable}
                  onValueChange={setIsAvailable}
                  trackColor={{ false: '#2C2C2C', true: PremiumTheme.colors.accent }}
                  thumbColor={isAvailable ? '#FFFFFF' : '#555555'}
                />
              </View>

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
  cardRow: {
    flexDirection: 'row',
    padding: PremiumTheme.spacing.md,
  },
  cardImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: 'hidden',
    marginRight: PremiumTheme.spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  foodImageLeft: {
    width: '100%',
    height: '100%',
  },
  foodPlaceholderLeft: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContentRight: {
    flex: 1,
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
    marginBottom: 10
  },
  badgeLabelContainer: {
    marginBottom: 4,
    marginTop: 4
  },
  badgeLabel: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1.2
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 8
  },
  advantageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(214, 175, 55, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.15)',
    borderRadius: 15,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginRight: 8,
    marginBottom: 4
  },
  advantageText: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: '500'
  },
  cardIngredients: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-start'
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4
  },
  availableBg: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)'
  },
  unavailableBg: {
    backgroundColor: 'rgba(207, 102, 121, 0.1)'
  },
  availabilityText: {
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
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 4
  },
  sectionLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  sectionErrorText: {
    color: PremiumTheme.colors.error,
    fontSize: 11
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.sm,
    gap: 10
  },
  ingredientInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PremiumTheme.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44
  },
  ingredientInput: {
    flex: 1,
    color: PremiumTheme.colors.textPrimary,
    fontSize: 13,
    height: '100%'
  },
  removeIngredientBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(207, 102, 121, 0.1)'
  },
  addIngredientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(214, 175, 55, 0.35)',
    alignSelf: 'flex-start',
    marginTop: 4
  },
  addIngredientText: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    marginTop: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.lg
  },
  switchLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5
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
  },
  categoryPillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: PremiumTheme.spacing.md,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPillActive: {
    backgroundColor: PremiumTheme.colors.accent,
    borderColor: PremiumTheme.colors.accent,
  },
  categoryPillInactive: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  categoryPillTextActive: {
    color: '#000000',
  },
  categoryPillTextInactive: {
    color: PremiumTheme.colors.accent,
  }
});
