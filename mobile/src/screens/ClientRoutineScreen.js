import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, Alert, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { NeonTitle } from '../components/NeonTitle';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown, FadeInRight, useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { WorkoutDetailModal } from '../components/WorkoutDetailModal';
import { MotiView } from 'moti';

const MEAL_TIME_ORDER = ['Desayuno', 'Almuerzo', 'Cena', 'Snacks'];
const MEAL_TIME_ICONS = {
  'Desayuno': 'sunny-outline',
  'Almuerzo': 'restaurant-outline',
  'Cena': 'moon-outline',
  'Snacks': 'cafe-outline'
};

export const ClientRoutineScreen = ({ navigation }) => {
  const { token, logout } = useAuth();
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('training'); // 'training' | 'nutrition'
  const [mealDetailVisible, setMealDetailVisible] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [workoutModalVisible, setWorkoutModalVisible] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState(null);

  const currentDayOfWeek = new Date().getDay();
  const initialDay = currentDayOfWeek === 0 ? 7 : currentDayOfWeek;
  const [selectedDay, setSelectedDay] = useState(initialDay);

  // Animated tab underline
  const tabIndicatorLeft = useSharedValue(0);
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabIndicatorLeft.value }]
  }));

  const daysConfig = [
    { num: 1, name: 'Lun', fullName: 'Lunes' },
    { num: 2, name: 'Mar', fullName: 'Martes' },
    { num: 3, name: 'Mié', fullName: 'Miércoles' },
    { num: 4, name: 'Jue', fullName: 'Jueves' },
    { num: 5, name: 'Vie', fullName: 'Viernes' },
    { num: 6, name: 'Sáb', fullName: 'Sábado' },
    { num: 7, name: 'Dom', fullName: 'Domingo' }
  ];

  useEffect(() => {
    fetchActiveRoutine();
  }, []);

  const fetchActiveRoutine = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/routines', { method: 'GET' }, token);
      if (res.status === 'success') {
        setRoutines(res.data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudo cargar tu rutina.');
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    tabIndicatorLeft.value = withTiming(tab === 'training' ? 0 : 1, { duration: 250 });
  };

  // ── TRAINING TAB DATA ──
  const getDayWorkouts = () => {
    const workoutsList = [];
    routines.forEach(routine => {
      if (routine.routineWorkouts) {
        routine.routineWorkouts.forEach(rw => {
          if (rw.dayOfWeek === selectedDay) {
            workoutsList.push({ ...rw, routineId: routine.id });
          }
        });
      }
    });
    return workoutsList;
  };

  // ── NUTRITION TAB DATA ──
  const getMealsByTime = () => {
    const meals = {};
    MEAL_TIME_ORDER.forEach(time => { meals[time] = []; });
    routines.forEach(routine => {
      if (routine.routineMeals) {
        routine.routineMeals.forEach(rm => {
          if (rm.food && meals[rm.mealTime] !== undefined) {
            // Filter by day if routineMeal specifies dayOfWeek, otherwise show on all days
            if (rm.dayOfWeek === undefined || rm.dayOfWeek === selectedDay) {
              meals[rm.mealTime].push({ ...rm, routineId: routine.id });
            }
          }
        });
      }
    });
    return meals;
  };

  const dayWorkouts = getDayWorkouts();
  const mealsByTime = getMealsByTime();
  const hasMeals = Object.values(mealsByTime).some(arr => arr.length > 0);

  const handleOpenWorkoutModal = (workoutItem) => {
    setSelectedWorkout({
      workoutId: workoutItem.workoutId,
      title: workoutItem.workout.title,
      description: workoutItem.workout.description,
      videoUrl: workoutItem.workout.videoUrl,
      imageUrl: workoutItem.workout.imageUrl || null,
      advantages: workoutItem.workout.advantages,
      targetMuscle: workoutItem.workout.targetMuscle,
      sets: workoutItem.sets,
      reps: workoutItem.reps
    });
    setWorkoutModalVisible(true);
  };

  const handleLogProgress = async (workoutId, sets, reps, weight) => {
    return apiRequest('/routines/workouts/log', {
      method: 'POST',
      body: {
        workoutId,
        sets,
        reps,
        weight
      }
    }, token);
  };

  // ── RENDER: Exercise Card ──
  const renderExerciseCard = ({ item, index }) => (
    <Animated.View
      entering={FadeInDown.delay(index * 100).springify().damping(12).mass(0.9).stiffness(110)}
    >
      <Pressable
        onPress={() => handleOpenWorkoutModal(item)}
        style={[styles.card, styles.cardPressable]}
      >
        {item.workout.imageUrl ? (
          <View style={styles.cardThumbnail}>
            <Image source={{ uri: item.workout.imageUrl }} style={styles.cardThumbnailImage} contentFit="cover" transition={300} />
          </View>
        ) : (
          <View style={[styles.cardThumbnail, styles.cardThumbnailPlaceholder]}>
            <Ionicons name="barbell-outline" size={28} color={PremiumTheme.colors.accent} />
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardMuscle}>{item.workout.targetMuscle.toUpperCase()}</Text>
          <Text style={styles.cardTitle}>{item.workout.title}</Text>
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Ionicons name="repeat-outline" size={14} color={PremiumTheme.colors.accent} />
              <Text style={styles.metricText}>{item.sets} Series</Text>
            </View>
            <View style={[styles.metricItem, { marginLeft: 16 }]}>
              <Ionicons name="fitness-outline" size={14} color={PremiumTheme.colors.accent} />
              <Text style={styles.metricText}>{item.reps} Reps</Text>
            </View>
          </View>
        </View>
        <View style={styles.arrowContainer}>
          <Ionicons name="chevron-forward" size={20} color={PremiumTheme.colors.accent} />
        </View>
      </Pressable>
    </Animated.View>
  );

  // ── RENDER: Meal Card ──
  const renderMealCard = (rm, index) => (
    <MotiView
      key={rm.id}
      from={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        type: 'spring',
        damping: 12,
        mass: 0.9,
        stiffness: 110,
        delay: index * 80,
      }}
    >
      <Pressable style={styles.mealCard} onPress={() => { setSelectedMeal(rm.food); setMealDetailVisible(true); }}>
        {rm.food.imageUrl ? (
          <View style={styles.mealThumbnail}>
            <Image source={{ uri: rm.food.imageUrl }} style={styles.mealThumbnailImage} contentFit="cover" transition={300} />
          </View>
        ) : (
          <View style={[styles.mealThumbnail, styles.mealThumbnailPlaceholder]}>
            <Ionicons name="restaurant-outline" size={24} color={PremiumTheme.colors.accent} />
          </View>
        )}
        <View style={styles.mealInfo}>
          <Text style={styles.mealName} numberOfLines={2}>{rm.food.name}</Text>
          <Text style={styles.mealDesc} numberOfLines={1}>{rm.food.description}</Text>
          <View style={styles.mealMeta}>
            <Text style={styles.mealPrice}>${rm.food.price?.toFixed(2)}</Text>
            <View style={styles.mealAdvantagesRow}>
              {(rm.food.advantages || []).slice(0, 2).map((adv, i) => (
                <View key={i} style={styles.mealAdvBadge}>
                  <Text style={styles.mealAdvText}>{adv}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={PremiumTheme.colors.accent} style={{ marginLeft: 4 }} />
      </Pressable>
    </MotiView>
  );

  // ── RENDER: Meal Detail Modal ──
  const renderMealDetailModal = () => (
    <Modal animationType="slide" transparent={true} visible={mealDetailVisible} onRequestClose={() => setMealDetailVisible(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>DETALLE DEL PLATO</Text>
            <Pressable onPress={() => setMealDetailVisible(false)} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={22} color={PremiumTheme.colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
            {selectedMeal && (
              <>
                {/* Food Image */}
                {selectedMeal.imageUrl ? (
                  <Image source={{ uri: selectedMeal.imageUrl }} style={styles.modalImage} contentFit="cover" transition={300} />
                ) : (
                  <View style={styles.modalImagePlaceholder}>
                    <Ionicons name="restaurant-outline" size={48} color={PremiumTheme.colors.accent} />
                  </View>
                )}

                <View style={styles.modalBody}>
                  {/* Name & Price */}
                  <Text style={styles.modalFoodName}>{selectedMeal.name}</Text>
                  <Text style={styles.modalFoodPrice}>${selectedMeal.price?.toFixed(2)}</Text>
                  <Text style={styles.modalFoodDesc}>{selectedMeal.description}</Text>

                  {/* Advantages */}
                  {selectedMeal.advantages && selectedMeal.advantages.length > 0 && (
                    <View style={styles.modalSection}>
                      <View style={styles.modalSectionHeader}>
                        <Ionicons name="star-outline" size={16} color={PremiumTheme.colors.accent} />
                        <Text style={styles.modalSectionTitle}>VENTAJAS</Text>
                      </View>
                      <View style={styles.modalAdvRow}>
                        {selectedMeal.advantages.map((adv, i) => (
                          <View key={i} style={styles.modalAdvBadge}>
                            <Ionicons name="checkmark-circle" size={12} color={PremiumTheme.colors.accent} />
                            <Text style={styles.modalAdvText}>{adv}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  {/* Ingredients */}
                  {selectedMeal.ingredients && selectedMeal.ingredients.length > 0 && (
                    <View style={styles.modalSection}>
                      <View style={styles.modalSectionHeader}>
                        <Ionicons name="list-outline" size={16} color={PremiumTheme.colors.accent} />
                        <Text style={styles.modalSectionTitle}>INGREDIENTES</Text>
                      </View>
                      {selectedMeal.ingredients.map((ing, i) => (
                        <View key={i} style={styles.ingredientRow}>
                          <View style={styles.ingredientDot} />
                          <Text style={styles.ingredientText}>{ing}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Recipe */}
                  {selectedMeal.recipe && (
                    <View style={styles.modalSection}>
                      <View style={styles.modalSectionHeader}>
                        <Ionicons name="book-outline" size={16} color={PremiumTheme.colors.accent} />
                        <Text style={styles.modalSectionTitle}>PREPARACIÓN</Text>
                      </View>
                      <Text style={styles.recipeText}>{selectedMeal.recipe}</Text>
                    </View>
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // ── RENDER: Nutrition Content ──
  const renderNutritionContent = () => {
    if (!hasMeals) {
      return (
        <Animated.View entering={FadeInRight.duration(400)} style={styles.emptyContainer}>
          <Ionicons name="nutrition-outline" size={64} color={PremiumTheme.colors.disabled} style={styles.emptyIcon} />
          <Text style={styles.emptyTitle}>SIN PLAN NUTRICIONAL</Text>
          <Text style={styles.emptySubtitle}>No tienes un plan de alimentación asignado. Consulta con tu entrenador.</Text>
        </Animated.View>
      );
    }

    return (
      <ScrollView contentContainerStyle={styles.nutritionScrollContent} showsVerticalScrollIndicator={false}>
        {MEAL_TIME_ORDER.map(mealTime => {
          const meals = mealsByTime[mealTime];
          if (meals.length === 0) return null;
          return (
            <View key={mealTime} style={styles.mealTimeSection}>
              <View style={styles.mealTimeSectionHeader}>
                <Ionicons name={MEAL_TIME_ICONS[mealTime]} size={18} color={PremiumTheme.colors.accent} />
                <Text style={styles.mealTimeSectionTitle}>{mealTime.toUpperCase()}</Text>
                <View style={styles.mealTimeDivider} />
              </View>
              {meals.map((rm, index) => renderMealCard(rm, index))}
            </View>
          );
        })}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <NeonTitle text="MI RUTINA" subtitle="CLUB DE ALTO RENDIMIENTO" />
        <Pressable style={styles.logoutButton} onPress={logout}>
          <Ionicons name="log-out-outline" size={20} color={PremiumTheme.colors.accent} />
        </Pressable>
      </View>

      {/* Sub-Tabs */}
      <View style={styles.tabsContainer}>
        <Pressable style={styles.tabItem} onPress={() => switchTab('training')}>
          <Ionicons name="barbell-outline" size={16} color={activeTab === 'training' ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled} style={{ marginRight: 6 }} />
          <Text style={[styles.tabText, activeTab === 'training' && styles.tabTextActive]}>ENTRENAMIENTO</Text>
        </Pressable>
        <Pressable style={styles.tabItem} onPress={() => switchTab('nutrition')}>
          <Ionicons name="nutrition-outline" size={16} color={activeTab === 'nutrition' ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled} style={{ marginRight: 6 }} />
          <Text style={[styles.tabText, activeTab === 'nutrition' && styles.tabTextActive]}>ALIMENTACIÓN</Text>
        </Pressable>
        {/* Animated Indicator */}
        <Animated.View style={[styles.tabIndicator, useAnimatedStyle(() => ({
          left: tabIndicatorLeft.value === 0 ? '0%' : '50%'
        }))]} />
      </View>

      {/* Shared Days Horizontal selector */}
      <View style={styles.daysContainer}>
        <FlatList
          data={daysConfig}
          horizontal
          keyExtractor={(item) => String(item.num)}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const isSelected = selectedDay === item.num;
            return (
              <Pressable onPress={() => setSelectedDay(item.num)} style={[styles.dayTab, isSelected && styles.dayTabSelected]}>
                <Text style={[styles.dayTabText, isSelected && styles.dayTabTextSelected]}>{item.name}</Text>
                {isSelected && <View style={styles.activeIndicator} />}
              </Pressable>
            );
          }}
          contentContainerStyle={styles.daysScrollContent}
        />
      </View>

      {/* Shared Active Day label */}
      <View style={styles.dayLabelRow}>
        <Text style={styles.dayLabel}>{daysConfig.find(d => d.num === selectedDay)?.fullName.toUpperCase()}</Text>
        <View style={styles.goldDivider} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
        </View>
      ) : activeTab === 'training' ? (
        /* ── TRAINING TAB ── */
        dayWorkouts.length === 0 ? (
          <Animated.View entering={FadeInRight.duration(400)} style={styles.emptyContainer}>
            <Ionicons name="barbell-outline" size={64} color={PremiumTheme.colors.disabled} style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>DÍA DE DESCANSO</Text>
            <Text style={styles.emptySubtitle}>No tienes ejercicios programados para hoy. ¡Recupera tus músculos!</Text>
          </Animated.View>
        ) : (
          <FlatList data={dayWorkouts} renderItem={renderExerciseCard} keyExtractor={(item) => item.id} contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false} />
        )
      ) : (
        /* ── NUTRITION TAB ── */
        renderNutritionContent()
      )}

      {/* Meal Detail Modal */}
      {renderMealDetailModal()}

      {/* Workout Detail Modal */}
      <WorkoutDetailModal
        visible={workoutModalVisible}
        workout={selectedWorkout}
        onClose={() => {
          setWorkoutModalVisible(false);
          setSelectedWorkout(null);
        }}
        onLogSubmit={handleLogProgress}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PremiumTheme.colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: PremiumTheme.spacing.lg, marginTop: 10, marginBottom: PremiumTheme.spacing.sm },
  logoutButton: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(255, 255, 255, 0.03)', borderWidth: 1, borderColor: PremiumTheme.colors.border },

  // Sub-Tabs
  tabsContainer: { flexDirection: 'row', marginHorizontal: PremiumTheme.spacing.lg, borderRadius: 10, backgroundColor: PremiumTheme.colors.surface, borderWidth: 1, borderColor: PremiumTheme.colors.border, overflow: 'hidden', position: 'relative', marginBottom: PremiumTheme.spacing.md },
  tabItem: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 12 },
  tabText: { color: PremiumTheme.colors.disabled, fontSize: 11, fontWeight: 'bold', letterSpacing: 1.5 },
  tabTextActive: { color: PremiumTheme.colors.accent },
  tabIndicator: { position: 'absolute', bottom: 0, width: '50%', height: 2, backgroundColor: PremiumTheme.colors.accent },

  // Days selector
  daysContainer: { height: 50, marginBottom: PremiumTheme.spacing.md, borderBottomWidth: 1, borderBottomColor: PremiumTheme.colors.border },
  daysScrollContent: { paddingHorizontal: PremiumTheme.spacing.md, alignItems: 'center' },
  dayTab: { paddingHorizontal: 16, height: 40, justifyContent: 'center', alignItems: 'center', marginRight: 8, position: 'relative' },
  dayTabSelected: {},
  dayTabText: { color: PremiumTheme.colors.disabled, fontSize: 14, fontWeight: 'bold' },
  dayTabTextSelected: { color: PremiumTheme.colors.accent },
  activeIndicator: { position: 'absolute', bottom: 0, width: 20, height: 2, backgroundColor: PremiumTheme.colors.accent, borderRadius: 1 },
  dayLabelRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: PremiumTheme.spacing.lg, marginVertical: PremiumTheme.spacing.xs },
  dayLabel: { color: PremiumTheme.colors.textPrimary, fontWeight: 'bold', fontSize: 14, letterSpacing: 2, marginRight: 10 },
  goldDivider: { flex: 1, height: 1, backgroundColor: PremiumTheme.colors.accent, opacity: 0.2 },

  // Loading & Empty
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: PremiumTheme.spacing.xl, paddingBottom: 80 },
  emptyIcon: { marginBottom: PremiumTheme.spacing.md, opacity: 0.6 },
  emptyTitle: { color: PremiumTheme.colors.textPrimary, fontSize: 18, fontWeight: 'bold', letterSpacing: 2, marginBottom: 4 },
  emptySubtitle: { color: PremiumTheme.colors.textSecondary, fontSize: 12, textAlign: 'center', lineHeight: 18, opacity: 0.8 },

  // Exercise cards
  listContainer: { paddingHorizontal: PremiumTheme.spacing.lg, paddingBottom: 30, paddingTop: PremiumTheme.spacing.sm },
  card: { backgroundColor: PremiumTheme.colors.surface, borderRadius: 12, borderWidth: 1, borderColor: PremiumTheme.colors.border, marginBottom: PremiumTheme.spacing.md, overflow: 'hidden' },
  cardPressable: { flexDirection: 'row', padding: PremiumTheme.spacing.sm + 2, alignItems: 'center' },
  cardThumbnail: { width: 80, height: 80, borderRadius: 10, overflow: 'hidden', marginRight: PremiumTheme.spacing.md },
  cardThumbnailImage: { width: '100%', height: '100%' },
  cardThumbnailPlaceholder: { backgroundColor: PremiumTheme.colors.surfaceVariant, justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  cardMuscle: { color: PremiumTheme.colors.accent, fontSize: 10, fontWeight: 'bold', letterSpacing: 1.5, marginBottom: 2 },
  cardTitle: { color: PremiumTheme.colors.textPrimary, fontSize: PremiumTheme.typography.fontSizeSubtitle, fontWeight: 'bold', marginBottom: 8 },
  metricsRow: { flexDirection: 'row', alignItems: 'center' },
  metricItem: { flexDirection: 'row', alignItems: 'center' },
  metricText: { color: PremiumTheme.colors.textSecondary, fontSize: 12, marginLeft: 4, fontWeight: '500' },
  arrowContainer: { paddingLeft: PremiumTheme.spacing.sm },

  // ── NUTRITION TAB STYLES ──
  nutritionScrollContent: { paddingHorizontal: PremiumTheme.spacing.lg, paddingBottom: 30, paddingTop: PremiumTheme.spacing.sm },
  mealTimeSection: { marginBottom: PremiumTheme.spacing.lg },
  mealTimeSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: PremiumTheme.spacing.sm },
  mealTimeSectionTitle: { color: PremiumTheme.colors.accent, fontSize: 13, fontWeight: 'bold', letterSpacing: 2, marginLeft: 8 },
  mealTimeDivider: { flex: 1, height: 1, backgroundColor: PremiumTheme.colors.accent, opacity: 0.15, marginLeft: 12 },

  // Meal cards
  mealCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: PremiumTheme.colors.surface, borderRadius: 12, borderWidth: 1, borderColor: PremiumTheme.colors.border, padding: PremiumTheme.spacing.sm + 2, marginBottom: PremiumTheme.spacing.sm },
  mealThumbnail: { width: 70, height: 70, borderRadius: 10, overflow: 'hidden', marginRight: PremiumTheme.spacing.md },
  mealThumbnailImage: { width: '100%', height: '100%' },
  mealThumbnailPlaceholder: { backgroundColor: PremiumTheme.colors.surfaceVariant, justifyContent: 'center', alignItems: 'center' },
  mealInfo: { flex: 1 },
  mealName: { color: PremiumTheme.colors.textPrimary, fontSize: 14, fontWeight: 'bold', marginBottom: 2 },
  mealDesc: { color: PremiumTheme.colors.textSecondary, fontSize: 11, marginBottom: 6, opacity: 0.8 },
  mealMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mealPrice: { color: PremiumTheme.colors.accent, fontSize: 15, fontWeight: 'bold' },
  mealAdvantagesRow: { flexDirection: 'row', gap: 4 },
  mealAdvBadge: { backgroundColor: 'rgba(212, 175, 55, 0.08)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.15)' },
  mealAdvText: { color: PremiumTheme.colors.accent, fontSize: 8, fontWeight: 'bold', letterSpacing: 0.3 },

  // ── MEAL DETAIL MODAL ──
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.85)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: PremiumTheme.colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.15)', maxHeight: '92%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: PremiumTheme.spacing.lg, borderBottomWidth: 1, borderBottomColor: PremiumTheme.colors.border },
  modalTitle: { color: PremiumTheme.colors.accent, fontSize: 14, fontWeight: 'bold', letterSpacing: 2 },
  modalCloseBtn: { padding: 4, borderRadius: 12, backgroundColor: 'rgba(255, 255, 255, 0.05)' },
  modalImage: { width: '100%', height: 220, backgroundColor: PremiumTheme.colors.surfaceVariant },
  modalImagePlaceholder: { width: '100%', height: 180, backgroundColor: PremiumTheme.colors.surfaceVariant, justifyContent: 'center', alignItems: 'center' },
  modalBody: { padding: PremiumTheme.spacing.lg },
  modalFoodName: { color: PremiumTheme.colors.textPrimary, fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
  modalFoodPrice: { color: PremiumTheme.colors.accent, fontSize: 22, fontWeight: 'bold', marginBottom: PremiumTheme.spacing.sm },
  modalFoodDesc: { color: PremiumTheme.colors.textSecondary, fontSize: 13, lineHeight: 20, marginBottom: PremiumTheme.spacing.lg },
  modalSection: { marginBottom: PremiumTheme.spacing.lg },
  modalSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: PremiumTheme.spacing.sm, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(212, 175, 55, 0.1)' },
  modalSectionTitle: { color: PremiumTheme.colors.accent, fontSize: 12, fontWeight: 'bold', letterSpacing: 2, marginLeft: 8 },
  modalAdvRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalAdvBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(212, 175, 55, 0.06)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.15)' },
  modalAdvText: { color: PremiumTheme.colors.accent, fontSize: 11, fontWeight: 'bold', marginLeft: 6 },
  ingredientRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  ingredientDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: PremiumTheme.colors.accent, marginRight: 10 },
  ingredientText: { color: PremiumTheme.colors.textSecondary, fontSize: 13 },
  recipeText: { color: PremiumTheme.colors.textSecondary, fontSize: 13, lineHeight: 22 }
});
