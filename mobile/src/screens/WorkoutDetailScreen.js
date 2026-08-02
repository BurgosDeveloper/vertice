import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert, ActivityIndicator, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { PremiumTooltip } from '../components/PremiumTooltip';
import { PremiumInput } from '../components/PremiumInput';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

// Helper to extract YouTube video ID from various YouTube URL formats
const getYouTubeVideoId = (url) => {
  if (!url || typeof url !== 'string') return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2] && match[2].length === 11) ? match[2] : null;
};

// Import expo-video safely
let useVideoPlayer = null;
let VideoView = null;
try {
  const expoVideo = require('expo-video');
  useVideoPlayer = expoVideo.useVideoPlayer;
  VideoView = expoVideo.VideoView;
} catch (e) {
  console.warn('expo-video could not be loaded dynamically:', e);
}

export const WorkoutDetailScreen = ({ route, navigation }) => {
  const { token } = useAuth();
  const {
    workoutId,
    title,
    description,
    videoUrl,
    imageUrl,
    advantages,
    targetMuscle,
    sets: recommendedSets,
    reps: recommendedReps
  } = route.params;

  // Form logs states
  const [setsDone, setSetsDone] = useState(String(recommendedSets || 4));
  const [repsDone, setRepsDone] = useState(String(recommendedReps || '12').replace(/\D/g, '') || '12');
  const [weightDone, setWeightDone] = useState('0');
  const [showLogForm, setShowLogForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Video Setup
  const ytVideoId = getYouTubeVideoId(videoUrl);
  const isDirectVideo = videoUrl && (videoUrl.includes('.mp4') || videoUrl.includes('.mov') || videoUrl.includes('.m3u8') || videoUrl.includes('cloudinary.com'));

  let player = null;
  if (useVideoPlayer && isDirectVideo) {
    try {
      player = useVideoPlayer(videoUrl, p => {
        p.loop = true;
        p.play();
      });
    } catch (err) {
      console.warn('Error initiating video player:', err);
    }
  }

  const handleOpenExternalVideo = (url) => {
    if (!url) return;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'No se pudo abrir la dirección del video.');
    });
  };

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
      const res = await apiRequest('/routines/workouts/log', {
        method: 'POST',
        body: {
          workoutId,
          sets: s,
          reps: r,
          weight: w
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert(
          '¡Felicitaciones!',
          'Tu progreso ha sido registrado en tu panel de estadísticas.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo guardar tu progreso.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Navigation */}
      <View style={styles.navHeader}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={PremiumTheme.colors.accent} />
          <Text style={styles.backBtnText}>VOLVER</Text>
        </Pressable>
        
        <PremiumTooltip 
          text="Completa este ejercicio realizando las series programadas. Al terminar, introduce tus marcas reales y pulsa CONFIRMAR."
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Hero Cover Image */}
        {imageUrl ? (
          <Animated.View entering={FadeInUp.duration(600)} style={styles.heroContainer}>
            <Image
              source={{ uri: imageUrl }}
              style={styles.heroImage}
              contentFit="cover"
              transition={400}
            />
            <View style={styles.heroOverlay}>
              <Text style={styles.heroMuscle}>{targetMuscle.toUpperCase()}</Text>
              <Text style={styles.heroTitle}>{title}</Text>
            </View>
          </Animated.View>
        ) : null}

        {/* Video Player Section */}
        <Animated.View entering={FadeInUp.duration(600).delay(imageUrl ? 200 : 0)} style={styles.videoContainer}>
          {VideoView && player && isDirectVideo ? (
            <VideoView
              player={player}
              style={styles.video}
              allowsFullscreen
              allowsPictureInPicture
            />
          ) : ytVideoId ? (
            <Pressable style={styles.ytCardContainer} onPress={() => handleOpenExternalVideo(videoUrl)}>
              <Image
                source={{ uri: `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg` }}
                style={styles.ytThumbnail}
                contentFit="cover"
              />
              <View style={styles.ytOverlay}>
                <View style={styles.ytBadge}>
                  <Ionicons name="logo-youtube" size={16} color="#FF0000" style={{ marginRight: 4 }} />
                  <Text style={styles.ytBadgeText}>YOUTUBE VIDEO</Text>
                </View>
                <View style={styles.ytPlayButton}>
                  <Ionicons name="play" size={32} color={PremiumTheme.colors.background} style={{ marginLeft: 3 }} />
                </View>
                <Text style={styles.ytPlayNotice}>Toca para ver en YouTube</Text>
              </View>
            </Pressable>
          ) : videoUrl ? (
            <Pressable style={styles.ytCardContainer} onPress={() => handleOpenExternalVideo(videoUrl)}>
              <View style={[styles.ytOverlay, { backgroundColor: 'rgba(18,18,18,0.92)' }]}>
                <Ionicons name="play-circle-outline" size={54} color={PremiumTheme.colors.accent} />
                <Text style={styles.videoPlaceholderText}>{title}</Text>
                <Text style={styles.videoUrlFallback} numberOfLines={1}>{videoUrl}</Text>
                <View style={[styles.ytPlayButton, { marginTop: 12, width: 44, height: 44, borderRadius: 22 }]}>
                  <Ionicons name="open-outline" size={20} color={PremiumTheme.colors.background} />
                </View>
                <Text style={styles.ytPlayNotice}>Toca para abrir video externo</Text>
              </View>
            </Pressable>
          ) : (
            <View style={styles.videoPlaceholder}>
              <Ionicons name="videocam-off-outline" size={48} color={PremiumTheme.colors.disabled} />
              <Text style={styles.videoPlaceholderText}>Sin video asignado</Text>
            </View>
          )}
        </Animated.View>

        {/* Workout Details Card */}
        <Animated.View entering={FadeInDown.duration(600).delay(300)} style={styles.detailCard}>
          {!imageUrl && <Text style={styles.muscleLabel}>{targetMuscle.toUpperCase()}</Text>}
          {!imageUrl && <Text style={styles.title}>{title}</Text>}
          
          <View style={styles.recommendationRow}>
            <View style={styles.recommendationBadge}>
              <Text style={styles.recommendationLabel}>Recomendado: </Text>
              <Text style={styles.recommendationValue}>{recommendedSets} Series x {recommendedReps} Reps</Text>
            </View>
          </View>

          <Text style={styles.descriptionHeader}>TÉCNICA DE EJECUCIÓN:</Text>
          <Text style={styles.descriptionText}>{description}</Text>

          <Text style={styles.advantagesHeader}>VENTAJAS PRINCIPALES:</Text>
          {advantages && advantages.length > 0 ? (
            advantages.map((adv, idx) => (
              <View key={idx} style={styles.advantageItem}>
                <Ionicons name="flash" size={14} color={PremiumTheme.colors.accent} style={{ marginRight: 8, marginTop: 2 }} />
                <Text style={styles.advantageText}>{adv}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.advantageText}>Mejora la fuerza general y desarrollo de masa muscular.</Text>
          )}
        </Animated.View>

        {/* Progress Logger Section */}
        <Animated.View entering={FadeInDown.duration(600).delay(500)} style={styles.loggerCard}>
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
        </Animated.View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background
  },
  navHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingBottom: PremiumTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: PremiumTheme.colors.border
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4
  },
  backBtnText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1,
    marginLeft: 4
  },
  scrollContent: {
    padding: PremiumTheme.spacing.lg,
    paddingBottom: 40
  },
  heroContainer: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: PremiumTheme.spacing.md,
    position: 'relative'
  },
  heroImage: {
    width: '100%',
    height: '100%'
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)'
  },
  heroMuscle: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 2
  },
  heroTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 18,
    fontWeight: 'bold'
  },
  videoContainer: {
    width: '100%',
    height: 220,
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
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
    color: PremiumTheme.colors.textPrimary,
    fontWeight: 'bold',
    marginTop: 8,
    fontSize: 14
  },
  videoUrlFallback: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    marginTop: 4,
    width: '80%',
    textAlign: 'center'
  },
  ytCardContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center'
  },
  ytThumbnail: {
    width: '100%',
    height: '100%'
  },
  ytOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16
  },
  ytBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)'
  },
  ytBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  ytPlayButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: PremiumTheme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8
  },
  ytPlayNotice: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 10,
    letterSpacing: 0.5,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3
  },
  detailCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.md
  },
  muscleLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 2
  },
  title: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle - 2,
    fontWeight: 'bold',
    marginBottom: PremiumTheme.spacing.sm
  },
  recommendationRow: {
    flexDirection: 'row',
    marginBottom: 16
  },
  recommendationBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(214, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.2)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6
  },
  recommendationLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11
  },
  recommendationValue: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 11
  },
  descriptionHeader: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 6
  },
  descriptionText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 20
  },
  advantagesHeader: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 8
  },
  advantageItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8
  },
  advantageText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 12,
    flex: 1,
    lineHeight: 18
  },
  loggerCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.accent,
    padding: PremiumTheme.spacing.md,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4
  },
  startBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 14,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center'
  },
  startBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    letterSpacing: 1,
    fontSize: 14
  },
  formContent: {
    width: '100%'
  },
  formTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 15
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
    marginTop: PremiumTheme.spacing.sm
  },
  formBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  formCancelBtn: {
    borderColor: PremiumTheme.colors.disabled,
    borderWidth: 1,
    marginRight: 8
  },
  formCancelBtnText: {
    color: PremiumTheme.colors.textSecondary,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  formSubmitBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    marginLeft: 8
  },
  formSubmitBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    letterSpacing: 1
  }
});
