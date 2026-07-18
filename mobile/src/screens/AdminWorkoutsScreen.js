import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from '../components/PremiumInput';
import { NeonTitle } from '../components/NeonTitle';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { WorkoutDetailModal } from '../components/WorkoutDetailModal';

export const AdminWorkoutsScreen = () => {
  const { token } = useAuth();
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetMuscle, setTargetMuscle] = useState('');
  const [advantagesText, setAdvantagesText] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [videoSource, setVideoSource] = useState('url'); // 'url' | 'gallery'
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState(null);

  useEffect(() => {
    fetchWorkouts();
  }, []);

  const fetchWorkouts = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/workouts', { method: 'GET' }, token);
      if (res.status === 'success') {
        setWorkouts(res.data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudieron cargar los entrenamientos.');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setVideoUrl('');
    setImageUrl('');
    setTargetMuscle('');
    setAdvantagesText('');
    setImagePreview(null);
    setVideoSource('url');
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (workout) => {
    setEditingId(workout.id);
    setTitle(workout.title);
    setDescription(workout.description);
    setVideoUrl(workout.videoUrl);
    setImageUrl(workout.imageUrl || '');
    setTargetMuscle(workout.targetMuscle);
    setAdvantagesText(workout.advantages.join(', '));
    setImagePreview(workout.imageUrl || null);
    setVideoSource('url');
    setErrors({});
    setModalVisible(true);
  };

  const pickCoverImage = async () => {
    // Request permission first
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

        // Try to upload to Cloudinary
        try {
          setUploadingImage(true);
          const formData = new FormData();
          const uriParts = asset.uri.split('/');
          const filename = uriParts[uriParts.length - 1];
          const type = asset.mimeType || 'image/jpeg';
          formData.append('file', {
            uri: asset.uri,
            name: filename,
            type: type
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
          // Fallback to mock/local
          setImageUrl(asset.uri);
        } finally {
          setUploadingImage(false);
        }
      }
    } catch (err) {
      console.error('Image picker error:', err);
    }
  };

  const pickVideoFromGallery = async () => {
    // Request permission first
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para poder seleccionar un video.');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        quality: 0.8
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        
        try {
          setUploadingVideo(true);
          const formData = new FormData();
          const uriParts = asset.uri.split('/');
          const filename = uriParts[uriParts.length - 1];
          const type = asset.mimeType || 'video/mp4';
          formData.append('file', {
            uri: asset.uri,
            name: filename,
            type: type
          });

          const uploadRes = await apiRequest('/upload/video', {
            method: 'POST',
            body: formData
          }, token);

          if (uploadRes.status === 'success' && uploadRes.data?.url) {
            setVideoUrl(uploadRes.data.url);
          } else {
            setVideoUrl(asset.uri);
          }
        } catch (uploadErr) {
          setVideoUrl(asset.uri);
        } finally {
          setUploadingVideo(false);
        }
      }
    } catch (err) {
      console.error('Video picker error:', err);
    }
  };

  const validateForm = () => {
    const tempErrors = {};
    if (!title.trim() || title.length < 3) tempErrors.title = 'Mínimo 3 caracteres.';
    if (!description.trim() || description.length < 5) tempErrors.description = 'Mínimo 5 caracteres.';
    if (!videoUrl.trim()) tempErrors.videoUrl = 'Video es requerido.';
    if (!imageUrl.trim() && !imagePreview) tempErrors.imageUrl = 'Imagen de portada obligatoria.';
    if (!targetMuscle.trim()) tempErrors.targetMuscle = 'Músculo objetivo es requerido.';
    if (!advantagesText.trim()) tempErrors.advantages = 'Al menos una ventaja.';
    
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

    const finalImageUrl = imageUrl || imagePreview || 'https://via.placeholder.com/1080x1080/121212/D4AF37?text=TU GYM';

    const body = {
      title,
      description,
      videoUrl,
      imageUrl: finalImageUrl,
      targetMuscle,
      advantages
    };

    try {
      if (editingId) {
        const res = await apiRequest(`/workouts/${editingId}`, {
          method: 'PUT',
          body
        }, token);
        if (res.status === 'success') {
          Alert.alert('Éxito', 'Ejercicio actualizado correctamente.');
          fetchWorkouts();
          setModalVisible(false);
        }
      } else {
        const res = await apiRequest('/workouts', {
          method: 'POST',
          body
        }, token);
        if (res.status === 'success') {
          Alert.alert('Éxito', 'Ejercicio creado correctamente.');
          fetchWorkouts();
          setModalVisible(false);
        }
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al guardar el ejercicio.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Confirmar Eliminación',
      '¿Estás seguro de que deseas eliminar este ejercicio? Esta acción es irreversible.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/workouts/${id}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('Éxito', 'Ejercicio eliminado.');
                fetchWorkouts();
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'Error al eliminar el ejercicio.');
            }
          }
        }
      ]
    );
  };

  const handleOpenDetailModal = (workout) => {
    setSelectedWorkout(workout);
    setDetailModalVisible(true);
  };

  const renderWorkoutCard = ({ item, index }) => (
    <Animated.View 
      entering={FadeInDown.delay(index * 80).duration(500)}
      style={styles.card}
    >
      <Pressable onPress={() => handleOpenDetailModal(item)}>
        {/* Cover Image */}
        {item.imageUrl ? (
          <View style={styles.cardImageContainer}>
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.cardImage}
              contentFit="cover"
              transition={300}
            />
            <View style={styles.cardImageOverlay}>
              <Text style={styles.cardMuscleOverlay}>{item.targetMuscle.toUpperCase()}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <View style={{ flex: 1, marginRight: 10 }}>
              {!item.imageUrl && <Text style={styles.cardMuscle}>{item.targetMuscle.toUpperCase()}</Text>}
              <Text style={styles.cardTitle}>{item.title}</Text>
            </View>
            <View style={styles.actionRow}>
              <Pressable style={styles.actionButton} onPress={(e) => { e.stopPropagation(); openEditModal(item); }}>
                <Ionicons name="create-outline" size={20} color={PremiumTheme.colors.accent} />
              </Pressable>
              <Pressable style={styles.actionButton} onPress={(e) => { e.stopPropagation(); handleDelete(item.id); }}>
                <Ionicons name="trash-outline" size={20} color={PremiumTheme.colors.error} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>
          
          <View style={styles.advantagesContainer}>
            {item.advantages.slice(0, 2).map((adv, idx) => (
              <View key={idx} style={styles.advantageBadge}>
                <Ionicons name="checkmark-circle-outline" size={12} color={PremiumTheme.colors.accent} style={{ marginRight: 4 }} />
                <Text style={styles.advantageText} numberOfLines={1}>{adv}</Text>
              </View>
            ))}
            {item.advantages.length > 2 && (
              <Text style={styles.moreText}>+{item.advantages.length - 2} más</Text>
            )}
          </View>

          <View style={styles.videoLinkRow}>
            <Ionicons name="videocam-outline" size={14} color={PremiumTheme.colors.disabled} style={{ marginRight: 4 }} />
            <Text style={styles.videoLinkText} numberOfLines={1}>{item.videoUrl}</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <NeonTitle text="EJERCICIOS" subtitle="ADMINISTRACIÓN" />
        <Pressable style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color={PremiumTheme.colors.background} />
          <Text style={styles.addButtonText}>NUEVO</Text>
        </Pressable>
      </View>

      {/* Main List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
        </View>
      ) : workouts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="fitness-outline" size={64} color={PremiumTheme.colors.disabled} />
          <Text style={styles.emptyText}>No hay ejercicios registrados.</Text>
          <Pressable style={styles.emptyButton} onPress={openAddModal}>
            <Text style={styles.emptyButtonText}>REGISTRAR PRIMERO</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={workouts}
          renderItem={renderWorkoutCard}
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
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'EDITAR EJERCICIO' : 'NUEVO EJERCICIO'}
              </Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
              {/* Cover Image Picker */}
              <Text style={styles.sectionLabel}>IMAGEN DE PORTADA (1080x1080)</Text>
              <Pressable style={styles.imagePickerBtn} onPress={pickCoverImage}>
                {uploadingImage ? (
                  <ActivityIndicator size="small" color={PremiumTheme.colors.accent} />
                ) : imagePreview ? (
                  <Image
                    source={{ uri: imagePreview }}
                    style={styles.imagePickerPreview}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.imagePickerPlaceholder}>
                    <Ionicons name="image-outline" size={36} color={PremiumTheme.colors.accent} />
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
                label="TÍTULO DEL EJERCICIO"
                value={title}
                onChangeText={setTitle}
                errorMessage={errors.title}
                icon="text"
                tooltipText="Nombre único del ejercicio de entrenamiento."
              />

              <PremiumInput
                label="MÚSCULO OBJETIVO"
                value={targetMuscle}
                onChangeText={setTargetMuscle}
                errorMessage={errors.targetMuscle}
                icon="barbell-outline"
                tooltipText="El músculo o grupo muscular principal."
              />

              <PremiumInput
                label="DESCRIPCIÓN"
                value={description}
                onChangeText={setDescription}
                errorMessage={errors.description}
                icon="document-text-outline"
                tooltipText="Instrucciones de ejecución del ejercicio."
                multiline
              />

              {/* Video Source Toggle */}
              <Text style={styles.sectionLabel}>VIDEO DEMOSTRATIVO</Text>
              <View style={styles.videoToggleRow}>
                <Pressable
                  style={[styles.videoToggleBtn, videoSource === 'url' && styles.videoToggleBtnActive]}
                  onPress={() => setVideoSource('url')}
                >
                  <Ionicons name="link-outline" size={16} color={videoSource === 'url' ? PremiumTheme.colors.background : PremiumTheme.colors.textSecondary} />
                  <Text style={[styles.videoToggleText, videoSource === 'url' && styles.videoToggleTextActive]}>URL</Text>
                </Pressable>
                <Pressable
                  style={[styles.videoToggleBtn, videoSource === 'gallery' && styles.videoToggleBtnActive]}
                  onPress={() => setVideoSource('gallery')}
                >
                  <Ionicons name="folder-outline" size={16} color={videoSource === 'gallery' ? PremiumTheme.colors.background : PremiumTheme.colors.textSecondary} />
                  <Text style={[styles.videoToggleText, videoSource === 'gallery' && styles.videoToggleTextActive]}>GALERÍA</Text>
                </Pressable>
              </View>

              {videoSource === 'url' ? (
                <PremiumInput
                  label="URL DEL VIDEO"
                  value={videoUrl}
                  onChangeText={setVideoUrl}
                  errorMessage={errors.videoUrl}
                  icon="link-outline"
                  tooltipText="Enlace directo al archivo de video MP4."
                />
              ) : (
                <View style={styles.galleryVideoSection}>
                  <Pressable style={styles.galleryVideoBtn} onPress={pickVideoFromGallery}>
                    {uploadingVideo ? (
                      <ActivityIndicator size="small" color={PremiumTheme.colors.accent} />
                    ) : (
                      <>
                        <Ionicons name="videocam-outline" size={24} color={PremiumTheme.colors.accent} />
                        <Text style={styles.galleryVideoText}>
                          {videoUrl ? 'VIDEO SELECCIONADO' : 'SELECCIONAR VIDEO'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                  {videoUrl ? (
                    <View style={styles.videoSelectedRow}>
                      <Ionicons name="checkmark-circle" size={16} color={PremiumTheme.colors.success} />
                      <Text style={styles.videoSelectedText} numberOfLines={1}>{videoUrl.split('/').pop()}</Text>
                    </View>
                  ) : null}
                  {errors.videoUrl && (
                    <View style={styles.inlineError}>
                      <Ionicons name="alert-circle" size={14} color={PremiumTheme.colors.error} />
                      <Text style={styles.inlineErrorText}>{errors.videoUrl}</Text>
                    </View>
                  )}
                </View>
              )}

              <PremiumInput
                label="VENTAJAS (SEPARADAS POR COMAS)"
                value={advantagesText}
                onChangeText={setAdvantagesText}
                errorMessage={errors.advantages}
                icon="gift-outline"
                tooltipText="Beneficios clave del ejercicio."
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
      </Modal>

      {/* Workout Detail Modal */}
      <WorkoutDetailModal
        visible={detailModalVisible}
        workout={selectedWorkout}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedWorkout(null);
        }}
      />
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
  cardImageContainer: {
    width: '100%',
    height: 160,
    position: 'relative'
  },
  cardImage: {
    width: '100%',
    height: '100%'
  },
  cardImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.65)'
  },
  cardMuscleOverlay: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5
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
  cardMuscle: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 2
  },
  cardTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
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
    marginBottom: PremiumTheme.spacing.sm
  },
  advantagesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 10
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
    marginBottom: 4,
    maxWidth: 140
  },
  advantageText: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: '500'
  },
  moreText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    marginLeft: 2,
    marginBottom: 4
  },
  videoLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    opacity: 0.5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8
  },
  videoLinkText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10
  },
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
  videoToggleRow: {
    flexDirection: 'row',
    marginBottom: PremiumTheme.spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: 3
  },
  videoToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 6
  },
  videoToggleBtnActive: {
    backgroundColor: PremiumTheme.colors.accent
  },
  videoToggleText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginLeft: 6
  },
  videoToggleTextActive: {
    color: PremiumTheme.colors.background
  },
  galleryVideoSection: {
    marginBottom: PremiumTheme.spacing.md
  },
  galleryVideoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1.5,
    borderColor: PremiumTheme.colors.border,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 20
  },
  galleryVideoText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginLeft: 8
  },
  videoSelectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8
  },
  videoSelectedText: {
    color: PremiumTheme.colors.success,
    fontSize: 11,
    marginLeft: 6,
    flex: 1
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: PremiumTheme.spacing.lg,
    marginBottom: 30
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelButton: {
    borderColor: PremiumTheme.colors.disabled,
    borderWidth: 1,
    marginRight: 10
  },
  cancelButtonText: {
    color: PremiumTheme.colors.textSecondary,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  submitButton: {
    backgroundColor: PremiumTheme.colors.accent,
    marginLeft: 10
  },
  submitButtonText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    letterSpacing: 1
  }
});
