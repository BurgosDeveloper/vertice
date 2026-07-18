import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from '../components/PremiumInput';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { NeonTitle } from '../components/NeonTitle';
import { WorkoutDetailModal } from '../components/WorkoutDetailModal';

export const AdminRoutinesScreen = () => {
  const { token } = useAuth();
  const [routines, setRoutines] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [clients, setClients] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals visibility
  const [routineModalVisible, setRoutineModalVisible] = useState(false);
  const [workoutModalVisible, setWorkoutModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [mealModalVisible, setMealModalVisible] = useState(false);

  // Active Tab & Filters
  const [activeTab, setActiveTab] = useState('training'); // 'training' | 'nutrition'
  const [foodFilter, setFoodFilter] = useState('Todos');

  // Routine detail and workout preview modal states
  const [routineDetailModalVisible, setRoutineDetailModalVisible] = useState(false);
  const [selectedRoutineForDetail, setSelectedRoutineForDetail] = useState(null);
  const [workoutDetailModalVisible, setWorkoutDetailModalVisible] = useState(false);
  const [selectedWorkoutForDetail, setSelectedWorkoutForDetail] = useState(null);

  // Routine Form States
  const [routineName, setRoutineName] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');
  const [isTemplate, setIsTemplate] = useState(true);
  const [selectedRoutine, setSelectedRoutine] = useState(null);

  // Add Exercise to Routine States
  const [selectedWorkoutId, setSelectedWorkoutId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(1); // 1-7
  const [sets, setSets] = useState(4);
  const [reps, setReps] = useState('12');

  // Add Meal to Routine States
  const [selectedFoodId, setSelectedFoodId] = useState('');
  const [selectedMealTime, setSelectedMealTime] = useState('Desayuno');
  const [selectedMealDayOfWeek, setSelectedMealDayOfWeek] = useState(1);

  // Assignment States
  const [selectedClientId, setSelectedClientId] = useState('');

  // Pre-assigned workouts & meals for new routine creation
  const [preassignedWorkouts, setPreassignedWorkouts] = useState([]);
  const [preassignedMeals, setPreassignedMeals] = useState([]);

  // Temp variables for pre-assignment selection in creation form
  const [tempWorkoutId, setTempWorkoutId] = useState('');
  const [tempDayOfWeek, setTempDayOfWeek] = useState(1);
  const [tempSets, setTempSets] = useState(4);
  const [tempReps, setTempReps] = useState('12');

  const [tempFoodId, setTempFoodId] = useState('');
  const [tempMealTime, setTempMealTime] = useState('Desayuno');
  const [tempMealDayOfWeek, setTempMealDayOfWeek] = useState(1);

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, []);

  // Sync selected routine detail
  useEffect(() => {
    if (selectedRoutineForDetail) {
      const updated = routines.find(r => r.id === selectedRoutineForDetail.id);
      if (updated) {
        setSelectedRoutineForDetail(updated);
      }
    }
  }, [routines]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [routinesRes, workoutsRes, clientsRes, foodsRes] = await Promise.all([
        apiRequest('/routines', { method: 'GET' }, token),
        apiRequest('/workouts', { method: 'GET' }, token),
        apiRequest('/auth/clients', { method: 'GET' }, token),
        apiRequest('/foods', { method: 'GET' }, token)
      ]);

      if (routinesRes.status === 'success') setRoutines(routinesRes.data);
      if (workoutsRes.status === 'success') setWorkouts(workoutsRes.data);
      if (clientsRes.status === 'success') setClients(clientsRes.data);
      if (foodsRes.status === 'success') setFoods(foodsRes.data || []);

    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudo cargar la información del servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNewRoutineModal = () => {
    setRoutineName('');
    setRoutineDesc('');
    setIsTemplate(true);
    setPreassignedWorkouts([]);
    setPreassignedMeals([]);
    setTempWorkoutId('');
    setTempDayOfWeek(1);
    setTempSets(4);
    setTempReps('12');
    setTempFoodId('');
    setTempMealTime('Desayuno');
    setTempMealDayOfWeek(1);
    setRoutineModalVisible(true);
  };

  const handleCreateRoutine = async () => {
    if (!routineName.trim()) {
      Alert.alert('Error', 'El nombre es obligatorio.');
      return;
    }

    try {
      const body = {
        name: routineName,
        description: routineDesc,
        isTemplate,
        clientId: null,
        workouts: activeTab === 'training' ? preassignedWorkouts.map(pw => ({
          workoutId: pw.workoutId,
          dayOfWeek: pw.dayOfWeek,
          sets: pw.sets,
          reps: pw.reps
        })) : [],
        meals: activeTab === 'nutrition' ? preassignedMeals.map(pm => ({
          foodId: pm.foodId,
          mealTime: pm.mealTime,
          dayOfWeek: pm.dayOfWeek
        })) : []
      };

      const res = await apiRequest('/routines', {
        method: 'POST',
        body
      }, token);

      if (res.status === 'success') {
        Alert.alert('Éxito', 'Rutina creada correctamente.');
        setRoutineName('');
        setRoutineDesc('');
        setPreassignedWorkouts([]);
        setPreassignedMeals([]);
        setRoutineModalVisible(false);
        fetchData();
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al crear la rutina.');
    }
  };

  const handleAddWorkout = async () => {
    if (!selectedWorkoutId) {
      Alert.alert('Error', 'Debe seleccionar un ejercicio.');
      return;
    }

    try {
      const res = await apiRequest(`/routines/${selectedRoutine.id}/workouts`, {
        method: 'POST',
        body: {
          workoutId: selectedWorkoutId,
          dayOfWeek: parseInt(dayOfWeek),
          sets: parseInt(sets),
          reps: reps
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert('Éxito', 'Ejercicio añadido a la rutina.');
        setSelectedWorkoutId('');
        setWorkoutModalVisible(false);
        fetchData();
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al añadir el ejercicio.');
    }
  };

  const handleAssignRoutine = async () => {
    if (!selectedClientId) {
      Alert.alert('Error', 'Debe seleccionar un cliente.');
      return;
    }

    try {
      const res = await apiRequest('/routines/assign', {
        method: 'POST',
        body: {
          templateRoutineId: selectedRoutine.id,
          clientId: selectedClientId
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert('Éxito', 'Plantilla asignada y configurada para el cliente.');
        setSelectedClientId('');
        setAssignModalVisible(false);
        fetchData();
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al asignar la rutina.');
    }
  };

  const handleDeleteRoutine = (id) => {
    Alert.alert(
      'Confirmar',
      '¿Estás seguro de que deseas eliminar esta rutina?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/routines/${id}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('Éxito', 'Rutina eliminada.');
                fetchData();
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'Error al eliminar rutina.');
            }
          }
        }
      ]
    );
  };

  const getDayName = (dayNum) => {
    const days = {
      1: 'Lunes', 2: 'Martes', 3: 'Miércoles',
      4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo'
    };
    return days[dayNum] || 'Día';
  };

  const handleOpenRoutineDetail = (routine) => {
    setSelectedRoutineForDetail(routine);
    setRoutineDetailModalVisible(true);
  };

  const getGroupedWorkouts = (routine) => {
    if (!routine || !routine.routineWorkouts) return {};
    const grouped = {
      1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: []
    };
    routine.routineWorkouts.forEach(rw => {
      if (grouped[rw.dayOfWeek]) {
        grouped[rw.dayOfWeek].push(rw);
      }
    });
    return grouped;
  };

  const getGroupedMeals = (routine) => {
    if (!routine || !routine.routineMeals) return {};
    const grouped = {
      1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: []
    };
    routine.routineMeals.forEach(rm => {
      const day = rm.dayOfWeek || 1;
      if (grouped[day]) {
        grouped[day].push(rm);
      }
    });
    return grouped;
  };

  const handleAddMeal = async () => {
    if (!selectedFoodId) {
      Alert.alert('Error', 'Debe seleccionar un plato.');
      return;
    }

    try {
      const res = await apiRequest(`/routines/${selectedRoutine.id}/meals`, {
        method: 'POST',
        body: {
          foodId: selectedFoodId,
          mealTime: selectedMealTime,
          dayOfWeek: parseInt(selectedMealDayOfWeek)
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert('Éxito', 'Comida añadida a la rutina.');
        setSelectedFoodId('');
        setMealModalVisible(false);
        fetchData();
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al añadir la comida.');
    }
  };

  const handleDeleteMeal = (routineId, routineMealId) => {
    Alert.alert(
      'Confirmar',
      '¿Estás seguro de que deseas remover este plato de la rutina?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/routines/${routineId}/meals/${routineMealId}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('Éxito', 'Plato removido de la rutina.');
                fetchData();
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'Error al remover el plato.');
            }
          }
        }
      ]
    );
  };

  const renderRoutineDetailModal = () => {
    if (!selectedRoutineForDetail) return null;

    const dayNames = {
      1: 'Lunes', 2: 'Martes', 3: 'Miércoles',
      4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo'
    };

    const hasWorkouts = selectedRoutineForDetail.routineWorkouts && selectedRoutineForDetail.routineWorkouts.length > 0;
    const hasMeals = selectedRoutineForDetail.routineMeals && selectedRoutineForDetail.routineMeals.length > 0;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={routineDetailModalVisible}
        onRequestClose={() => setRoutineDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.premiumModalBorder]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {selectedRoutineForDetail.name.toUpperCase()}
                </Text>
                {selectedRoutineForDetail.description ? (
                  <Text style={styles.modalSubtitleText} numberOfLines={1}>
                    {selectedRoutineForDetail.description}
                  </Text>
                ) : null}
              </View>
              <Pressable style={styles.modalCloseBtn} onPress={() => setRoutineDetailModalVisible(false)}>
                <Ionicons name="close" size={20} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.routineDetailScroll} showsVerticalScrollIndicator={false}>
              {activeTab === 'training' ? (
                !hasWorkouts ? (
                  <View style={styles.emptyDetailContainer}>
                    <Ionicons name="fitness-outline" size={48} color={PremiumTheme.colors.disabled} />
                    <Text style={styles.emptyDetailText}>No hay ejercicios asignados a esta rutina.</Text>
                  </View>
                ) : (
                  [1, 2, 3, 4, 5, 6, 7].map(day => {
                    const dayWorkouts = getGroupedWorkouts(selectedRoutineForDetail)[day] || [];
                    if (dayWorkouts.length === 0) return null;

                    return (
                      <View key={day} style={styles.detailDaySection}>
                        <View style={styles.detailDayHeader}>
                          <Ionicons name="calendar-outline" size={14} color={PremiumTheme.colors.accent} style={{ marginRight: 6 }} />
                          <Text style={styles.detailDayTitle}>{dayNames[day].toUpperCase()}</Text>
                          <View style={styles.detailDayDivider} />
                        </View>

                        {dayWorkouts.map((rw, idx) => (
                          <View key={rw.id || idx} style={styles.detailWorkoutRow}>
                            <View style={{ flex: 1, marginRight: 10 }}>
                              <Text style={styles.detailWorkoutTitle}>{rw.workout.title}</Text>
                              <View style={styles.detailWorkoutMeta}>
                                <Ionicons name="reload" size={11} color={PremiumTheme.colors.disabled} style={{ marginRight: 4 }} />
                                <Text style={styles.detailWorkoutMetaText}>{rw.sets} Series</Text>
                                <Ionicons name="fitness-outline" size={11} color={PremiumTheme.colors.disabled} style={{ marginLeft: 10, marginRight: 4 }} />
                                <Text style={styles.detailWorkoutMetaText}>{rw.reps} Reps</Text>
                              </View>
                            </View>

                            <Pressable
                              style={styles.viewWorkoutBtn}
                              onPress={() => {
                                setSelectedWorkoutForDetail({
                                  workoutId: rw.workoutId,
                                  title: rw.workout.title,
                                  description: rw.workout.description,
                                  videoUrl: rw.workout.videoUrl,
                                  imageUrl: rw.workout.imageUrl || null,
                                  advantages: rw.workout.advantages,
                                  targetMuscle: rw.workout.targetMuscle,
                                  sets: rw.sets,
                                  reps: rw.reps
                                });
                                setWorkoutDetailModalVisible(true);
                              }}
                            >
                              <Ionicons name="eye-outline" size={12} color={PremiumTheme.colors.background} style={{ marginRight: 4 }} />
                              <Text style={styles.viewWorkoutBtnText}>Ver Ejercicio</Text>
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    );
                  })
                )
              ) : (
                !hasMeals ? (
                  <View style={styles.emptyDetailContainer}>
                    <Ionicons name="restaurant-outline" size={48} color={PremiumTheme.colors.disabled} />
                    <Text style={styles.emptyDetailText}>No hay comidas asignadas a esta rutina.</Text>
                  </View>
                ) : (
                  [1, 2, 3, 4, 5, 6, 7].map(day => {
                    const dayMeals = getGroupedMeals(selectedRoutineForDetail)[day] || [];
                    if (dayMeals.length === 0) return null;

                    return (
                      <View key={day} style={styles.detailDaySection}>
                        <View style={styles.detailDayHeader}>
                          <Ionicons name="calendar-outline" size={14} color={PremiumTheme.colors.accent} style={{ marginRight: 6 }} />
                          <Text style={styles.detailDayTitle}>{dayNames[day].toUpperCase()}</Text>
                          <View style={styles.detailDayDivider} />
                        </View>

                        {dayMeals.map((rm, idx) => (
                          <View key={rm.id || idx} style={styles.detailWorkoutRow}>
                            <View style={{ flex: 1, marginRight: 10 }}>
                              <Text style={styles.detailWorkoutTitle}>{rm.food ? rm.food.name : 'Alimento'}</Text>
                              <View style={styles.detailWorkoutMeta}>
                                <Ionicons name="time-outline" size={11} color={PremiumTheme.colors.disabled} style={{ marginRight: 4 }} />
                                <Text style={styles.detailWorkoutMetaText}>{rm.mealTime}</Text>
                                <Ionicons name="cash-outline" size={11} color={PremiumTheme.colors.disabled} style={{ marginLeft: 10, marginRight: 4 }} />
                                <Text style={styles.detailWorkoutMetaText}>${rm.food ? rm.food.price.toFixed(2) : '0.00'}</Text>
                              </View>
                            </View>

                            <Pressable
                              style={[styles.viewWorkoutBtn, { backgroundColor: PremiumTheme.colors.error }]}
                              onPress={() => handleDeleteMeal(selectedRoutineForDetail.id, rm.id)}
                            >
                              <Ionicons name="trash-outline" size={12} color={PremiumTheme.colors.textPrimary} style={{ marginRight: 4 }} />
                              <Text style={[styles.viewWorkoutBtnText, { color: PremiumTheme.colors.textPrimary }]}>Remover</Text>
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    );
                  })
                )
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  const renderRoutineCard = ({ item, index }) => (
    <Animated.View 
      entering={FadeInDown.delay(index * 100).duration(500)}
      style={styles.card}
    >
      <Pressable onPress={() => handleOpenRoutineDetail(item)}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <View style={styles.badgeRow}>
              {item.isTemplate ? (
                <View style={[styles.badge, styles.templateBadge]}>
                  <Text style={styles.badgeText}>PLANTILLA</Text>
                </View>
              ) : (
                <View style={[styles.badge, styles.clientBadge]}>
                  <Text style={styles.badgeText}>ASIGNADA</Text>
                </View>
              )}
            </View>
            <Text style={styles.cardName}>{item.name}</Text>
            {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
            {!item.isTemplate && item.assignedUser && (
              <Text style={styles.assignedUserText}>
                Cliente: {item.assignedUser.profile?.fullName || item.assignedUser.email}
              </Text>
            )}
          </View>

          <View style={styles.actionColumn}>
            {activeTab === 'training' ? (
              <Pressable style={styles.actionBtn} onPress={(e) => {
                e.stopPropagation();
                setSelectedRoutine(item);
                setWorkoutModalVisible(true);
              }}>
                <Ionicons name="barbell" size={18} color={PremiumTheme.colors.accent} />
              </Pressable>
            ) : (
              <Pressable style={styles.actionBtn} onPress={(e) => {
                e.stopPropagation();
                setSelectedRoutine(item);
                setMealModalVisible(true);
              }}>
                <Ionicons name="restaurant" size={18} color={PremiumTheme.colors.accent} />
              </Pressable>
            )}

            {item.isTemplate && (
              <Pressable style={styles.actionBtn} onPress={(e) => {
                e.stopPropagation();
                setSelectedRoutine(item);
                setAssignModalVisible(true);
              }}>
                <Ionicons name="person-add" size={18} color={PremiumTheme.colors.success} />
              </Pressable>
            )}

            <Pressable style={styles.actionBtn} onPress={(e) => {
              e.stopPropagation();
              handleDeleteRoutine(item.id);
            }}>
              <Ionicons name="trash-outline" size={18} color={PremiumTheme.colors.error} />
            </Pressable>
          </View>
        </View>

        {/* List inside Card */}
        {activeTab === 'training' ? (
          <View style={styles.workoutsSection}>
            <Text style={styles.workoutsHeader}>EJERCICIOS INCLUIDOS:</Text>
            {item.routineWorkouts && item.routineWorkouts.length > 0 ? (
              item.routineWorkouts.map((rw, idx) => (
                <View key={rw.id || idx} style={styles.workoutItem}>
                  <View style={styles.workoutItemDot} />
                  <Text style={styles.workoutItemDay}>[{getDayName(rw.dayOfWeek)}]</Text>
                  <Text style={styles.workoutItemTitle} numberOfLines={1}>{rw.workout.title}</Text>
                  <Text style={styles.workoutItemReps}>{rw.sets}x{rw.reps}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noWorkoutsText}>No se han añadido ejercicios aún.</Text>
            )}
          </View>
        ) : (
          <View style={styles.workoutsSection}>
            <Text style={styles.workoutsHeader}>COMIDAS INCLUIDAS:</Text>
            {item.routineMeals && item.routineMeals.length > 0 ? (
              item.routineMeals.map((rm, idx) => (
                <View key={rm.id || idx} style={styles.workoutItem}>
                  <View style={styles.workoutItemDot} />
                  <Text style={styles.workoutItemDay}>[{getDayName(rm.dayOfWeek)}]</Text>
                  <Text style={styles.workoutItemTitle} numberOfLines={1}>
                    {rm.mealTime}: {rm.food ? rm.food.name : 'Alimento'}
                  </Text>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteMeal(item.id, rm.id);
                    }}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="close-circle-outline" size={14} color={PremiumTheme.colors.error} />
                  </Pressable>
                </View>
              ))
            ) : (
              <Text style={styles.noWorkoutsText}>No se han añadido comidas aún.</Text>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <NeonTitle text="RUTINAS" subtitle="ADMINISTRACIÓN" />
        <Pressable style={styles.addButton} onPress={handleOpenNewRoutineModal}>
          <Ionicons name="add" size={24} color={PremiumTheme.colors.background} />
          <Text style={styles.addButtonText}>NUEVA</Text>
        </Pressable>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <Pressable 
          style={[styles.tabButton, activeTab === 'training' && styles.tabButtonActive]}
          onPress={() => setActiveTab('training')}
        >
          <Ionicons 
            name="barbell-outline" 
            size={16} 
            color={activeTab === 'training' ? PremiumTheme.colors.background : PremiumTheme.colors.textSecondary} 
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.tabButtonText, activeTab === 'training' && styles.tabButtonTextActive]}>
            ENTRENAMIENTO
          </Text>
        </Pressable>
        <Pressable 
          style={[styles.tabButton, activeTab === 'nutrition' && styles.tabButtonActive]}
          onPress={() => setActiveTab('nutrition')}
        >
          <Ionicons 
            name="restaurant-outline" 
            size={16} 
            color={activeTab === 'nutrition' ? PremiumTheme.colors.background : PremiumTheme.colors.textSecondary} 
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.tabButtonText, activeTab === 'nutrition' && styles.tabButtonTextActive]}>
            ALIMENTACIÓN
          </Text>
        </Pressable>
      </View>

      {/* Routines List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
        </View>
      ) : routines.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={64} color={PremiumTheme.colors.disabled} />
          <Text style={styles.emptyText}>No hay rutinas registradas.</Text>
          <Pressable style={styles.emptyButton} onPress={handleOpenNewRoutineModal}>
            <Text style={styles.emptyButtonText}>CREAR RUTINA</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={routines}
          renderItem={renderRoutineCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={routineModalVisible}
        onRequestClose={() => setRoutineModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>NUEVA RUTINA</Text>
              <Pressable onPress={() => setRoutineModalVisible(false)}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
              <PremiumInput
                label="NOMBRE DE LA RUTINA"
                value={routineName}
                onChangeText={setRoutineName}
                icon="text"
                tooltipText="Título descriptivo de la rutina."
              />

              <PremiumInput
                label="DESCRIPCIÓN (OPCIONAL)"
                value={routineDesc}
                onChangeText={setRoutineDesc}
                icon="document-text-outline"
                tooltipText="Detalles adicionales o nivel requerido."
              />

              <Pressable 
                style={styles.switchRow} 
                onPress={() => setIsTemplate(!isTemplate)}
              >
                <Ionicons 
                  name={isTemplate ? "checkbox" : "square-outline"} 
                  size={22} 
                  color={PremiumTheme.colors.accent} 
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.switchLabel}>¿ES PLANTILLA GLOBAL DEL CLUB?</Text>
              </Pressable>

              {/* SECTION: PRE-ASSIGNMENTS */}
              {activeTab === 'training' ? (
                <View style={styles.preassignSection}>
                  <Text style={styles.preassignTitle}>PRE-ASIGNAR EJERCICIOS (OPCIONAL)</Text>
                  
                  <Text style={styles.selectLabelSmall}>1. SELECCIONA EL EJERCICIO</Text>
                  {workouts.length === 0 ? (
                    <Text style={styles.noDataError}>No hay ejercicios registrados.</Text>
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalSlider}>
                      {workouts.map(w => {
                        const isSelected = tempWorkoutId === w.id;
                        return (
                          <Pressable
                            key={w.id}
                            onPress={() => setTempWorkoutId(w.id)}
                            style={[
                              styles.sliderCard,
                              isSelected && styles.sliderCardActive
                            ]}
                          >
                            <Text style={[styles.sliderCardTitle, isSelected && styles.sliderCardTitleActive]} numberOfLines={1}>
                              {w.title}
                            </Text>
                            <Text style={styles.sliderCardSubtitle}>{w.targetMuscle}</Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  )}

                  <Text style={styles.selectLabelSmall}>2. DÍA DE LA SEMANA</Text>
                  <View style={styles.daysRowSmall}>
                    {[1, 2, 3, 4, 5, 6, 7].map(day => (
                      <Pressable 
                        key={day} 
                        style={[styles.dayButtonSmall, tempDayOfWeek === day && styles.dayButtonSmallActive]}
                        onPress={() => setTempDayOfWeek(day)}
                      >
                        <Text style={[styles.dayButtonSmallText, tempDayOfWeek === day && styles.dayButtonSmallTextActive]}>
                          {day === 1 ? 'L' : day === 2 ? 'M' : day === 3 ? 'M' : day === 4 ? 'J' : day === 5 ? 'V' : day === 6 ? 'S' : 'D'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <View style={styles.rowInputs}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <PremiumInput
                        label="SERIES"
                        value={String(tempSets)}
                        onChangeText={(val) => setTempSets(val ? parseInt(val) || 0 : 0)}
                        icon="reload"
                        tooltipText="Series."
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <PremiumInput
                        label="REPS"
                        value={tempReps}
                        onChangeText={setTempReps}
                        icon="infinite"
                        tooltipText="Repeticiones."
                      />
                    </View>
                  </View>

                  <Pressable 
                    style={styles.addButtonInline} 
                    onPress={() => {
                      if (!tempWorkoutId) {
                        Alert.alert('Error', 'Selecciona un ejercicio primero.');
                        return;
                      }
                      const selectedW = workouts.find(w => w.id === tempWorkoutId);
                      if (!selectedW) return;
                      
                      // Check if already preassigned
                      const exists = preassignedWorkouts.some(pw => pw.workoutId === tempWorkoutId && pw.dayOfWeek === tempDayOfWeek);
                      if (exists) {
                        Alert.alert('Error', 'Este ejercicio ya está pre-asignado para este día.');
                        return;
                      }

                      setPreassignedWorkouts(prev => [
                        ...prev,
                        {
                          workoutId: tempWorkoutId,
                          title: selectedW.title,
                          dayOfWeek: tempDayOfWeek,
                          sets: tempSets,
                          reps: tempReps
                        }
                      ]);
                      setTempWorkoutId('');
                    }}
                  >
                    <Ionicons name="add-circle-outline" size={16} color={PremiumTheme.colors.background} style={{ marginRight: 4 }} />
                    <Text style={styles.addButtonInlineText}>AÑADIR EJERCICIO A LA COLA</Text>
                  </Pressable>

                  {/* Preassigned Workouts List */}
                  {preassignedWorkouts.length > 0 && (
                    <View style={styles.queuedList}>
                      <Text style={styles.queuedHeader}>EJERCICIOS EN COLA:</Text>
                      {preassignedWorkouts.map((pw, idx) => (
                        <View key={idx} style={styles.queuedItem}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.queuedItemTitle}>{pw.title}</Text>
                            <Text style={styles.queuedItemMeta}>
                              {getDayName(pw.dayOfWeek)} • {pw.sets}x{pw.reps}
                            </Text>
                          </View>
                          <Pressable 
                            onPress={() => {
                              setPreassignedWorkouts(prev => prev.filter((_, i) => i !== idx));
                            }}
                            style={styles.queuedRemoveBtn}
                          >
                            <Ionicons name="trash-outline" size={14} color={PremiumTheme.colors.error} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.preassignSection}>
                  <Text style={styles.preassignTitle}>PRE-ASIGNAR COMIDAS (OPCIONAL)</Text>

                  <Text style={styles.selectLabelSmall}>1. SELECCIONA EL PLATO</Text>
                  {foods.length === 0 ? (
                    <Text style={styles.noDataError}>No hay comidas registradas.</Text>
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalSlider}>
                      {foods.map(f => {
                        const isSelected = tempFoodId === f.id;
                        return (
                          <Pressable
                            key={f.id}
                            onPress={() => setTempFoodId(f.id)}
                            style={[
                              styles.sliderCard,
                              isSelected && styles.sliderCardActive
                            ]}
                          >
                            <Text style={[styles.sliderCardTitle, isSelected && styles.sliderCardTitleActive]} numberOfLines={1}>
                              {f.name}
                            </Text>
                            <Text style={styles.sliderCardSubtitle}>${f.price.toFixed(2)}</Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  )}

                  <Text style={styles.selectLabelSmall}>2. DÍA DE LA SEMANA</Text>
                  <View style={styles.daysRowSmall}>
                    {[1, 2, 3, 4, 5, 6, 7].map(day => (
                      <Pressable 
                        key={day} 
                        style={[styles.dayButtonSmall, tempMealDayOfWeek === day && styles.dayButtonSmallActive]}
                        onPress={() => setTempMealDayOfWeek(day)}
                      >
                        <Text style={[styles.dayButtonSmallText, tempMealDayOfWeek === day && styles.dayButtonSmallTextActive]}>
                          {day === 1 ? 'L' : day === 2 ? 'M' : day === 3 ? 'M' : day === 4 ? 'J' : day === 5 ? 'V' : day === 6 ? 'S' : 'D'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.selectLabelSmall}>3. HORARIO (MOMENTO DEL DÍA)</Text>
                  <View style={styles.categoryPillRowSmall}>
                    {['Desayuno', 'Almuerzo', 'Cena', 'Snacks'].map((time) => {
                      const isSelected = tempMealTime === time;
                      return (
                        <Pressable
                          key={time}
                          onPress={() => setTempMealTime(time)}
                          style={[
                            styles.categoryPillSmall,
                            isSelected ? styles.categoryPillSmallActive : styles.categoryPillSmallInactive,
                            { flex: 1, marginHorizontal: 2 }
                          ]}
                        >
                          <Text style={[
                            styles.categoryPillTextSmall,
                            isSelected ? styles.categoryPillTextSmallActive : styles.categoryPillTextSmallInactive
                          ]}>
                            {time}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Pressable 
                    style={styles.addButtonInline} 
                    onPress={() => {
                      if (!tempFoodId) {
                        Alert.alert('Error', 'Selecciona un plato primero.');
                        return;
                      }
                      const selectedF = foods.find(f => f.id === tempFoodId);
                      if (!selectedF) return;

                      // Check if already preassigned
                      const exists = preassignedMeals.some(pm => pm.foodId === tempFoodId && pm.dayOfWeek === tempMealDayOfWeek && pm.mealTime === tempMealTime);
                      if (exists) {
                        Alert.alert('Error', 'Este plato ya está pre-asignado para ese día y horario.');
                        return;
                      }

                      setPreassignedMeals(prev => [
                        ...prev,
                        {
                          foodId: tempFoodId,
                          name: selectedF.name,
                          mealTime: tempMealTime,
                          dayOfWeek: tempMealDayOfWeek
                        }
                      ]);
                      setTempFoodId('');
                    }}
                  >
                    <Ionicons name="add-circle-outline" size={16} color={PremiumTheme.colors.background} style={{ marginRight: 4 }} />
                    <Text style={styles.addButtonInlineText}>AÑADIR COMIDA A LA COLA</Text>
                  </Pressable>

                  {/* Preassigned Meals List */}
                  {preassignedMeals.length > 0 && (
                    <View style={styles.queuedList}>
                      <Text style={styles.queuedHeader}>COMIDAS EN COLA:</Text>
                      {preassignedMeals.map((pm, idx) => (
                        <View key={idx} style={styles.queuedItem}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.queuedItemTitle}>{pm.name}</Text>
                            <Text style={styles.queuedItemMeta}>
                              {getDayName(pm.dayOfWeek)} • {pm.mealTime}
                            </Text>
                          </View>
                          <Pressable 
                            onPress={() => {
                              setPreassignedMeals(prev => prev.filter((_, i) => i !== idx));
                            }}
                            style={styles.queuedRemoveBtn}
                          >
                            <Ionicons name="trash-outline" size={14} color={PremiumTheme.colors.error} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}

              <View style={styles.modalActions}>
                <Pressable 
                  style={[styles.modalButton, styles.cancelButton]} 
                  onPress={() => setRoutineModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>CANCELAR</Text>
                </Pressable>

                <Pressable 
                  style={[styles.modalButton, styles.submitButton]} 
                  onPress={handleCreateRoutine}
                >
                  <Text style={styles.submitButtonText}>CREAR</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. Modal: Add Exercise to Routine */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={workoutModalVisible}
        onRequestClose={() => setWorkoutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>AÑADIR EJERCICIO</Text>
              <Pressable onPress={() => setWorkoutModalVisible(false)}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
              <Text style={styles.selectLabel}>SELECCIONAR EJERCICIO</Text>
              {workouts.length === 0 ? (
                <Text style={styles.noDataError}>Debes registrar ejercicios primero en la pestaña Ejercicios.</Text>
              ) : (
                <View style={styles.pickerContainer}>
                  {workouts.map(w => (
                    <Pressable 
                      key={w.id} 
                      style={[styles.pickerItem, selectedWorkoutId === w.id && styles.pickerItemActive]}
                      onPress={() => setSelectedWorkoutId(w.id)}
                    >
                      <Text style={[styles.pickerItemText, selectedWorkoutId === w.id && styles.pickerItemTextActive]}>
                        {w.title} ({w.targetMuscle})
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Text style={styles.selectLabel}>DÍA DE LA SEMANA</Text>
              <View style={styles.daysRow}>
                {[1, 2, 3, 4, 5, 6, 7].map(day => (
                  <Pressable 
                    key={day} 
                    style={[styles.dayButton, dayOfWeek === day && styles.dayButtonActive]}
                    onPress={() => setDayOfWeek(day)}
                  >
                    <Text style={[styles.dayButtonText, dayOfWeek === day && styles.dayButtonTextActive]}>
                      {day === 1 ? 'L' : day === 2 ? 'M' : day === 3 ? 'M' : day === 4 ? 'J' : day === 5 ? 'V' : day === 6 ? 'S' : 'D'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <PremiumInput
                label="SERIES (SETS)"
                value={String(sets)}
                onChangeText={(val) => setSets(val ? parseInt(val) || 0 : 0)}
                icon="reload"
                tooltipText="Número de series recomendadas."
              />

              <PremiumInput
                label="REPETICIONES (REPS)"
                value={reps}
                onChangeText={setReps}
                icon="infinite"
                tooltipText="Esquema de repeticiones."
              />

              <View style={styles.modalActions}>
                <Pressable 
                  style={[styles.modalButton, styles.cancelButton]} 
                  onPress={() => setWorkoutModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>CANCELAR</Text>
                </Pressable>

                <Pressable 
                  style={[styles.modalButton, styles.submitButton]} 
                  onPress={handleAddWorkout}
                >
                  <Text style={styles.submitButtonText}>AÑADIR</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 3. Modal: Assign Routine to Client */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={assignModalVisible}
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>ASIGNAR A CLIENTE</Text>
              <Pressable onPress={() => setAssignModalVisible(false)}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
              <Text style={styles.selectLabel}>SELECCIONAR CLIENTE</Text>
              {clients.length === 0 ? (
                <Text style={styles.noDataError}>No hay clientes activos registrados.</Text>
              ) : (
                <View style={styles.pickerContainer}>
                  {clients.map(c => (
                    <Pressable 
                      key={c.id} 
                      style={[styles.pickerItem, selectedClientId === c.id && styles.pickerItemActive]}
                      onPress={() => setSelectedClientId(c.id)}
                    >
                      <Text style={[styles.pickerItemText, selectedClientId === c.id && styles.pickerItemTextActive]}>
                        {c.fullName} ({c.email})
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <View style={styles.modalActions}>
                <Pressable 
                  style={[styles.modalButton, styles.cancelButton]} 
                  onPress={() => setAssignModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>CANCELAR</Text>
                </Pressable>

                <Pressable 
                  style={[styles.modalButton, styles.submitButton]} 
                  onPress={handleAssignRoutine}
                >
                  <Text style={styles.submitButtonText}>ASIGNAR</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. Modal: Add Meal to Routine */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={mealModalVisible}
        onRequestClose={() => setMealModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>AÑADIR COMIDA</Text>
              <Pressable onPress={() => setMealModalVisible(false)}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
              
              {/* Category Filter for Foods */}
              <Text style={styles.selectLabel}>FILTRAR POR CATEGORÍA DE COMIDA</Text>
              <View style={styles.foodFilterRow}>
                {['Todos', 'Desayuno', 'Almuerzo', 'Cena', 'Snack'].map(cat => (
                  <Pressable
                    key={cat}
                    style={[styles.foodFilterPill, foodFilter === cat && styles.foodFilterPillActive]}
                    onPress={() => setFoodFilter(cat)}
                  >
                    <Text style={[styles.foodFilterText, foodFilter === cat && styles.foodFilterTextActive]}>
                      {cat.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.selectLabel}>SELECCIONAR PLATO</Text>
              {foods.filter(f => {
                if (foodFilter === 'Todos') return true;
                if (foodFilter === 'Snack' || foodFilter === 'Snacks') {
                  return f.category === 'Snack' || f.category === 'Snacks';
                }
                return f.category === foodFilter;
              }).length === 0 ? (
                <Text style={styles.noDataError}>No hay platos en esta categoría. Regístralos en la sección de Comidas.</Text>
              ) : (
                <View style={styles.pickerContainer}>
                  {foods.filter(f => {
                    if (foodFilter === 'Todos') return true;
                    if (foodFilter === 'Snack' || foodFilter === 'Snacks') {
                      return f.category === 'Snack' || f.category === 'Snacks';
                    }
                    return f.category === foodFilter;
                  }).map(f => (
                    <Pressable 
                      key={f.id} 
                      style={[styles.pickerItem, selectedFoodId === f.id && styles.pickerItemActive]}
                      onPress={() => setSelectedFoodId(f.id)}
                    >
                      <Text style={[styles.pickerItemText, selectedFoodId === f.id && styles.pickerItemTextActive]}>
                        {f.name} (${f.price.toFixed(2)})
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Text style={styles.selectLabel}>DÍA DE LA SEMANA</Text>
              <View style={styles.daysRow}>
                {[1, 2, 3, 4, 5, 6, 7].map(day => (
                  <Pressable 
                    key={day} 
                    style={[styles.dayButton, selectedMealDayOfWeek === day && styles.dayButtonActive]}
                    onPress={() => setSelectedMealDayOfWeek(day)}
                  >
                    <Text style={[styles.dayButtonText, selectedMealDayOfWeek === day && styles.dayButtonTextActive]}>
                      {day === 1 ? 'L' : day === 2 ? 'M' : day === 3 ? 'M' : day === 4 ? 'J' : day === 5 ? 'V' : day === 6 ? 'S' : 'D'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.selectLabel}>HORARIO (MOMENTO DEL DÍA)</Text>
              <View style={styles.categoryPillRow}>
                {['Desayuno', 'Almuerzo', 'Cena', 'Snacks'].map((time) => {
                  const isSelected = selectedMealTime === time;
                  return (
                    <Pressable
                      key={time}
                      onPress={() => setSelectedMealTime(time)}
                      style={[
                        styles.categoryPill,
                        isSelected ? styles.categoryPillActive : styles.categoryPillInactive,
                        { flex: 1, marginHorizontal: 2 }
                      ]}
                    >
                      <Text style={[
                        styles.categoryPillText,
                        isSelected ? styles.categoryPillTextActive : styles.categoryPillTextInactive
                      ]}>
                        {time}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.modalActions}>
                <Pressable 
                  style={[styles.modalButton, styles.cancelButton]} 
                  onPress={() => setMealModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>CANCELAR</Text>
                </Pressable>

                <Pressable 
                  style={[styles.modalButton, styles.submitButton]} 
                  onPress={handleAddMeal}
                >
                  <Text style={styles.submitButtonText}>AÑADIR</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Routine Details Modal */}
      {renderRoutineDetailModal()}

      {/* Workout Detail Modal */}
      <WorkoutDetailModal
        visible={workoutDetailModalVisible}
        workout={selectedWorkoutForDetail}
        onClose={() => {
          setWorkoutDetailModalVisible(false);
          setSelectedWorkoutForDetail(null);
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
    padding: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.md
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    paddingBottom: 10,
    marginBottom: 10
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 4
  },
  badge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4
  },
  templateBadge: {
    backgroundColor: 'rgba(214, 175, 55, 0.15)'
  },
  clientBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.15)'
  },
  badgeText: {
    color: PremiumTheme.colors.accent,
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  cardName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    fontWeight: 'bold',
    marginBottom: 2
  },
  cardDesc: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11
  },
  assignedUserText: {
    color: PremiumTheme.colors.success,
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 4
  },
  actionColumn: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  actionBtn: {
    padding: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 6,
    marginLeft: 6
  },
  workoutsSection: {
    marginTop: 5
  },
  workoutsHeader: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 6
  },
  workoutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.02)'
  },
  workoutItemDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: PremiumTheme.colors.accent,
    marginRight: 6
  },
  workoutItemDay: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    marginRight: 6,
    width: 75
  },
  workoutItemTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 12,
    flex: 1
  },
  workoutItemReps: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: 'bold'
  },
  noWorkoutsText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11,
    fontStyle: 'italic'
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
    maxHeight: '90%',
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10
  },
  switchLabel: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  selectLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 8
  },
  noDataError: {
    color: PremiumTheme.colors.error,
    fontSize: 12,
    marginBottom: 15
  },
  pickerContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: 6,
    maxHeight: 180,
    marginBottom: 15
  },
  pickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 4
  },
  pickerItemActive: {
    backgroundColor: 'rgba(214, 175, 55, 0.1)'
  },
  pickerItemText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12
  },
  pickerItemTextActive: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold'
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15
  },
  dayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    justifyContent: 'center',
    alignItems: 'center'
  },
  dayButtonActive: {
    backgroundColor: PremiumTheme.colors.accent,
    borderColor: PremiumTheme.colors.accent
  },
  dayButtonText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 12,
    fontWeight: 'bold'
  },
  dayButtonTextActive: {
    color: PremiumTheme.colors.background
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
  },
  premiumModalBorder: {
    borderColor: PremiumTheme.colors.accent,
    borderWidth: 1.5
  },
  routineDetailScroll: {
    padding: PremiumTheme.spacing.md,
    paddingBottom: 40
  },
  emptyDetailContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40
  },
  emptyDetailText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center'
  },
  detailDaySection: {
    marginBottom: PremiumTheme.spacing.lg
  },
  detailDayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.sm
  },
  detailDayTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.5
  },
  detailDayDivider: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(214, 175, 55, 0.15)',
    marginLeft: 10
  },
  detailWorkoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    padding: PremiumTheme.spacing.sm,
    marginBottom: PremiumTheme.spacing.xs
  },
  detailWorkoutTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4
  },
  detailWorkoutMeta: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  detailWorkoutMetaText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11
  },
  viewWorkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6
  },
  viewWorkoutBtnText: {
    color: PremiumTheme.colors.background,
    fontSize: 10,
    fontWeight: 'bold'
  },
  modalSubtitleText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    marginTop: 2
  },
  modalCloseBtn: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#121212',
    borderRadius: 8,
    padding: 4,
    marginHorizontal: PremiumTheme.spacing.lg,
    marginBottom: PremiumTheme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)'
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 6
  },
  tabButtonActive: {
    backgroundColor: PremiumTheme.colors.accent
  },
  tabButtonText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  tabButtonTextActive: {
    color: PremiumTheme.colors.background
  },
  foodFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 15
  },
  foodFilterPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border
  },
  foodFilterPillActive: {
    backgroundColor: 'rgba(214, 175, 55, 0.15)',
    borderColor: PremiumTheme.colors.accent
  },
  foodFilterText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '500'
  },
  foodFilterTextActive: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold'
  },
  categoryPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15
  },
  categoryPill: {
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border
  },
  categoryPillActive: {
    backgroundColor: 'rgba(214, 175, 55, 0.15)',
    borderColor: PremiumTheme.colors.accent
  },
  categoryPillText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '500'
  },
  categoryPillTextActive: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold'
  },
  preassignSection: {
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 15
  },
  preassignTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 12
  },
  selectLabelSmall: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 8
  },
  horizontalSlider: {
    flexDirection: 'row',
    marginBottom: 10
  },
  sliderCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    borderRadius: 8,
    padding: 10,
    marginRight: 8,
    width: 130,
    justifyContent: 'center'
  },
  sliderCardActive: {
    borderColor: PremiumTheme.colors.accent,
    backgroundColor: 'rgba(214, 175, 55, 0.1)'
  },
  sliderCardTitle: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '500'
  },
  sliderCardTitleActive: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold'
  },
  sliderCardSubtitle: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    marginTop: 2
  },
  daysRowSmall: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 4
  },
  dayButtonSmall: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    justifyContent: 'center',
    alignItems: 'center'
  },
  dayButtonSmallActive: {
    backgroundColor: PremiumTheme.colors.accent,
    borderColor: PremiumTheme.colors.accent
  },
  dayButtonSmallText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 10,
    fontWeight: 'bold'
  },
  dayButtonSmallTextActive: {
    color: PremiumTheme.colors.background
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5
  },
  addButtonInline: {
    backgroundColor: PremiumTheme.colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 6,
    marginVertical: 12
  },
  addButtonInlineText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 0.5
  },
  queuedList: {
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: 8,
    marginTop: 5,
    marginBottom: 15
  },
  queuedHeader: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 6
  },
  queuedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.02)'
  },
  queuedItemTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 11,
    fontWeight: 'bold'
  },
  queuedItemMeta: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 9,
    marginTop: 1
  },
  queuedRemoveBtn: {
    padding: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.02)'
  },
  categoryPillRowSmall: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 4
  },
  categoryPillSmall: {
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border
  },
  categoryPillSmallActive: {
    backgroundColor: 'rgba(214, 175, 55, 0.15)',
    borderColor: PremiumTheme.colors.accent
  },
  categoryPillSmallInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: PremiumTheme.colors.border
  },
  categoryPillTextSmall: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '500'
  },
  categoryPillTextSmallActive: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold'
  },
  categoryPillTextSmallInactive: {
    color: PremiumTheme.colors.textSecondary
  }
});
