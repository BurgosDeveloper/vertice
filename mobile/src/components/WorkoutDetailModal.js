import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from './PremiumInput';

const VideoPlayer = ({ videoUrl }) => {
  if (!videoUrl) {
    return (
      <View style={styles.videoPlaceholder}>
        <Ionicons name="videocam-off-outline" size={36} color={PremiumTheme.colors.disabled} />
        <Text style={styles.videoPlaceholderText}>No hay video demostrativo disponible</Text>
      </View>
    );
  }

  try {
    const player = useVideoPlayer(videoUrl, p => {
      p.loop = true;
      p.play();
    });

    return (
      <VideoView
        player={player}
        style={styles.video}
        allowsFullscreen
        allowsPictureInPicture
        contentFit="contain"
      />
    );
  } catch (e) {
    console.warn("VideoPlayer error:", e);
    return (
      <View style={styles.videoPlaceholder}>
        <Ionicons name="alert-circle-outline" size={36} color={PremiumTheme.colors.error} />
        <Text style={styles.videoPlaceholderText}>Error al cargar el reproductor de video</Text>
      </View>
    );
  }
};

export const WorkoutDetailModal = ({ visible, workout, onClose, onLogSubmit }) => {
  if (!workout) return null;

  const [setsDone, setSetsDone] = useState('4');
  const [repsDone, setRepsDone] = useState('12');
  const [weightDone, setWeightDone] = useState('0');
  const [showLogForm, setShowLogForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible && workout) {
      setSetsDone(String(workout.sets || 4));
      setRepsDone(String(workout.reps || '12').replace(/\D/g, '') || '12');
      setWeightDone('0');
      setShowLogForm(false);
    }
  }, [visible, workout]);

  const handleLogProgress = async () => {
    const s = parseInt(setsDone);
    const r = parseInt(repsDone);
    const w = parseFloat(weightDone);

    if (isNaN(s) || s <= 0) {
      Alert.alert('Error', 'Series debe ser un número mayor a cero.');
      return;
    }
    if (isNaN(r) || r <= 0) {
      Alert.alert('Error', 'Repeticiones debe ser un número mayor a cero.');
      return;
    }
    if (isNaN(w) || w < 0) {
      Alert.alert('Error', 'El peso no puede ser negativo.');
      return;
    }

    try {
      setSubmitting(true);
      if (onLogSubmit) {
        await onLogSubmit(workout.workoutId || workout.id, s, r, w);
        Alert.alert(
          '¡Felicitaciones!',
          'Tu progreso ha sido registrado en tu panel de estadísticas.',
          [{ text: 'OK', onPress: onClose }]
        );
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo guardar tu progreso.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              {workout.title ? workout.title.toUpperCase() : 'DETALLE DE EJERCICIO'}
            </Text>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={PremiumTheme.colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Cover Image */}
            {workout.imageUrl ? (
              <View style={styles.imageContainer}>
                <Image
                  source={{ uri: workout.imageUrl }}
                  style={styles.coverImage}
                  contentFit="cover"
                  transition={200}
                />
                <View style={styles.imageOverlay}>
                  <Text style={styles.muscleBadge}>{workout.targetMuscle?.toUpperCase()}</Text>
                </View>
              </View>
            ) : null}

            {/* Video Player */}
            <View style={styles.videoContainer}>
              <VideoPlayer videoUrl={workout.videoUrl} />
            </View>

            {/* Workout Info */}
            <View style={styles.infoSection}>
              {!workout.imageUrl && (
                <Text style={styles.muscleText}>{workout.targetMuscle?.toUpperCase()}</Text>
              )}
              
              {workout.sets && workout.reps && (
                <View style={styles.recommendationRow}>
                  <View style={styles.recommendationBadge}>
                    <Text style={styles.recommendationLabel}>Programado: </Text>
                    <Text style={styles.recommendationValue}>{workout.sets} Series x {workout.reps} Reps</Text>
                  </View>
                </View>
              )}

              <Text style={styles.sectionHeader}>TÉCNICA DE EJECUCIÓN</Text>
              <Text style={styles.descriptionText}>
                {workout.description || 'No hay descripción disponible para este ejercicio.'}
              </Text>

              {/* Independent Gold Advantages Badges */}
              {workout.advantages && workout.advantages.length > 0 && (
                <View style={styles.advantagesContainer}>
                  <Text style={styles.sectionHeader}>VENTAJAS PRINCIPALES</Text>
                  <View style={styles.advBadgesRow}>
                    {workout.advantages.map((adv, idx) => (
                      <View key={idx} style={styles.advBadge}>
                        <Ionicons name="flash-outline" size={12} color={PremiumTheme.colors.accent} style={{ marginRight: 4 }} />
                        <Text style={styles.advBadgeText}>{adv}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* Optional Client Progress Logger */}
            {onLogSubmit && (
              <View style={styles.loggerContainer}>
                {!showLogForm ? (
                  <Pressable style={styles.startBtn} onPress={() => setShowLogForm(true)}>
                    <Ionicons name="checkmark-done" size={20} color={PremiumTheme.colors.background} style={{ marginRight: 8 }} />
                    <Text style={styles.startBtnText}>COMPLETAR EJERCICIO</Text>
                  </Pressable>
                ) : (
                  <View style={styles.formContent}>
                    <Text style={styles.formTitle}>REGISTRAR MARCA PERSONAL</Text>
                    
                    <View style={styles.inputsRow}>
                      <View style={styles.inputWrapper}>
                        <PremiumInput
                          label="SERIES"
                          value={setsDone}
                          onChangeText={setSetsDone}
                          type="numeric"
                          icon="reload"
                        />
                      </View>
                      
                      <View style={styles.inputWrapper}>
                        <PremiumInput
                          label="REPS"
                          value={repsDone}
                          onChangeText={setRepsDone}
                          type="numeric"
                          icon="fitness-outline"
                        />
                      </View>

                      <View style={styles.inputWrapper}>
                        <PremiumInput
                          label="PESO (KG)"
                          value={weightDone}
                          onChangeText={setWeightDone}
                          type="numeric"
                          icon="barbell-outline"
                        />
                      </View>
                    </View>

                    <View style={styles.formActions}>
                      <Pressable 
                        style={[styles.formBtn, styles.formCancelBtn]} 
                        onPress={() => setShowLogForm(false)}
                      >
                        <Text style={styles.formCancelBtnText}>ATRÁS</Text>
                      </Pressable>

                      <Pressable 
                        style={[styles.formBtn, styles.formSubmitBtn]} 
                        onPress={handleLogProgress}
                        disabled={submitting}
                      >
                        {submitting ? (
                          <ActivityIndicator size="small" color={PremiumTheme.colors.background} />
                        ) : (
                          <Text style={styles.formSubmitBtnText}>CONFIRMAR</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: PremiumTheme.spacing.md
  },
  modalContent: {
    backgroundColor: '#000000',
    width: '100%',
    maxHeight: '90%',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: PremiumTheme.colors.accent,
    overflow: 'hidden',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: PremiumTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.15)',
    backgroundColor: '#000000'
  },
  modalTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 2,
    flex: 1,
    marginRight: 10
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  scrollContent: {
    padding: PremiumTheme.spacing.md,
    paddingBottom: 30
  },
  imageContainer: {
    width: '100%',
    height: 160,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: PremiumTheme.spacing.md,
    position: 'relative'
  },
  coverImage: {
    width: '100%',
    height: '100%'
  },
  imageOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)'
  },
  muscleBadge: {
    color: PremiumTheme.colors.accent,
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  videoContainer: {
    width: '100%',
    height: 180,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
    marginBottom: PremiumTheme.spacing.md
  },
  video: {
    width: '100%',
    height: '100%'
  },
  videoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: PremiumTheme.spacing.md
  },
  videoPlaceholderText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    marginTop: 6,
    textAlign: 'center'
  },
  infoSection: {
    marginBottom: PremiumTheme.spacing.md
  },
  muscleText: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 8
  },
  recommendationRow: {
    flexDirection: 'row',
    marginBottom: 12
  },
  recommendationBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(214, 175, 55, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.15)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6
  },
  recommendationLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10
  },
  recommendationValue: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 10
  },
  sectionHeader: {
    color: PremiumTheme.colors.accent,
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 8
  },
  descriptionText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
    opacity: 0.9
  },
  advantagesContainer: {
    marginTop: 4
  },
  advBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4
  },
  advBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 175, 55, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  advBadgeText: {
    color: PremiumTheme.colors.accent,
    fontSize: 9,
    fontWeight: 'bold'
  },
  loggerContainer: {
    marginTop: PremiumTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: PremiumTheme.spacing.md
  },
  startBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center'
  },
  startBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    letterSpacing: 1,
    fontSize: 13
  },
  formContent: {
    width: '100%'
  },
  formTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 12
  },
  inputsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%'
  },
  inputWrapper: {
    width: '31%'
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: PremiumTheme.spacing.xs
  },
  formBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  formCancelBtn: {
    borderColor: PremiumTheme.colors.disabled,
    borderWidth: 1,
    marginRight: 6
  },
  formCancelBtnText: {
    color: PremiumTheme.colors.textSecondary,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 0.5
  },
  formSubmitBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    marginLeft: 6
  },
  formSubmitBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 0.5
  }
});
