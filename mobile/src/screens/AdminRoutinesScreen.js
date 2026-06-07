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
  const [loading, setLoading] = useState(true);

  // Modals visibility
  const [routineModalVisible, setRoutineModalVisible] = useState(false);
  const [workoutModalVisible, setWorkoutModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);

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

  // Assignment States
  const [selectedClientId, setSelectedClientId] = useState('');

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [routinesRes, workoutsRes, clientsRes] = await Promise.all([
        apiRequest('/routines', { method: 'GET' }, token),
        apiRequest('/workouts', { method: 'GET' }, token),
        apiRequest('/auth/clients', { method: 'GET' }, token)
      ]);

      if (routinesRes.status === 'success') setRoutines(routinesRes.data);
      if (workoutsRes.status === 'success') setWorkouts(workoutsRes.data);
      if (clientsRes.status === 'success') setClients(clientsRes.data);

    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudo cargar la información del servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoutine = async () => {
    if (!routineName.trim()) {
      Alert.alert('Error', 'El nombre es obligatorio.');
      return;
    }

    try {
      const res = await apiRequest('/routines', {
        method: 'POST',
        body: {
          name: routineName,
          description: routineDesc,
          isTemplate,
          clientId: null
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert('Éxito', 'Rutina creada correctamente.');
        setRoutineName('');
        setRoutineDesc('');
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
      Alert.alert('Error', 'Debe seleccionar un socio.');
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
        Alert.alert('Éxito', 'Plantilla asignada y configurada para el socio.');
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

  const renderRoutineDetailModal = () => {
    if (!selectedRoutineForDetail) return null;

    const grouped = getGroupedWorkouts(selectedRoutineForDetail);
    const dayNames = {
      1: 'Lunes', 2: 'Martes', 3: 'Miércoles',
      4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo'
    };

    const hasWorkouts = selectedRoutineForDetail.routineWorkouts && selectedRoutineForDetail.routineWorkouts.length > 0;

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
              {!hasWorkouts ? (
                <View style={styles.emptyDetailContainer}>
                  <Ionicons name="fitness-outline" size={48} color={PremiumTheme.colors.disabled} />
                  <Text style={styles.emptyDetailText}>No hay ejercicios asignados a esta rutina.</Text>
                </View>
              ) : (
                [1, 2, 3, 4, 5, 6, 7].map(day => {
                  const dayWorkouts = grouped[day] || [];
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
                Socio: {item.assignedUser.profile?.fullName || item.assignedUser.email}
              </Text>
            )}
          </View>

          <View style={styles.actionColumn}>
            <Pressable style={styles.actionBtn} onPress={(e) => {
              e.stopPropagation();
              setSelectedRoutine(item);
              setWorkoutModalVisible(true);
            }}>
              <Ionicons name="barbell" size={18} color={PremiumTheme.colors.accent} />
            </Pressable>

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

        {/* Routine Workouts List inside Card */}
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
      </Pressable>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <NeonTitle text="RUTINAS" subtitle="ADMINISTRACIÓN" />
        <Pressable style={styles.addButton} onPress={() => setRoutineModalVisible(true)}>
          <Ionicons name="add" size={24} color={PremiumTheme.colors.background} />
          <Text style={styles.addButtonText}>NUEVA</Text>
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
          <Pressable style={styles.emptyButton} onPress={() => setRoutineModalVisible(true)}>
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

      {/* 1. Modal: Create Routine */}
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
              <Text style={styles.modalTitle}>ASIGNAR A SOCIO</Text>
              <Pressable onPress={() => setAssignModalVisible(false)}>
                <Ionicons name="close" size={24} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
              <Text style={styles.selectLabel}>SELECCIONAR SOCIO CLIENTE</Text>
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
  }
});
