import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert, ActivityIndicator, FlatList, Modal, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from '../components/PremiumInput';
import { NeonTitle } from '../components/NeonTitle';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown, FadeInUp, FadeInRight } from 'react-native-reanimated';

const screenWidth = Dimensions.get('window').width;

const STEPS = [
  { num: 1, label: 'GENERAL', icon: 'person-outline' },
  { num: 2, label: 'CUERPO', icon: 'body-outline' },
  { num: 3, label: 'RUTINA', icon: 'barbell-outline' },
  { num: 4, label: 'COMIDA', icon: 'restaurant-outline' }
];

export const AdminRegisterClientScreen = () => {
  const { token } = useAuth();
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'register'
  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);

  // Stepper states
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: General Info
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});

  // Step 2: Anthropometric
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');

  // Step 3: Workout Routine
  const [routineTemplates, setRoutineTemplates] = useState([]);
  const [selectedRoutineId, setSelectedRoutineId] = useState(null);
  const [loadingRoutines, setLoadingRoutines] = useState(false);

  // Step 4: Meal Routine (placeholder for future)
  const [selectedMealId, setSelectedMealId] = useState(null);

  // Edit Modal states
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', phone: '', age: '', weight: '', height: '' });
  const [profileImage, setProfileImage] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [deletingClient, setDeletingClient] = useState(false);
  const [clientRoutines, setClientRoutines] = useState([]);
  const [loadingClientRoutines, setLoadingClientRoutines] = useState(false);
  const [progressData, setProgressData] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [clientVisualProgress, setClientVisualProgress] = useState([]);
  const [loadingVisualProgress, setLoadingVisualProgress] = useState(false);

  useEffect(() => {
    if (viewMode === 'list') {
      fetchClients();
    }
  }, [viewMode]);

  useEffect(() => {
    if (viewMode === 'register' && currentStep === 3) {
      fetchRoutineTemplates();
    }
  }, [viewMode, currentStep]);

  const fetchClients = async () => {
    try {
      setLoadingClients(true);
      const res = await apiRequest('/auth/clients', { method: 'GET' }, token);
      if (res.status === 'success') {
        setClients(res.data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudieron cargar los clientes.');
    } finally {
      setLoadingClients(false);
    }
  };

  const fetchRoutineTemplates = async () => {
    try {
      setLoadingRoutines(true);
      const res = await apiRequest('/routines', { method: 'GET' }, token);
      if (res.status === 'success') {
        setRoutineTemplates(res.data.filter(r => r.isTemplate));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingRoutines(false);
    }
  };

  const openStepper = () => {
    resetForm();
    setViewMode('register');
  };

  const closeStepper = () => {
    setViewMode('list');
  };

  const validateStep1 = () => {
    const tempErrors = {};
    if (!fullName.trim() || fullName.length < 3) tempErrors.fullName = 'Mínimo 3 caracteres.';
    if (!email.includes('@') || !email.includes('.')) tempErrors.email = 'Correo inválido.';
    if (password.length < 8) tempErrors.password = 'Mínimo 8 caracteres.';
    if (!phone.trim() || phone.length < 7) tempErrors.phone = 'Teléfono inválido.';
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const validateStep2 = () => {
    const tempErrors = {};
    if (!age.trim() || parseInt(age) < 10 || parseInt(age) > 100) tempErrors.age = 'Edad entre 10 y 100.';
    if (!weight.trim() || parseFloat(weight) < 20 || parseFloat(weight) > 300) tempErrors.weight = 'Peso entre 20 y 300 kg.';
    if (!height.trim() || parseFloat(height) < 80 || parseFloat(height) > 250) tempErrors.height = 'Altura entre 80 y 250 cm.';
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    setErrors({});
    setCurrentStep(prev => Math.min(prev + 1, 4));
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSkip = () => {
    if (currentStep === 3) {
      setSelectedRoutineId(null);
      setCurrentStep(4);
    } else if (currentStep === 4) {
      setSelectedMealId(null);
      handleRegister();
    }
  };

  const handleRegister = async () => {
    try {
      setSubmitting(true);

      const registerRes = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          email,
          password,
          role: 'CLIENT',
          fullName,
          phone,
          age: parseInt(age),
          weight: parseFloat(weight),
          height: parseFloat(height)
        }
      }, token);

      if (registerRes.status === 'success') {
        const newClientId = registerRes.user?.id || registerRes.data?.id;

        if (selectedRoutineId && newClientId) {
          try {
            await apiRequest('/routines/assign', {
              method: 'POST',
              body: {
                templateRoutineId: selectedRoutineId,
                clientId: newClientId
              }
            }, token);
          } catch (assignErr) {
            console.warn('Routine assignment failed:', assignErr);
          }
        }

        Alert.alert(
          '¡Cliente Registrado!',
          `${fullName} ha sido registrado exitosamente.`,
          [{ text: 'ACEPTAR', onPress: () => setViewMode('list') }]
        );
      } else {
        Alert.alert('Error', registerRes.message || 'No se pudo registrar el cliente.');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Error al registrar el cliente.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setCurrentStep(1);
    setFullName('');
    setEmail('');
    setPassword('');
    setPhone('');
    setAge('');
    setWeight('');
    setHeight('');
    setSelectedRoutineId(null);
    setSelectedMealId(null);
    setErrors({});
  };

  const openClientModal = async (client) => {
    setSelectedClient(client);
    setEditForm({
      fullName: client.fullName || client.profile?.fullName || '',
      phone: client.profile?.phone || '',
      age: client.profile?.age ? String(client.profile.age) : '',
      weight: client.profile?.weight ? String(client.profile.weight) : '',
      height: client.profile?.height ? String(client.profile.height) : ''
    });
    setProfileImage(client.profile?.profilePictureUrl || null);
    setEditModalVisible(true);
    fetchClientRoutines(client.id);
    fetchClientProgress(client.id);
    fetchClientVisualProgress(client.id);
  };

  const fetchClientVisualProgress = async (clientId) => {
    try {
      setLoadingVisualProgress(true);
      const res = await apiRequest(`/progress/visual?userId=${clientId}`, { method: 'GET' }, token);
      if (res.status === 'success') {
        setClientVisualProgress(res.data || []);
      } else {
        setClientVisualProgress([]);
      }
    } catch (err) {
      console.warn('Error fetching client visual progress:', err);
      setClientVisualProgress([]);
    } finally {
      setLoadingVisualProgress(false);
    }
  };

  const fetchClientProgress = async (clientId) => {
    try {
      setLoadingProgress(true);
      const res = await apiRequest(`/routines/progress/${clientId}`, { method: 'GET' }, token);
      if (res.status === 'success') {
        setProgressData(res.data);
      } else {
        setProgressData(null);
      }
    } catch (err) {
      console.warn('Error fetching client progress:', err);
      setProgressData(null);
    } finally {
      setLoadingProgress(false);
    }
  };

  const fetchClientRoutines = async (clientId) => {
    try {
      setLoadingClientRoutines(true);
      const res = await apiRequest('/routines', { method: 'GET' }, token);
      if (res.status === 'success') {
        const filtered = res.data.filter(r => r.assignedUserId === clientId && !r.isTemplate);
        setClientRoutines(filtered);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingClientRoutines(false);
    }
  };

  const pickProfileImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Se necesita acceso a la galería para seleccionar una foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85
    });

    if (!result.canceled && result.assets && result.assets[0]) {
      const localUri = result.assets[0].uri;
      setProfileImage(localUri);

      try {
        const formData = new FormData();
        formData.append('file', {
          uri: localUri,
          name: 'profile.jpg',
          type: 'image/jpeg'
        });
        const uploadRes = await apiRequest('/upload/image', { method: 'POST', body: formData }, token);
        if (uploadRes.status === 'success' && uploadRes.data?.url) {
          setProfileImage(uploadRes.data.url);
        }
      } catch (uploadErr) {
        console.warn('Image upload failed, using local URI:', uploadErr);
      }
    }
  };

  const saveClientProfile = async () => {
    if (!selectedClient) return;
    try {
      setSavingProfile(true);
      const updateData = {
        fullName: editForm.fullName,
        phone: editForm.phone,
        age: editForm.age ? parseInt(editForm.age) : null,
        weight: editForm.weight ? parseFloat(editForm.weight) : null,
        height: editForm.height ? parseFloat(editForm.height) : null,
        profilePictureUrl: profileImage || null
      };

      const res = await apiRequest(`/auth/clients/${selectedClient.id}`, {
        method: 'PUT',
        body: updateData
      }, token);

      if (res.status === 'success') {
        Alert.alert('¡Actualizado!', 'Datos del cliente actualizados correctamente.');
        setEditModalVisible(false);
        fetchClients();
      } else {
        Alert.alert('Error', res.message || 'No se pudo actualizar el cliente.');
      }
    } catch (err) {
      Alert.alert('Error', 'Error al guardar los cambios.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteClient = () => {
    if (!selectedClient) return;
    Alert.alert(
      '⚠️ Eliminar Cliente',
      `¿Estás seguro de eliminar a ${selectedClient.fullName || selectedClient.profile?.fullName}? Esta acción eliminará su cuenta, rutinas y todo su historial. No se puede deshacer.`,
      [
        { text: 'CANCELAR', style: 'cancel' },
        {
          text: 'ELIMINAR',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingClient(true);
              const res = await apiRequest(`/auth/clients/${selectedClient.id}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('Eliminado', 'El cliente ha sido eliminado del sistema.');
                setEditModalVisible(false);
                fetchClients();
              } else {
                Alert.alert('Error', res.message || 'No se pudo eliminar el cliente.');
              }
            } catch (err) {
              Alert.alert('Error', 'Error al eliminar el cliente.');
            } finally {
              setDeletingClient(false);
            }
          }
        }
      ]
    );
  };

  const handleUnlinkRoutine = (routineId, routineName) => {
    Alert.alert(
      'Desvincular Rutina',
      `¿Desvincular "${routineName}" de este cliente?`,
      [
        { text: 'CANCELAR', style: 'cancel' },
        {
          text: 'DESVINCULAR',
          onPress: async () => {
            try {
              await apiRequest(`/routines/${routineId}`, { method: 'DELETE' }, token);
              if (selectedClient) fetchClientRoutines(selectedClient.id);
            } catch (err) {
              Alert.alert('Error', 'No se pudo desvincular la rutina.');
            }
          }
        }
      ]
    );
  };

  const handleAssignNewRoutine = async (templateId) => {
    if (!selectedClient) return;
    try {
      const res = await apiRequest('/routines/assign', {
        method: 'POST',
        body: {
          templateRoutineId: templateId,
          clientId: selectedClient.id
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert('Asignada', 'Rutina asignada correctamente.');
        fetchClientRoutines(selectedClient.id);
      } else {
        Alert.alert('Error', res.message || 'No se pudo asignar la rutina.');
      }
    } catch (err) {
      Alert.alert('Error', 'Error al asignar la rutina.');
    }
  };

  const getClientInitials = (name) => {
    if (!name) return 'S';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const renderClientCard = ({ item }) => {
    const activeRoutine = item.routines && item.routines.length > 0 ? item.routines[0] : null;

    return (
      <Pressable
        onPress={() => openClientModal(item)}
        style={({ pressed }) => [
          styles.clientCard,
          pressed && styles.clientCardPressed
        ]}
      >
        <View style={styles.clientHeader}>
          <View style={styles.clientNameRow}>
            <View style={styles.avatarContainer}>
              {item.profile?.profilePictureUrl ? (
                <Image source={{ uri: item.profile.profilePictureUrl }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{getClientInitials(item.fullName)}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.clientName} numberOfLines={1}>{item.fullName}</Text>
              
              <View style={styles.clientContactRow}>
                <Ionicons name="mail-outline" size={12} color={PremiumTheme.colors.textSecondary} />
                <Text style={styles.clientContactText} numberOfLines={1}>{item.email}</Text>
              </View>
              
              {item.profile?.phone ? (
                <View style={styles.clientContactRow}>
                  <Ionicons name="call-outline" size={12} color={PremiumTheme.colors.textSecondary} />
                  <Text style={styles.clientContactText} numberOfLines={1}>{item.profile.phone}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Anthropometric Badges */}
        <View style={styles.statsBadgeRow}>
          {item.profile?.age ? (
            <View style={styles.statBadge}>
              <Ionicons name="calendar-outline" size={10} color={PremiumTheme.colors.accent} />
              <Text style={styles.statBadgeText}>{item.profile.age} años</Text>
            </View>
          ) : null}

          {item.profile?.weight ? (
            <View style={styles.statBadge}>
              <Ionicons name="scale-outline" size={10} color={PremiumTheme.colors.accent} />
              <Text style={styles.statBadgeText}>{item.profile.weight} kg</Text>
            </View>
          ) : null}

          {item.profile?.height ? (
            <View style={styles.statBadge}>
              <Ionicons name="resize-outline" size={10} color={PremiumTheme.colors.accent} />
              <Text style={styles.statBadgeText}>{item.profile.height} cm</Text>
            </View>
          ) : null}
        </View>

        {/* Assigned Routine Badge */}
        {activeRoutine ? (
          <View style={styles.routineBadge}>
            <Ionicons name="barbell-outline" size={12} color={PremiumTheme.colors.accent} />
            <Text style={styles.routineBadgeText} numberOfLines={1}>
              RUTINA: {activeRoutine.name.toUpperCase()}
            </Text>
          </View>
        ) : (
          <View style={[styles.routineBadge, styles.routineBadgeEmpty]}>
            <Ionicons name="barbell-outline" size={12} color={PremiumTheme.colors.disabled} />
            <Text style={[styles.routineBadgeText, styles.routineBadgeTextEmpty]}>
              SIN RUTINA ASIGNADA
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  const renderStepperBar = () => (
    <View style={styles.stepperContainer}>
      {STEPS.map((step, index) => {
        const isActive = currentStep === step.num;
        const isCompleted = currentStep > step.num;

        return (
          <React.Fragment key={step.num}>
            <View style={styles.stepItem}>
              <View style={[
                styles.stepDot,
                isActive && styles.stepDotActive,
                isCompleted && styles.stepDotCompleted
              ]}>
                {isCompleted ? (
                  <Ionicons name="checkmark" size={14} color={PremiumTheme.colors.background} />
                ) : (
                  <Ionicons
                    name={step.icon}
                    size={14}
                    color={isActive ? PremiumTheme.colors.background : PremiumTheme.colors.disabled}
                  />
                )}
              </View>
              <Text style={[
                styles.stepLabel,
                isActive && styles.stepLabelActive,
                isCompleted && styles.stepLabelCompleted
              ]}>
                {step.label}
              </Text>
            </View>
            {index < STEPS.length - 1 && (
              <View style={[
                styles.stepLine,
                isCompleted && styles.stepLineCompleted
              ]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );

  const renderStep1 = () => (
    <Animated.View entering={FadeInRight.duration(400)} key="step1">
      <View style={styles.stepHeader}>
        <Ionicons name="person-outline" size={22} color={PremiumTheme.colors.accent} />
        <Text style={styles.stepTitle}>INFORMACIÓN GENERAL</Text>
      </View>
      <Text style={styles.stepSubtitle}>Datos de acceso e identificación del nuevo cliente.</Text>

      <PremiumInput
        label="NOMBRE COMPLETO"
        value={fullName}
        onChangeText={setFullName}
        type="alpha"
        errorMessage={errors.fullName}
        icon="person"
        tooltipText="Nombre y apellidos del cliente."
      />

      <PremiumInput
        label="CORREO ELECTRÓNICO"
        value={email}
        onChangeText={setEmail}
        errorMessage={errors.email}
        icon="mail-outline"
        tooltipText="Correo para el acceso al sistema."
      />

      <PremiumInput
        label="CONTRASEÑA"
        value={password}
        onChangeText={setPassword}
        type="password"
        errorMessage={errors.password}
        icon="lock-closed-outline"
        tooltipText="Clave de acceso. Mínimo 8 caracteres."
      />

      <PremiumInput
        label="TELÉFONO"
        value={phone}
        onChangeText={setPhone}
        type="numeric"
        errorMessage={errors.phone}
        icon="call-outline"
        tooltipText="Número de contacto directo."
      />
    </Animated.View>
  );

  const renderStep2 = () => (
    <Animated.View entering={FadeInRight.duration(400)} key="step2">
      <View style={styles.stepHeader}>
        <Ionicons name="body-outline" size={22} color={PremiumTheme.colors.accent} />
        <Text style={styles.stepTitle}>DATOS ANTROPOMÉTRICOS</Text>
      </View>
      <Text style={styles.stepSubtitle}>Medidas corporales para la personalización de rutinas.</Text>

      <PremiumInput
        label="EDAD"
        value={age}
        onChangeText={setAge}
        type="numeric"
        errorMessage={errors.age}
        icon="calendar-outline"
        tooltipText="Edad actual en años."
      />

      <PremiumInput
        label="PESO (KG)"
        value={weight}
        onChangeText={setWeight}
        type="numeric"
        errorMessage={errors.weight}
        icon="scale-outline"
        tooltipText="Peso corporal actual en kilogramos."
      />

      <PremiumInput
        label="ALTURA (CM)"
        value={height}
        onChangeText={setHeight}
        type="numeric"
        errorMessage={errors.height}
        icon="resize-outline"
        tooltipText="Estatura en centímetros."
      />
    </Animated.View>
  );

  const renderStep3 = () => (
    <Animated.View entering={FadeInRight.duration(400)} key="step3">
      <View style={styles.stepHeader}>
        <Ionicons name="barbell-outline" size={22} color={PremiumTheme.colors.accent} />
        <Text style={styles.stepTitle}>RUTINA DE ENTRENAMIENTO</Text>
      </View>
      <Text style={styles.stepSubtitle}>Selecciona una plantilla de entrenamiento para el nuevo cliente. Este paso es opcional.</Text>

      {loadingRoutines ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={PremiumTheme.colors.accent} />
        </View>
      ) : routineTemplates.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="calendar-outline" size={36} color={PremiumTheme.colors.disabled} />
          <Text style={styles.emptyBoxText}>No hay plantillas de rutinas disponibles.</Text>
        </View>
      ) : (
        <View style={styles.templateList}>
          {routineTemplates.map(tmpl => (
            <Pressable
              key={tmpl.id}
              style={[
                styles.templateCard,
                selectedRoutineId === tmpl.id && styles.templateCardActive
              ]}
              onPress={() => setSelectedRoutineId(
                selectedRoutineId === tmpl.id ? null : tmpl.id
              )}
            >
              <View style={styles.templateCardRow}>
                <Ionicons
                  name={selectedRoutineId === tmpl.id ? "checkbox" : "square-outline"}
                  size={20}
                  color={selectedRoutineId === tmpl.id ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled}
                  style={{ marginRight: 10 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[
                    styles.templateName,
                    selectedRoutineId === tmpl.id && styles.templateNameActive
                  ]}>
                    {tmpl.name}
                  </Text>
                  {tmpl.description ? (
                    <Text style={styles.templateDesc} numberOfLines={1}>{tmpl.description}</Text>
                  ) : null}
                  <Text style={styles.templateMeta}>
                    {tmpl.routineWorkouts?.length || 0} ejercicios incluidos
                  </Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Animated.View>
  );

  const renderStep4 = () => (
    <Animated.View entering={FadeInRight.duration(400)} key="step4">
      <View style={styles.stepHeader}>
        <Ionicons name="restaurant-outline" size={22} color={PremiumTheme.colors.accent} />
        <Text style={styles.stepTitle}>RUTINA DE COMIDAS</Text>
      </View>
      <Text style={styles.stepSubtitle}>Selecciona un plan nutricional para el nuevo cliente. Este paso es opcional.</Text>

      <View style={styles.emptyBox}>
        <Ionicons name="nutrition-outline" size={36} color={PremiumTheme.colors.disabled} />
        <Text style={styles.emptyBoxText}>Los planes nutricionales estarán disponibles próximamente.</Text>
        <Text style={styles.emptyBoxHint}>Puedes omitir este paso y asignar un plan más tarde.</Text>
      </View>
    </Animated.View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <NeonTitle 
          text={viewMode === 'list' ? "CLIENTES" : "REGISTRO"} 
          subtitle={viewMode === 'list' ? "CLUB DE ALTO RENDIMIENTO" : "NUEVO CLIENTE"} 
        />
        {viewMode === 'list' ? (
          <Pressable style={styles.headerBtn} onPress={openStepper}>
            <Ionicons name="person-add-outline" size={20} color={PremiumTheme.colors.background} />
            <Text style={styles.headerBtnText}>NUEVO</Text>
          </Pressable>
        ) : (
          <Pressable style={[styles.headerBtn, styles.headerBtnCancel]} onPress={closeStepper}>
            <Ionicons name="close" size={20} color={PremiumTheme.colors.textPrimary} />
          </Pressable>
        )}
      </View>

      {/* Main Mode Layout */}
      {viewMode === 'list' ? (
        loadingClients ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
          </View>
        ) : clients.length === 0 ? (
          <View style={styles.emptyListContainer}>
            <Ionicons name="people-outline" size={64} color={PremiumTheme.colors.disabled} />
            <Text style={styles.emptyListText}>No hay clientes registrados en el club.</Text>
            <Pressable style={styles.emptyListBtn} onPress={openStepper}>
              <Text style={styles.emptyListBtnText}>REGISTRAR PRIMER CLIENTE</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={clients}
            renderItem={renderClientCard}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshing={loadingClients}
            onRefresh={fetchClients}
          />
        )
      ) : (
        /* Stepper Registration Mode */
        <View style={{ flex: 1 }}>
          {/* Stepper Bar */}
          {renderStepperBar()}

          {/* Step Content */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {renderCurrentStep()}
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.footer}>
            {currentStep > 1 ? (
              <Pressable style={styles.backBtn} onPress={handleBack}>
                <Ionicons name="arrow-back" size={18} color={PremiumTheme.colors.textSecondary} />
                <Text style={styles.backBtnText}>ATRÁS</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.backBtn} onPress={closeStepper}>
                <Text style={styles.backBtnText}>CANCELAR</Text>
              </Pressable>
            )}

            {(currentStep === 3 || currentStep === 4) && (
              <Pressable style={styles.skipBtn} onPress={handleSkip}>
                <Text style={styles.skipBtnText}>OMITIR</Text>
                <Ionicons name="play-skip-forward-outline" size={16} color={PremiumTheme.colors.disabled} />
              </Pressable>
            )}

            {currentStep < 4 ? (
              <Pressable style={styles.nextBtn} onPress={handleNext}>
                <Text style={styles.nextBtnText}>SIGUIENTE</Text>
                <Ionicons name="arrow-forward" size={18} color={PremiumTheme.colors.background} />
              </Pressable>
            ) : (
              <Pressable
                style={[styles.nextBtn, styles.registerBtn]}
                onPress={handleRegister}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={PremiumTheme.colors.background} />
                ) : (
                  <>
                    <Ionicons name="checkmark-done" size={18} color={PremiumTheme.colors.background} style={{ marginRight: 6 }} />
                    <Text style={styles.nextBtnText}>REGISTRAR</Text>
                  </>
                )}
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Edit & Management Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>GESTIÓN DE CLIENTE</Text>
              <Pressable onPress={() => setEditModalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalScroll}>
              {selectedClient && (
                <View style={styles.modalBody}>
                  {/* Photo Section */}
                  <View style={styles.photoSection}>
                    <Pressable onPress={pickProfileImage} style={styles.modalAvatarContainer}>
                      {profileImage ? (
                        <Image source={{ uri: profileImage }} style={styles.modalAvatar} />
                      ) : (
                        <Text style={styles.modalAvatarText}>
                          {getClientInitials(selectedClient.fullName || selectedClient.profile?.fullName)}
                        </Text>
                      )}
                      <View style={styles.editPhotoBadge}>
                        <Ionicons name="camera" size={14} color={PremiumTheme.colors.background} />
                      </View>
                    </Pressable>
                    <Text style={styles.modalEmail}>{selectedClient.email}</Text>
                    <Pressable style={styles.changePhotoBtn} onPress={pickProfileImage}>
                      <Text style={styles.changePhotoBtnText}>CAMBIAR FOTO</Text>
                    </Pressable>
                  </View>

                  {/* Form fields */}
                  <View style={styles.modalForm}>
                    <PremiumInput
                      label="NOMBRE COMPLETO"
                      value={editForm.fullName}
                      onChangeText={(txt) => setEditForm({ ...editForm, fullName: txt })}
                      icon="person"
                    />

                    <PremiumInput
                      label="TELÉFONO"
                      value={editForm.phone}
                      onChangeText={(txt) => setEditForm({ ...editForm, phone: txt })}
                      type="numeric"
                      icon="call-outline"
                    />

                    <View style={styles.formRow}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <PremiumInput
                          label="EDAD"
                          value={editForm.age}
                          onChangeText={(txt) => setEditForm({ ...editForm, age: txt })}
                          type="numeric"
                          icon="calendar-outline"
                        />
                      </View>
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <PremiumInput
                          label="PESO (KG)"
                          value={editForm.weight}
                          onChangeText={(txt) => setEditForm({ ...editForm, weight: txt })}
                          type="numeric"
                          icon="scale-outline"
                        />
                      </View>
                    </View>

                    <PremiumInput
                      label="ALTURA (CM)"
                      value={editForm.height}
                      onChangeText={(txt) => setEditForm({ ...editForm, height: txt })}
                      type="numeric"
                      icon="resize-outline"
                    />

                    <Pressable
                      style={[styles.saveBtn, savingProfile && styles.saveBtnDisabled]}
                      onPress={saveClientProfile}
                      disabled={savingProfile}
                    >
                      {savingProfile ? (
                        <ActivityIndicator size="small" color={PremiumTheme.colors.background} />
                      ) : (
                        <Text style={styles.saveBtnText}>GUARDAR CAMBIOS</Text>
                      )}
                    </Pressable>
                  </View>

                  {/* Visual Progress Section */}
                  <View style={styles.modalSection}>
                    <View style={styles.modalSectionHeader}>
                      <Ionicons name="eye-outline" size={16} color={PremiumTheme.colors.accent} />
                      <Text style={styles.modalSectionTitle}>PROGRESO VISUAL Y PESO</Text>
                    </View>

                    {loadingVisualProgress ? (
                      <ActivityIndicator size="small" color={PremiumTheme.colors.accent} style={{ marginVertical: 20 }} />
                    ) : (
                      <View>
                        {/* Weight Summary Row */}
                        <View style={styles.weightSummaryRow}>
                          <View style={styles.weightSummaryCard}>
                            <Text style={styles.weightSummaryVal}>
                              {clientVisualProgress.length > 0 ? `${clientVisualProgress[clientVisualProgress.length - 1].weight} kg` : (selectedClient.profile?.weight ? `${selectedClient.profile.weight} kg` : 'N/A')}
                            </Text>
                            <Text style={styles.weightSummaryLbl}>Peso Inicial</Text>
                          </View>
                          <View style={styles.weightSummaryCard}>
                            <Text style={styles.weightSummaryVal}>
                              {clientVisualProgress.length > 0 ? `${clientVisualProgress[0].weight} kg` : (selectedClient.profile?.weight ? `${selectedClient.profile.weight} kg` : 'N/A')}
                            </Text>
                            <Text style={styles.weightSummaryLbl}>Peso Actual</Text>
                          </View>
                          <View style={styles.weightSummaryCard}>
                            <Text style={styles.weightSummaryVal}>
                              {clientVisualProgress.length > 0 ? `${clientVisualProgress[0].targetWeight} kg` : 'N/A'}
                            </Text>
                            <Text style={styles.weightSummaryLbl}>Meta Actual</Text>
                          </View>
                        </View>

                        {/* Weight history line chart (synced in real time) */}
                        {clientVisualProgress.length >= 2 ? (
                          <View style={{ marginVertical: 10 }}>
                            <Text style={styles.chartTitle}>Evolución de Peso (Historial)</Text>
                            <LineChart
                              data={{
                                labels: clientVisualProgress.slice(0, 7).reverse().map(vp => {
                                  const d = new Date(vp.createdAt);
                                  return `${d.getDate()}/${d.getMonth() + 1}`;
                                }),
                                datasets: [{
                                  data: clientVisualProgress.slice(0, 7).reverse().map(vp => vp.weight)
                                }]
                              }}
                              width={screenWidth - 48}
                              height={160}
                              yAxisSuffix=" kg"
                              chartConfig={{
                                backgroundColor: '#121212',
                                backgroundGradientFrom: '#121212',
                                backgroundGradientTo: '#1e1e1e',
                                decimalPlaces: 1,
                                color: (opacity = 1) => `rgba(214, 175, 55, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity * 0.7})`,
                                style: { borderRadius: 12 },
                                propsForDots: {
                                  r: '4',
                                  strokeWidth: '1.5',
                                  stroke: PremiumTheme.colors.accent
                                },
                                propsForBackgroundLines: {
                                  stroke: 'rgba(255, 255, 255, 0.05)',
                                  strokeDasharray: '3'
                                }
                              }}
                              bezier
                              style={{
                                marginVertical: 8,
                                borderRadius: 12,
                                borderWidth: 1,
                                borderColor: 'rgba(214, 175, 55, 0.1)'
                              }}
                            />
                          </View>
                        ) : null}

                        {/* Photos gallery */}
                        <Text style={styles.chartTitle}>Galería de Cambio Físico</Text>
                        {clientVisualProgress.length === 0 ? (
                          <View style={styles.emptyProgressBox}>
                            <Ionicons name="images-outline" size={24} color={PremiumTheme.colors.disabled} />
                            <Text style={styles.emptyProgressText}>El cliente aún no ha subido fotos de progreso.</Text>
                          </View>
                        ) : (
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.adminPhotoScroll}>
                            {clientVisualProgress.map((item) => (
                              <View key={item.id} style={styles.adminPhotoCard}>
                                <Image source={{ uri: item.photoUrl }} style={styles.adminPhotoImage} contentFit="cover" transition={200} />
                                <View style={styles.photoInfoOverlay}>
                                  <Text style={styles.photoWeight}>{item.weight} kg</Text>
                                  <Text style={styles.photoDate}>
                                    {new Date(item.createdAt).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}
                                  </Text>
                                </View>
                              </View>
                            ))}
                          </ScrollView>
                        )}
                      </View>
                    )}
                  </View>

                  {/* Progress Section (react-native-chart-kit) */}
                  <View style={styles.modalSection}>
                    <View style={styles.modalSectionHeader}>
                      <Ionicons name="trending-up-outline" size={16} color={PremiumTheme.colors.accent} />
                      <Text style={styles.modalSectionTitle}>RENDIMIENTO Y PROGRESO SEMANAL</Text>
                    </View>

                    {loadingProgress ? (
                      <ActivityIndicator size="small" color={PremiumTheme.colors.accent} style={{ marginVertical: 20 }} />
                    ) : progressData && progressData.chartData ? (
                      <View style={styles.chartContainer}>
                        {/* Summary details */}
                        <View style={styles.summaryStatsRow}>
                          <View style={styles.summaryStatCard}>
                            <Text style={styles.summaryStatVal}>
                              {progressData.summary?.completedWorkoutsCount || 0}
                            </Text>
                            <Text style={styles.summaryStatLbl}>Rutinas Completas</Text>
                          </View>
                          <View style={styles.summaryStatCard}>
                            <Text style={styles.summaryStatVal}>
                              {progressData.summary?.totalVolumeLifted ? (progressData.summary.totalVolumeLifted >= 1000 ? `${(progressData.summary.totalVolumeLifted / 1000).toFixed(1)}k` : progressData.summary.totalVolumeLifted) : 0} kg
                            </Text>
                            <Text style={styles.summaryStatLbl}>Volumen Total</Text>
                          </View>
                          <View style={styles.summaryStatCard}>
                            <Text style={styles.summaryStatVal}>
                              {progressData.summary?.activeDaysCount || 0}
                            </Text>
                            <Text style={styles.summaryStatLbl}>Días Activos</Text>
                          </View>
                        </View>

                        {/* Chart label */}
                        <Text style={styles.chartTitle}>Volumen semanal levantado (kg)</Text>
                        
                        {/* Line Chart */}
                        <LineChart
                          data={{
                            labels: progressData.chartData.days || ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
                            datasets: [{
                              data: progressData.chartData.volume || [0, 0, 0, 0, 0, 0, 0]
                            }]
                          }}
                          width={screenWidth - 48}
                          height={200}
                          yAxisSuffix=" kg"
                          chartConfig={{
                            backgroundColor: '#121212',
                            backgroundGradientFrom: '#121212',
                            backgroundGradientTo: '#1e1e1e',
                            decimalPlaces: 0,
                            color: (opacity = 1) => `rgba(214, 175, 55, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity * 0.7})`,
                            style: {
                              borderRadius: 12
                            },
                            propsForDots: {
                              r: '4',
                              strokeWidth: '1.5',
                              stroke: PremiumTheme.colors.accent
                            },
                            propsForBackgroundLines: {
                              stroke: 'rgba(255, 255, 255, 0.05)',
                              strokeDasharray: '3'
                            }
                          }}
                          bezier
                          style={{
                            marginVertical: 12,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: 'rgba(214, 175, 55, 0.1)'
                          }}
                        />

                        {/* Attendance Chart Label */}
                        <Text style={[styles.chartTitle, { marginTop: 10 }]}>Completados por día</Text>

                        {/* Bar Chart for Completions */}
                        <BarChart
                          data={{
                            labels: progressData.chartData.days || ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
                            datasets: [{
                              data: progressData.chartData.completions || [0, 0, 0, 0, 0, 0, 0]
                            }]
                          }}
                          width={screenWidth - 48}
                          height={180}
                          yAxisLabel=""
                          chartConfig={{
                            backgroundColor: '#121212',
                            backgroundGradientFrom: '#121212',
                            backgroundGradientTo: '#1e1e1e',
                            decimalPlaces: 0,
                            color: (opacity = 1) => `rgba(214, 175, 55, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity * 0.7})`,
                            style: {
                              borderRadius: 12
                            },
                            propsForBackgroundLines: {
                              stroke: 'rgba(255, 255, 255, 0.04)'
                            }
                          }}
                          style={{
                            marginVertical: 8,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: 'rgba(214, 175, 55, 0.1)'
                          }}
                        />
                      </View>
                    ) : (
                      <View style={styles.emptyProgressBox}>
                        <Ionicons name="analytics-outline" size={28} color={PremiumTheme.colors.disabled} />
                        <Text style={styles.emptyProgressText}>No hay datos de rendimiento disponibles aún.</Text>
                      </View>
                    )}
                  </View>

                  {/* Routines Management Section */}
                  <View style={styles.modalSection}>
                    <View style={styles.modalSectionHeader}>
                      <Ionicons name="barbell-outline" size={16} color={PremiumTheme.colors.accent} />
                      <Text style={styles.modalSectionTitle}>RUTINAS DE ENTRENAMIENTO</Text>
                    </View>

                    {loadingClientRoutines ? (
                      <ActivityIndicator size="small" color={PremiumTheme.colors.accent} style={{ marginVertical: 12 }} />
                    ) : clientRoutines.length === 0 ? (
                      <View style={styles.emptyRoutinesBox}>
                        <Text style={styles.emptyRoutinesText}>Este cliente no tiene rutinas asignadas.</Text>
                      </View>
                    ) : (
                      clientRoutines.map((routine) => (
                        <View key={routine.id} style={styles.routineItemRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.routineItemName}>{routine.name}</Text>
                            {routine.description ? (
                              <Text style={styles.routineItemDesc} numberOfLines={1}>{routine.description}</Text>
                            ) : null}
                            <View style={styles.routineItemMeta}>
                              <View style={styles.metaItem}>
                                <Ionicons name="barbell-outline" size={12} color={PremiumTheme.colors.accent} />
                                <Text style={styles.metaItemText}>
                                  {routine.routineWorkouts?.length || 0} ejercicios
                                </Text>
                              </View>
                              <View style={[styles.metaItem, { marginLeft: 12 }]}>
                                <Ionicons name="nutrition-outline" size={12} color={PremiumTheme.colors.accent} />
                                <Text style={styles.metaItemText}>
                                  {routine.routineMeals?.length || 0} comidas
                                </Text>
                              </View>
                            </View>
                          </View>
                          <Pressable
                            style={styles.unlinkBtn}
                            onPress={() => handleUnlinkRoutine(routine.id, routine.name)}
                          >
                            <Ionicons name="trash-outline" size={16} color="#FF5252" />
                          </Pressable>
                        </View>
                      ))
                    )}

                    {/* Assign new routine */}
                    <Text style={styles.assignTitle}>ASIGNAR NUEVA PLANTILLA</Text>
                    {routineTemplates.length === 0 ? (
                      <Text style={styles.noTemplatesText}>No hay plantillas disponibles.</Text>
                    ) : (
                      <View style={styles.assignGrid}>
                        {routineTemplates.map((tmpl) => {
                          const isAlreadyAssigned = clientRoutines.some(
                            r => r.name.startsWith(tmpl.name)
                          );
                          return (
                            <Pressable
                              key={tmpl.id}
                              style={[
                                styles.assignChip,
                                isAlreadyAssigned && styles.assignChipDisabled
                              ]}
                              onPress={() => !isAlreadyAssigned && handleAssignNewRoutine(tmpl.id)}
                            >
                              <Text
                                style={[
                                  styles.assignChipText,
                                  isAlreadyAssigned && styles.assignChipTextDisabled
                                ]}
                                numberOfLines={1}
                              >
                                {tmpl.name}
                              </Text>
                              {!isAlreadyAssigned && (
                                <Ionicons name="add-circle" size={12} color={PremiumTheme.colors.accent} />
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>

                  {/* Danger Zone */}
                  <View style={[styles.modalSection, styles.dangerZone]}>
                    <View style={styles.modalSectionHeader}>
                      <Ionicons name="warning-outline" size={16} color="#FF5252" />
                      <Text style={[styles.modalSectionTitle, { color: '#FF5252' }]}>ZONA DE PELIGRO</Text>
                    </View>
                    <Text style={styles.dangerZoneDesc}>
                      Eliminar permanentemente la cuenta de este cliente, su historial, órdenes y datos.
                    </Text>
                    <Pressable
                      style={[styles.deleteBtn, deletingClient && styles.deleteBtnDisabled]}
                      onPress={handleDeleteClient}
                      disabled={deletingClient}
                    >
                      {deletingClient ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <>
                          <Ionicons name="trash" size={16} color="#FFF" style={{ marginRight: 6 }} />
                          <Text style={styles.deleteBtnText}>ELIMINAR CLIENTE</Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingTop: 10,
    paddingBottom: PremiumTheme.spacing.md
  },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6
  },
  headerBtnCancel: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 20
  },
  headerBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 1,
    marginLeft: 4
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  listContainer: {
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingBottom: 30
  },
  emptyListContainer: {
    flex: 0.8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: PremiumTheme.spacing.xl
  },
  emptyListText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 14,
    fontFamily: PremiumTheme.typography.fontFamilyRegular,
    marginTop: PremiumTheme.spacing.md,
    textAlign: 'center',
    marginBottom: PremiumTheme.spacing.lg
  },
  emptyListBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6
  },
  emptyListBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  },
  clientCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.md
  },
  clientCardPressed: {
    opacity: 0.85,
    borderColor: PremiumTheme.colors.accent,
    transform: [{ scale: 0.99 }]
  },
  clientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  clientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  avatarContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  avatarText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 13,
    letterSpacing: 0.5
  },
  clientName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginBottom: 2
  },
  clientContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2
  },
  clientContactText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    marginLeft: 6
  },
  statsBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: PremiumTheme.spacing.sm,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.04)',
    paddingTop: PremiumTheme.spacing.sm
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  statBadgeText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    marginLeft: 4,
    fontWeight: 'bold'
  },
  routineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 175, 55, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: PremiumTheme.spacing.sm,
    alignSelf: 'flex-start'
  },
  routineBadgeEmpty: {
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    borderColor: 'rgba(255, 255, 255, 0.06)'
  },
  routineBadgeText: {
    color: PremiumTheme.colors.accent,
    fontSize: 9,
    marginLeft: 6,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  routineBadgeTextEmpty: {
    color: PremiumTheme.colors.disabled
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingVertical: PremiumTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: PremiumTheme.colors.border
  },
  stepItem: {
    alignItems: 'center'
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1.5,
    borderColor: PremiumTheme.colors.disabled,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4
  },
  stepDotActive: {
    backgroundColor: PremiumTheme.colors.accent,
    borderColor: PremiumTheme.colors.accent
  },
  stepDotCompleted: {
    backgroundColor: PremiumTheme.colors.accent,
    borderColor: PremiumTheme.colors.accent
  },
  stepLabel: {
    color: PremiumTheme.colors.disabled,
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  stepLabelActive: {
    color: PremiumTheme.colors.accent
  },
  stepLabelCompleted: {
    color: PremiumTheme.colors.accent,
    opacity: 0.7
  },
  stepLine: {
    width: 30,
    height: 1.5,
    backgroundColor: PremiumTheme.colors.border,
    marginHorizontal: 6,
    marginBottom: 16
  },
  stepLineCompleted: {
    backgroundColor: PremiumTheme.colors.accent
  },
  scrollContent: {
    padding: PremiumTheme.spacing.lg,
    paddingBottom: 30
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    paddingBottom: PremiumTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.1)'
  },
  stepTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginLeft: 8
  },
  stepSubtitle: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: PremiumTheme.spacing.lg,
    opacity: 0.8
  },
  loadingBox: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyBox: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: PremiumTheme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyBoxText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12,
    marginTop: PremiumTheme.spacing.sm,
    textAlign: 'center'
  },
  emptyBoxHint: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    marginTop: 6,
    textAlign: 'center',
    fontStyle: 'italic'
  },
  templateList: {
    gap: 10
  },
  templateCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: PremiumTheme.spacing.md,
    marginBottom: 8
  },
  templateCardActive: {
    borderColor: PremiumTheme.colors.accent,
    backgroundColor: 'rgba(212, 175, 55, 0.05)'
  },
  templateCardRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  templateName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 14,
    fontWeight: 'bold'
  },
  templateNameActive: {
    color: PremiumTheme.colors.accent
  },
  templateDesc: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    marginTop: 2
  },
  templateMeta: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginTop: 4
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingVertical: PremiumTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: PremiumTheme.colors.border,
    backgroundColor: PremiumTheme.colors.surface
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border
  },
  backBtnText: {
    color: PremiumTheme.colors.textSecondary,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 1,
    marginLeft: 4
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  skipBtnText: {
    color: PremiumTheme.colors.disabled,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 1,
    marginRight: 4
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 6,
    marginLeft: 'auto'
  },
  registerBtn: {
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4
  },
  nextBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1,
    marginRight: 6
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 19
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
    borderColor: 'rgba(212, 175, 55, 0.15)',
    maxHeight: '90%'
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
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2
  },
  modalCloseBtn: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },
  modalScroll: {
    paddingBottom: 40
  },
  modalBody: {
    padding: PremiumTheme.spacing.lg
  },
  photoSection: {
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.03)',
    paddingBottom: PremiumTheme.spacing.md
  },
  modalAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderWidth: 2,
    borderColor: PremiumTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 8
  },
  modalAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 38
  },
  modalAvatarText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: 28
  },
  editPhotoBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: PremiumTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: PremiumTheme.colors.surface
  },
  modalEmail: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 12,
    marginBottom: 10,
    opacity: 0.8
  },
  changePhotoBtn: {
    backgroundColor: 'rgba(212, 175, 55, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6
  },
  changePhotoBtnText: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  modalForm: {
    marginBottom: PremiumTheme.spacing.lg
  },
  formRow: {
    flexDirection: 'row'
  },
  saveBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: PremiumTheme.spacing.md
  },
  saveBtnDisabled: {
    opacity: 0.6
  },
  saveBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  },
  modalSection: {
    marginTop: PremiumTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: PremiumTheme.spacing.lg
  },
  modalSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.md
  },
  modalSectionTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginLeft: 8
  },
  emptyRoutinesBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    padding: PremiumTheme.spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
    marginBottom: PremiumTheme.spacing.md
  },
  emptyRoutinesText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11
  },
  routineItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: PremiumTheme.spacing.md,
    borderRadius: 8,
    marginBottom: 8
  },
  routineItemName: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 13,
    fontWeight: 'bold'
  },
  routineItemDesc: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    marginTop: 2
  },
  unlinkBtn: {
    padding: 8,
    backgroundColor: 'rgba(255, 82, 82, 0.05)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 82, 82, 0.15)'
  },
  assignTitle: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginTop: PremiumTheme.spacing.md,
    marginBottom: 10
  },
  noTemplatesText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11,
    fontStyle: 'italic'
  },
  assignGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  assignChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(212, 175, 55, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6
  },
  assignChipDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderColor: 'rgba(255, 255, 255, 0.05)'
  },
  assignChipText: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    maxWidth: 120
  },
  assignChipTextDisabled: {
    color: PremiumTheme.colors.disabled
  },
  dangerZone: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 82, 82, 0.1)',
    marginTop: PremiumTheme.spacing.xl,
    paddingTop: PremiumTheme.spacing.lg
  },
  dangerZoneDesc: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: PremiumTheme.spacing.md,
    opacity: 0.8
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF5252',
    paddingVertical: 12,
    borderRadius: 8
  },
  deleteBtnDisabled: {
    opacity: 0.5
  },
  deleteBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  },
  routineItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  metaItemText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    marginLeft: 4,
    fontWeight: '500'
  },
  chartContainer: {
    marginVertical: 8,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: PremiumTheme.spacing.md,
    gap: 8
  },
  summaryStatCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.1)',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  summaryStatVal: {
    color: PremiumTheme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
  },
  summaryStatLbl: {
    color: PremiumTheme.colors.disabled,
    fontSize: 8,
    marginTop: 4,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textAlign: 'center'
  },
  chartTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginVertical: 6,
  },
  emptyProgressBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    padding: PremiumTheme.spacing.xl,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    alignItems: 'center',
    gap: 8,
    marginVertical: 10
  },
  emptyProgressText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11,
    textAlign: 'center'
  },
  weightSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: PremiumTheme.spacing.md,
    gap: 8
  },
  weightSummaryCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.1)',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  weightSummaryVal: {
    color: PremiumTheme.colors.accent,
    fontSize: 16,
    fontWeight: 'bold',
  },
  weightSummaryLbl: {
    color: PremiumTheme.colors.disabled,
    fontSize: 8,
    marginTop: 4,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textAlign: 'center'
  },
  adminPhotoScroll: {
    paddingVertical: 10
  },
  adminPhotoCard: {
    width: 90,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 10,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    position: 'relative'
  },
  adminPhotoImage: {
    width: '100%',
    height: '100%'
  }
});
