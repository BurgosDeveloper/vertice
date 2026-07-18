import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView, ActivityIndicator, Alert, Pressable, Modal, KeyboardAvoidingView, Platform, PanResponder } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown, FadeInUp, FadeInLeft } from 'react-native-reanimated';
import { NeonTitle } from '../components/NeonTitle';
import { PremiumInput } from '../components/PremiumInput';
import { LineChart as GiftedLineChart } from 'react-native-gifted-charts';

const screenWidth = Dimensions.get('window').width;

const formatDateLong = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const day = date.getDate();
  const months = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
  ];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
};

const ZoomableImage = ({ uri }) => {
  const [scale, setScale] = useState(1);
  const [prevScale, setPrevScale] = useState(1);
  const [baseDistance, setBaseDistance] = useState(0);

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return evt.nativeEvent.touches.length === 2;
      },
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length === 2) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY
          );
          setBaseDistance(dist);
          setPrevScale(scale);
        }
      },
      onPanResponderMove: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length === 2 && baseDistance > 0) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY
          );
          let nextScale = prevScale * (dist / baseDistance);
          if (nextScale < 1) nextScale = 1;
          if (nextScale > 4) nextScale = 4;
          setScale(nextScale);
        }
      },
      onPanResponderRelease: () => {
        setBaseDistance(0);
      }
    })
  ).current;

  useEffect(() => {
    setScale(1);
    setPrevScale(1);
    setBaseDistance(0);
  }, [uri]);

  return (
    <View 
      {...panResponder.panHandlers} 
      style={{ 
        overflow: 'hidden', 
        width: screenWidth, 
        height: screenWidth * 1.25, 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}
    >
      <Image
        source={{ uri }}
        style={{
          width: '100%',
          height: '100%',
          transform: [{ scale: scale }]
        }}
        contentFit="contain"
      />
    </View>
  );
};

export const ProgressScreen = () => {
  const { token, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Tab states
  const [primaryTab, setPrimaryTab] = useState('rendimiento'); // 'rendimiento' | 'cambio'
  const [activeTab, setActiveTab] = useState('volume'); // 'volume' | 'completions'
  
  // Weight visual progress states
  const [weightInterval, setWeightInterval] = useState('month'); // 'week' | 'month' | 'quarter'
  const [selectedPoint, setSelectedPoint] = useState(null);

  // Visual Progress states
  const [visualProgressList, setVisualProgressList] = useState([]);
  const [loadingVisualProgress, setLoadingVisualProgress] = useState(false);
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [newTargetWeight, setNewTargetWeight] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedPhotoUri, setSelectedPhotoUri] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedViewerImage, setSelectedViewerImage] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState(null);

  useEffect(() => {
    fetchStats();
    fetchVisualProgressList();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/routines/progress/${user.id}`, { method: 'GET' }, token);
      if (res.status === 'success') {
        setStats(res.data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'No se pudieron cargar tus estadísticas de progreso.');
    } finally {
      setLoading(false);
    }
  };

  const fetchVisualProgressList = async () => {
    try {
      setLoadingVisualProgress(true);
      const res = await apiRequest('/progress/visual', { method: 'GET' }, token);
      if (res.status === 'success') {
        setVisualProgressList(res.data || []);
      }
    } catch (err) {
      console.warn('Error fetching visual progress:', err);
    } finally {
      setLoadingVisualProgress(false);
    }
  };

  const handlePickVisualPhoto = async (useCamera = false) => {
    let result;
    const options = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8
    };

    try {
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permiso requerido', 'Se necesita acceso a la cámara para tomar una foto.');
          return;
        }
        result = await ImagePicker.launchCameraAsync(options);
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permiso requerido', 'Se necesita acceso a la galería para seleccionar una foto.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync(options);
      }

      if (!result.canceled && result.assets && result.assets[0]) {
        setSelectedPhotoUri(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Error picking image:', err);
    }
  };

  const handleUploadProgress = async () => {
    if (!newWeight || !newTargetWeight || !selectedPhotoUri) {
      Alert.alert('Campos obligatorios', 'Por favor ingresa tu peso actual, peso meta y tu foto.');
      return;
    }

    try {
      setUploadingPhoto(true);

      const formData = new FormData();
      formData.append('file', {
        uri: selectedPhotoUri,
        name: 'progress.jpg',
        type: 'image/jpeg'
      });

      let photoUrl = selectedPhotoUri;
      try {
        const uploadRes = await apiRequest('/upload/image', {
          method: 'POST',
          body: formData
        }, token);
        if (uploadRes.status === 'success' && uploadRes.data?.url) {
          photoUrl = uploadRes.data.url;
        }
      } catch (uploadErr) {
        console.warn('Error uploading image to Cloudinary, using local URI:', uploadErr);
      }

      const res = await apiRequest('/progress/visual', {
        method: 'POST',
        body: {
          weight: parseFloat(newWeight),
          targetWeight: parseFloat(newTargetWeight),
          photoUrl,
          description: newDescription || ''
        }
      }, token);

      if (res.status === 'success') {
        Alert.alert('¡Éxito!', 'Tu registro de progreso visual ha sido guardado.');
        setUploadModalVisible(false);
        // Reset states
        setNewWeight('');
        setNewTargetWeight('');
        setNewDescription('');
        setSelectedPhotoUri(null);
        // Refresh data
        fetchVisualProgressList();
      } else {
        Alert.alert('Error', res.message || 'No se pudo guardar el progreso.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Ocurrió un error al registrar el progreso.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeleteProgress = (id) => {
    Alert.alert(
      '⚠️ Eliminar Registro',
      '¿Estás seguro de eliminar este registro de progreso visual? Esta acción no se puede deshacer.',
      [
        { text: 'CANCELAR', style: 'cancel' },
        {
          text: 'ELIMINAR',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest(`/progress/visual/${id}`, { method: 'DELETE' }, token);
              if (res.status === 'success') {
                Alert.alert('¡Eliminado!', 'El registro ha sido eliminado correctamente.');
                fetchVisualProgressList();
              } else {
                Alert.alert('Error', res.message || 'No se pudo eliminar el registro.');
              }
            } catch (err) {
              console.warn(err);
              Alert.alert('Error', 'Ocurrió un error al eliminar.');
            }
          }
        }
      ]
    );
  };

  // ── RENDIMIENTO TAB: chart configurations & helper functions ──
  const getPerformanceChartSpacing = (dataLength) => {
    if (dataLength <= 1) return 100;
    const plotWidth = screenWidth - 80;
    return (plotWidth - 30) / (dataLength - 1);
  };

  const getPerformanceChartData = () => {
    if (!stats || !stats.chartData) {
      const defaultDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
      return defaultDays.map(day => ({ value: 0, label: day }));
    }

    const { days, volume, completions } = stats.chartData;
    const dataArray = activeTab === 'volume' ? volume : completions;

    return days.map((day, index) => ({
      value: dataArray[index] || 0,
      label: day
    }));
  };

  // ── MI CAMBIO TAB: weight history filtering & trend logic ──
  const getFilteredWeightData = () => {
    const list = [...visualProgressList].reverse();
    if (list.length === 0) return [];
    const now = new Date();
    
    if (weightInterval === 'week') {
      const monday = new Date(now);
      const day = monday.getDay();
      const diff = monday.getDate() - day + (day === 0 ? -6 : 1);
      const startOfWeek = new Date(monday.setDate(diff));
      startOfWeek.setHours(0, 0, 0, 0);
      
      return list.filter(item => new Date(item.createdAt) >= startOfWeek);
    } else if (weightInterval === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return list.filter(item => new Date(item.createdAt) >= startOfMonth);
    } else if (weightInterval === 'quarter') {
      const startOfQuarter = new Date(now);
      startOfQuarter.setDate(now.getDate() - 90);
      return list.filter(item => new Date(item.createdAt) >= startOfQuarter);
    }
    
    return list;
  };

  const filteredWeightData = getFilteredWeightData();

  const getWeightTrend = () => {
    if (filteredWeightData.length < 2) return 'stable';
    const firstWeight = filteredWeightData[0].weight;
    const lastWeight = filteredWeightData[filteredWeightData.length - 1].weight;
    
    if (lastWeight < firstWeight) {
      return 'downward';
    } else if (lastWeight > firstWeight) {
      return 'upward';
    } else {
      return 'stable';
    }
  };

  const trend = getWeightTrend();

  const formatDateLabel = (dateStr) => {
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  // Calculate dynamic spacing to fit chart elements perfectly
  const getChartSpacing = (dataLength) => {
    if (dataLength <= 1) return 100;
    const plotWidth = screenWidth - 80;
    return (plotWidth - 30) / (dataLength - 1);
  };

  const giftedChartData = filteredWeightData.map(item => ({
    value: item.weight,
    label: formatDateLabel(item.createdAt),
    date: new Date(item.createdAt).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }),
    targetWeight: item.targetWeight,
    description: item.description,
    id: item.id
  }));

  // ── RENDER COMPONENT: MI CAMBIO TAB ──
  const renderVisualProgressTab = () => {
    const sortedPhotos = [...visualProgressList].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const getTrendIcon = () => {
      if (trend === 'downward') return { name: 'body-outline', color: '#4CAF50' }; // green
      if (trend === 'upward') return { name: 'body', color: '#D4AF37' }; // dorado/naranja
      return { name: 'scale-outline', color: '#D4AF37' }; // gold
    };
    const trendIcon = getTrendIcon();

    const lastIndex = giftedChartData.length - 1;
    const lineChartData = giftedChartData.map((item, idx) => {
      const baseItem = {
        ...item,
        onPress: () => {
          setSelectedPoint(item);
        }
      };
      if (idx === lastIndex && giftedChartData.length >= 2) {
        return {
          ...baseItem,
          focusEnabled: true,
          dataPointRadius: 14,
          customDataPoint: () => (
            <View
              pointerEvents="none"
              style={{
                width: 28,
                height: 28,
                justifyContent: 'center',
                alignItems: 'center',
                marginLeft: -14,
                marginTop: -14,
              }}
            >
              <View style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: '#000000',
                borderWidth: 1.5,
                borderColor: trendIcon.color,
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: trendIcon.color,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.8,
                shadowRadius: 5,
                elevation: 5
              }}>
                <Ionicons
                  name={trendIcon.name}
                  size={13}
                  color={trendIcon.color}
                />
              </View>
            </View>
          ),
          focusedCustomDataPoint: () => (
            <View
              pointerEvents="none"
              style={{
                width: 32,
                height: 32,
                justifyContent: 'center',
                alignItems: 'center',
                marginLeft: -16,
                marginTop: -16,
              }}
            >
              <View style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: '#1A1A1A',
                borderWidth: 2.5,
                borderColor: '#FFFFFF',
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#FFFFFF',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.9,
                shadowRadius: 8,
                elevation: 8
              }}>
                <Ionicons
                  name={trendIcon.name}
                  size={14}
                  color={'#FFFFFF'}
                />
              </View>
            </View>
          )
        };
      }
      return baseItem;
    });

    const getTrendBadgeStyle = () => {
      if (trend === 'downward') return { style: styles.trendBadgeDown, color: '#4CAF50', icon: 'body-outline', text: 'TENDENCIA: DESCENDENTE (QUEMANDO GRASA)' };
      if (trend === 'upward') return { style: styles.trendBadgeUpRed, color: '#FF5252', icon: 'body', text: 'TENDENCIA: ASCENDENTE (VOLUMEN MUSCULAR)' };
      return { style: styles.trendBadgeUp, color: '#D4AF37', icon: 'scale-outline', text: 'TENDENCIA: ESTABLE / MANTENIMIENTO' };
    };
    const badgeConfig = getTrendBadgeStyle();

    return (
      <View style={styles.cambioContainer}>
        {/* Timeframe selector header */}
        <Animated.View entering={FadeInLeft.duration(500)} style={styles.weightHeader}>
          <View style={styles.weightTitleWrapper}>
            <Ionicons name="analytics-outline" size={16} color="#D4AF37" style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>EVOLUCIÓN DE PESO</Text>
          </View>
          <View style={styles.filterRow}>
            <Pressable 
              style={[styles.filterBtn, weightInterval === 'week' && styles.filterBtnActive]} 
              onPress={() => { setWeightInterval('week'); setSelectedPoint(null); }}
            >
              <Text style={[styles.filterText, weightInterval === 'week' && styles.filterTextActive]}>Semana</Text>
            </Pressable>
            <Pressable 
              style={[styles.filterBtn, weightInterval === 'month' && styles.filterBtnActive]} 
              onPress={() => { setWeightInterval('month'); setSelectedPoint(null); }}
            >
              <Text style={[styles.filterText, weightInterval === 'month' && styles.filterTextActive]}>Mes</Text>
            </Pressable>
            <Pressable 
              style={[styles.filterBtn, weightInterval === 'quarter' && styles.filterBtnActive]} 
              onPress={() => { setWeightInterval('quarter'); setSelectedPoint(null); }}
            >
              <Text style={[styles.filterText, weightInterval === 'quarter' && styles.filterTextActive]}>Trimestre</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Trend badge */}
        {filteredWeightData.length >= 2 && (
          <Animated.View entering={FadeInUp.duration(500).delay(100)} style={styles.trendRow}>
            <View style={[styles.trendBadge, badgeConfig.style]}>
              <Ionicons 
                name={badgeConfig.icon} 
                size={15} 
                color={badgeConfig.color} 
              />
              <Text style={[styles.trendBadgeText, { color: badgeConfig.color }]}>
                {badgeConfig.text}
              </Text>
            </View>
          </Animated.View>
        )}

        {/* Gifted line chart card */}
        {giftedChartData.length > 0 ? (
          <Animated.View entering={FadeInDown.duration(600).delay(200)} style={styles.giftedChartCard}>
            <View style={styles.giftedChartWrapper}>
              <GiftedLineChart
                data={lineChartData}
                height={160}
                width={screenWidth - 80}
                spacing={getChartSpacing(lineChartData.length)}
                initialSpacing={15}
                color={PremiumTheme.colors.accent}
                thickness={3.5}
                curved={true}
                areaChart={false}
                yAxisColor="rgba(255, 255, 255, 0.15)"
                xAxisColor="rgba(255, 255, 255, 0.15)"
                yAxisTextStyle={{ color: PremiumTheme.colors.textSecondary, fontSize: 9 }}
                xAxisLabelTextStyle={{ color: PremiumTheme.colors.textSecondary, fontSize: 9 }}
                rulesColor="rgba(255, 255, 255, 0.05)"
                rulesType="dashed"
                verticalLinesColor="rgba(255, 255, 255, 0.04)"
                hideDataPoints={false}
                dataPointsColor="#D4AF37"
                dataPointsRadius={4}
                dataPointsBorderColor="#000000"
                dataPointsBorderWidth={1}
                focusedDataPointColor="#FFFFFF"
                focusedDataPointRadius={10}
                onPress={(item) => setSelectedPoint(item)}
                focusEnabled={true}
                onFocus={(item) => setSelectedPoint(item)}
              />
            </View>

            {/* Interactive Tooltip area */}
            {selectedPoint ? (
              <Animated.View entering={FadeInUp.duration(300)} style={styles.premiumTooltipBox}>
                <View style={styles.premiumTooltipContent}>
                  <View style={styles.tooltipHeaderRow}>
                    <Ionicons name="scale-outline" size={16} color="#D4AF37" style={{ marginRight: 6 }} />
                    <Text style={styles.tooltipDateText}>REGISTRO DEL {selectedPoint.date}</Text>
                    <Pressable onPress={() => setSelectedPoint(null)} style={styles.tooltipCloseBtn}>
                      <Ionicons name="close-circle" size={18} color="#D4AF37" />
                    </Pressable>
                  </View>
                  
                  <View style={styles.tooltipMainRow}>
                    <Text style={styles.tooltipBigWeight}>{selectedPoint.value} <Text style={styles.tooltipWeightUnit}>kg</Text></Text>
                  </View>
                  
                  <Text style={styles.tooltipMetaText}>
                    {selectedPoint.targetWeight 
                      ? `Meta: ${selectedPoint.targetWeight}kg - Faltan ${Math.abs(selectedPoint.value - selectedPoint.targetWeight).toFixed(1)}kg`
                      : `Peso actual: ${selectedPoint.value}kg (Sin Meta)`
                    }
                  </Text>
                  
                  {selectedPoint.description ? (
                    <Text style={styles.tooltipDescText} numberOfLines={2}>
                      "{selectedPoint.description}"
                    </Text>
                  ) : null}
                </View>
              </Animated.View>
            ) : (
              <View style={styles.tooltipPlaceholder}>
                <Text style={styles.tooltipPlaceholderText}>Toca cualquier punto o el icono de tendencia para ver detalles</Text>
              </View>
            )}
          </Animated.View>
        ) : (
          <View style={styles.emptyChartCard}>
            <Ionicons name="analytics-outline" size={32} color={PremiumTheme.colors.disabled} style={{ marginBottom: 8 }} />
            <Text style={styles.emptyChartText}>Ingresa tu peso para ver el gráfico de evolución en este periodo.</Text>
          </View>
        )}

        {/* Photo Visual Progress Section */}
        <Animated.View entering={FadeInDown.duration(600).delay(350)} style={styles.photoSection}>
          <View style={styles.photoSectionHeader}>
            <Text style={styles.sectionTitle}>MIS FOTOS DE PROGRESO</Text>
            <Pressable
              style={({ pressed }) => [
                styles.addProgressBtn,
                pressed && { opacity: 0.8 }
              ]}
              onPress={() => setUploadModalVisible(true)}
            >
              <Ionicons name="camera-outline" size={16} color={PremiumTheme.colors.accent} />
              <Text style={styles.addProgressBtnText}>NUEVA FOTO</Text>
            </Pressable>
          </View>

          {sortedPhotos.length === 0 ? (
            <View style={styles.emptyProgressBox}>
              <Ionicons name="images-outline" size={32} color={PremiumTheme.colors.disabled} style={{ marginBottom: 8 }} />
              <Text style={styles.emptyProgressText}>Aún no has registrado fotos de tu progreso físico.</Text>
              <Pressable
                style={styles.emptyAddBtn}
                onPress={() => setUploadModalVisible(true)}
              >
                <Text style={styles.emptyAddBtnText}>SUBIR PRIMERA FOTO</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              contentContainerStyle={styles.photoScroll}
            >
              {sortedPhotos.map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInDown.delay(index * 100).springify().damping(13)}
                >
                  <Pressable
                    key={item.id}
                    style={({ pressed }) => [
                      styles.premiumPhotoCard,
                      pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 }
                    ]}
                    onPress={() => {
                      setSelectedDetailItem(item);
                      setDetailModalVisible(true);
                    }}
                  >
                    <Image 
                      source={{ uri: item.photoUrl }} 
                      style={styles.premiumPhotoImageFull} 
                      contentFit="cover" 
                      transition={200} 
                    />
                    <LinearGradient
                      colors={['transparent', 'rgba(0, 0, 0, 0.9)']}
                      style={styles.premiumPhotoGradient}
                    />
                    <Pressable
                      style={styles.deleteProgressBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeleteProgress(item.id);
                      }}
                    >
                      <Ionicons name="trash-outline" size={14} color="#FF5252" />
                    </Pressable>
                    <View style={styles.premiumPhotoContent}>
                      <View style={styles.weightPill}>
                        <Ionicons name="scale-outline" size={10} color="#000000" style={{ marginRight: 3 }} />
                        <Text style={styles.weightPillText}>{item.weight} kg</Text>
                        <Text style={styles.weightPillDivider}>|</Text>
                        <Ionicons name="calendar-outline" size={10} color="#000000" style={{ marginRight: 3 }} />
                        <Text style={styles.weightPillText}>
                          {new Date(item.createdAt).toLocaleDateString('es-ES', { 
                            day: '2-digit', 
                            month: 'short' 
                          }).toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                </Animated.View>
              ))}
            </ScrollView>
          )}
        </Animated.View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Primary Tab Header */}
      <View style={styles.header}>
        <NeonTitle text="ESTADÍSTICAS" subtitle="SEGUIMIENTO INTEGRAL" />
        <Pressable style={styles.refreshBtn} onPress={fetchStats}>
          <Ionicons name="refresh-outline" size={20} color={PremiumTheme.colors.accent} />
        </Pressable>
      </View>

      {/* Primary Tabs selector: MI RENDIMIENTO vs MI CAMBIO */}
      <View style={styles.primaryTabsContainer}>
        <Pressable 
          style={[styles.primaryTabItem, primaryTab === 'rendimiento' && styles.primaryTabItemActive]} 
          onPress={() => { setPrimaryTab('rendimiento'); setSelectedPoint(null); }}
        >
          <Ionicons name="barbell-outline" size={15} color={primaryTab === 'rendimiento' ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled} style={{ marginRight: 6 }} />
          <Text style={[styles.primaryTabText, primaryTab === 'rendimiento' && styles.primaryTabActiveText]}>MI RENDIMIENTO</Text>
        </Pressable>
        <Pressable 
          style={[styles.primaryTabItem, primaryTab === 'cambio' && styles.primaryTabItemActive]} 
          onPress={() => { setPrimaryTab('cambio'); setSelectedPoint(null); }}
        >
          <Ionicons name="body-outline" size={15} color={primaryTab === 'cambio' ? PremiumTheme.colors.accent : PremiumTheme.colors.disabled} style={{ marginRight: 6 }} />
          <Text style={[styles.primaryTabText, primaryTab === 'cambio' && styles.primaryTabActiveText]}>MI CAMBIO</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
        </View>
      ) : primaryTab === 'rendimiento' ? (
        /* ── RENDIMIENTO TAB: weekly statistics & completions ── */
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Summary Cards */}
          <Animated.View entering={FadeInUp.duration(600)} style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Ionicons name="flame" size={20} color={PremiumTheme.colors.accent} style={{ marginBottom: 6 }} />
              <Text style={styles.summaryVal}>{stats?.summary?.completedWorkoutsCount || 0}</Text>
              <Text style={styles.summaryLabel}>Ejercicios Completados</Text>
            </View>

            <View style={styles.summaryCard}>
              <Ionicons name="barbell" size={20} color={PremiumTheme.colors.accent} style={{ marginBottom: 6 }} />
              <Text style={styles.summaryVal}>{(stats?.summary?.totalVolumeLifted || 0).toLocaleString()} kg</Text>
              <Text style={styles.summaryLabel}>Volumen Levantado</Text>
            </View>

            <View style={styles.summaryCard}>
              <Ionicons name="calendar" size={20} color={PremiumTheme.colors.accent} style={{ marginBottom: 6 }} />
              <Text style={styles.summaryVal}>{stats?.summary?.activeDaysCount || 0}</Text>
              <Text style={styles.summaryLabel}>Días Activos</Text>
            </View>
          </Animated.View>

          {/* Tab Selector for Chart */}
          <Animated.View entering={FadeInDown.duration(600).delay(200)} style={styles.tabRow}>
            <Pressable 
              style={[styles.tabBtn, activeTab === 'volume' && styles.tabBtnActive]}
              onPress={() => { setActiveTab('volume'); setSelectedPoint(null); }}
            >
              <Text style={[styles.tabText, activeTab === 'volume' && styles.tabTextActive]}>
                VOLUMEN (KG)
              </Text>
            </Pressable>

            <Pressable 
              style={[styles.tabBtn, activeTab === 'completions' && styles.tabBtnActive]}
              onPress={() => { setActiveTab('completions'); setSelectedPoint(null); }}
            >
              <Text style={[styles.tabText, activeTab === 'completions' && styles.tabTextActive]}>
                EJERCICIOS LOGRADOS
              </Text>
            </Pressable>
          </Animated.View>

          {/* Chart Container */}
          <Animated.View entering={FadeInDown.duration(600).delay(300)} style={styles.chartCard}>
            <View style={styles.chartTitleWrapper}>
              <Ionicons 
                name={activeTab === 'volume' ? 'barbell-outline' : 'checkmark-circle-outline'} 
                size={18} 
                color="#D4AF37" 
                style={{ marginRight: 6 }} 
              />
              <Text style={styles.chartTitle}>
                {activeTab === 'volume' ? 'Volumen diario levantado (kg)' : 'Ejercicios completados por día'}
              </Text>
            </View>
            
            <View style={styles.giftedChartWrapper}>
              <GiftedLineChart
                data={getPerformanceChartData()}
                height={160}
                width={screenWidth - 80}
                spacing={getPerformanceChartSpacing(getPerformanceChartData().length)}
                initialSpacing={15}
                color="#D4AF37"
                thickness={3.5}
                curved={true}
                yAxisColor="rgba(255, 255, 255, 0.15)"
                xAxisColor="rgba(255, 255, 255, 0.15)"
                yAxisTextStyle={{ color: PremiumTheme.colors.textSecondary, fontSize: 9 }}
                xAxisLabelTextStyle={{ color: PremiumTheme.colors.textSecondary, fontSize: 9 }}
                rulesColor="rgba(255, 255, 255, 0.05)"
                rulesType="dashed"
                verticalLinesColor="rgba(255, 255, 255, 0.04)"
                hideDataPoints={false}
                dataPointsColor="#D4AF37"
                dataPointsRadius={4}
                dataPointsBorderColor="#000000"
                dataPointsBorderWidth={1}
                focusedDataPointColor="#FFFFFF"
                focusedDataPointRadius={10}
                onPress={(item) => setSelectedPoint(item)}
                focusEnabled={true}
                onFocus={(item) => setSelectedPoint(item)}
              />
            </View>

            {/* Interactive Tooltip area for Performance */}
            {selectedPoint ? (
              <Animated.View entering={FadeInUp.duration(300)} style={styles.performanceTooltipBox}>
                <View style={styles.tooltipInner}>
                  <Ionicons 
                    name={activeTab === 'volume' ? 'barbell-outline' : 'checkmark-circle-outline'} 
                    size={18} 
                    color={PremiumTheme.colors.accent} 
                    style={{ marginRight: 8 }} 
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tooltipLabel}>Rendimiento - {selectedPoint.label}</Text>
                    <Text style={styles.tooltipText}>
                      {activeTab === 'volume' ? 'Volumen Levantado: ' : 'Completados: '}
                      <Text style={styles.tooltipWeight}>
                        {selectedPoint.value.toLocaleString()} {activeTab === 'volume' ? 'kg' : 'ejercicios'}
                      </Text>
                    </Text>
                  </View>
                </View>
                <Pressable onPress={() => setSelectedPoint(null)} style={styles.tooltipClose}>
                  <Ionicons name="close-circle" size={20} color={PremiumTheme.colors.accent} />
                </Pressable>
              </Animated.View>
            ) : (
              <View style={styles.tooltipPlaceholder}>
                <Text style={styles.tooltipPlaceholderText}>Toca cualquier punto del gráfico para ver detalles</Text>
              </View>
            )}
          </Animated.View>

          {/* Quote Card */}
          <Animated.View entering={FadeInDown.duration(600).delay(450)} style={styles.quoteCard}>
            <Ionicons name="trophy-outline" size={24} color={PremiumTheme.colors.accent} style={styles.quoteIcon} />
            <Text style={styles.quoteText}>
              "La constancia es la base del éxito premium. Cada repetición grabada en Tu Gym te acerca a tu mejor versión."
            </Text>
          </Animated.View>
        </ScrollView>
      ) : (
        /* ── MI CAMBIO TAB: weight tracking & visual logs ── */
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {renderVisualProgressTab()}
        </ScrollView>
      )}

      {/* Visual Progress Upload Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={uploadModalVisible}
        onRequestClose={() => setUploadModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContent}
          >
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>NUEVO REGISTRO DE CAMBIO</Text>
              <Pressable 
                onPress={() => setUploadModalVisible(false)} 
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={22} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView 
              showsVerticalScrollIndicator={false} 
              contentContainerStyle={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalBody}>
                {/* Photo Selector */}
                <Text style={styles.inputSectionLabel}>FOTO DE PROGRESO</Text>
                <Pressable
                  style={styles.modalPhotoSelector}
                  onPress={() => {
                    Alert.alert(
                      'Subir Foto',
                      'Selecciona el origen de la imagen:',
                      [
                        { text: 'CÁMARA', onPress: () => handlePickVisualPhoto(true) },
                        { text: 'GALERÍA', onPress: () => handlePickVisualPhoto(false) },
                        { text: 'CANCELAR', style: 'cancel' }
                      ]
                    );
                  }}
                >
                  {selectedPhotoUri ? (
                    <View style={styles.selectedPhotoWrapper}>
                      <Image source={{ uri: selectedPhotoUri }} style={styles.selectedPhotoPreview} contentFit="cover" />
                      <View style={styles.photoEditBadge}>
                        <Ionicons name="camera" size={16} color={PremiumTheme.colors.background} />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.photoPlaceholder}>
                      <Ionicons name="camera-outline" size={36} color={PremiumTheme.colors.accent} style={{ marginBottom: 8 }} />
                      <Text style={styles.photoPlaceholderText}>HACER FOTO O ELEGIR DE GALERÍA</Text>
                      <Text style={styles.photoPlaceholderSubText}>Recomendado: Relación de aspecto 4:5</Text>
                    </View>
                  )}
                </Pressable>

                {/* Form fields */}
                <View style={styles.formContainer}>
                  <PremiumInput
                    label="PESO ACTUAL (KG)"
                    value={newWeight}
                    onChangeText={setNewWeight}
                    type="numeric"
                    icon="scale-outline"
                    tooltipText="Tu peso actual en kilogramos."
                  />

                  <PremiumInput
                    label="PESO OBJETIVO (KG)"
                    value={newTargetWeight}
                    onChangeText={setNewTargetWeight}
                    type="numeric"
                    icon="fitness-outline"
                    tooltipText="Tu peso meta o el objetivo a alcanzar."
                  />

                  <PremiumInput
                    label="DESCRIPCIÓN / COMENTARIO (OPCIONAL)"
                    value={newDescription}
                    onChangeText={setNewDescription}
                    icon="create-outline"
                    tooltipText="Añade algún detalle de cómo te sientes hoy."
                  />

                  <Pressable
                    style={[
                      styles.submitProgressBtn,
                      (!newWeight || !newTargetWeight || !selectedPhotoUri || uploadingPhoto) && styles.submitProgressBtnDisabled
                    ]}
                    onPress={handleUploadProgress}
                    disabled={!newWeight || !newTargetWeight || !selectedPhotoUri || uploadingPhoto}
                  >
                    {uploadingPhoto ? (
                      <ActivityIndicator size="small" color={PremiumTheme.colors.background} />
                    ) : (
                      <>
                        <Ionicons name="cloud-upload-outline" size={18} color={PremiumTheme.colors.background} style={{ marginRight: 6 }} />
                        <Text style={styles.submitProgressBtnText}>GUARDAR REGISTRO</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Visual Progress Detail Modal (Bottom Sheet style) */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={detailModalVisible}
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.detailModalOverlay}>
          <View style={styles.detailModalContent}>
            {/* Header */}
            <View style={styles.detailModalHeader}>
              <Text style={styles.detailModalTitle} numberOfLines={1}>
                {selectedDetailItem ? `REGISTRO DEL ${formatDateLong(selectedDetailItem.createdAt)}` : 'DETALLE DE REGISTRO'}
              </Text>
              <Pressable 
                onPress={() => setDetailModalVisible(false)} 
                style={styles.detailModalCloseBtn}
              >
                <Ionicons name="close" size={22} color={PremiumTheme.colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView 
              showsVerticalScrollIndicator={false} 
              contentContainerStyle={styles.detailModalScroll}
            >
              {selectedDetailItem && (
                <View style={styles.detailModalBody}>
                  {/* Photo Container */}
                  <Pressable
                    style={styles.detailPhotoContainer}
                    onPress={() => {
                      setSelectedViewerImage(selectedDetailItem.photoUrl);
                      setViewerVisible(true);
                    }}
                  >
                    <Image 
                      source={{ uri: selectedDetailItem.photoUrl }} 
                      style={styles.detailPhotoImage} 
                      contentFit="cover"
                      transition={200}
                    />
                    <View style={styles.detailPhotoZoomBadge}>
                      <Ionicons name="expand-outline" size={16} color="#000000" />
                    </View>
                  </Pressable>
                  <Text style={styles.detailPhotoHint}>Toca la foto para ampliarla a pantalla completa</Text>

                  {/* Stats Cards Row */}
                  <View style={styles.detailStatsRow}>
                    <View style={styles.detailStatPill}>
                      <Ionicons name="scale-outline" size={14} color="#D4AF37" />
                      <Text style={styles.detailStatVal}>{selectedDetailItem.weight} kg</Text>
                      <Text style={styles.detailStatLbl}>Peso Actual</Text>
                    </View>
                    <View style={styles.detailStatPill}>
                      <Ionicons name="fitness-outline" size={14} color="#D4AF37" />
                      <Text style={styles.detailStatVal}>{selectedDetailItem.targetWeight ? `${selectedDetailItem.targetWeight} kg` : 'N/A'}</Text>
                      <Text style={styles.detailStatLbl}>Peso Meta</Text>
                    </View>
                    <View style={styles.detailStatPill}>
                      <Ionicons name="trending-down-outline" size={14} color="#D4AF37" />
                      <Text style={styles.detailStatVal}>
                        {selectedDetailItem.targetWeight 
                          ? `${Math.abs(selectedDetailItem.weight - selectedDetailItem.targetWeight).toFixed(1)} kg` 
                          : 'N/A'
                        }
                      </Text>
                      <Text style={styles.detailStatLbl}>Restante</Text>
                    </View>
                  </View>

                  {/* Description Box */}
                  {selectedDetailItem.description ? (
                    <View style={styles.detailDescBox}>
                      <Text style={styles.detailDescTitle}>COMENTARIO</Text>
                      <Text style={styles.detailDescText}>"{selectedDetailItem.description}"</Text>
                    </View>
                  ) : null}

                  {/* Action Buttons */}
                  <View style={styles.detailActionsContainer}>
                    <Pressable
                      style={styles.detailPrimaryBtn}
                      onPress={() => {
                        setSelectedViewerImage(selectedDetailItem.photoUrl);
                        setViewerVisible(true);
                      }}
                    >
                      <Ionicons name="expand-outline" size={18} color={PremiumTheme.colors.background} style={{ marginRight: 6 }} />
                      <Text style={styles.detailPrimaryBtnText}>VER PANTALLA COMPLETA</Text>
                    </Pressable>

                    <Pressable
                      style={styles.detailSecondaryBtn}
                      onPress={() => {
                        handleDeleteProgress(selectedDetailItem.id);
                        setDetailModalVisible(false);
                      }}
                    >
                      <Ionicons name="trash-outline" size={16} color="#FF5252" style={{ marginRight: 6 }} />
                      <Text style={styles.detailSecondaryBtnText}>ELIMINAR REGISTRO</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Fullscreen Pinch-to-Zoom Visor Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={viewerVisible}
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.viewerOverlay}>
          {/* Header */}
          <SafeAreaView style={styles.viewerHeader}>
            <Text style={styles.viewerTitle}>DETALLE DE CAMBIO</Text>
            <Pressable 
              onPress={() => setViewerVisible(false)} 
              style={styles.viewerCloseBtn}
            >
              <Ionicons name="close" size={24} color="#FFF" />
            </Pressable>
          </SafeAreaView>

          {/* Fullscreen Zoomable Image Container */}
          {selectedViewerImage && (
            <ZoomableImage uri={selectedViewerImage} />
          )}

          {/* Bottom Zoom Guide */}
          <View style={styles.viewerBottomGuide}>
            <Ionicons name="resize-outline" size={16} color="rgba(255,255,255,0.6)" style={{ marginRight: 6 }} />
            <Text style={styles.viewerGuideText}>Pellizca la pantalla para ampliar la foto</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: PremiumTheme.spacing.lg,
    marginTop: 10,
    marginBottom: PremiumTheme.spacing.md
  },
  refreshBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  scrollContent: {
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingBottom: 40
  },
  primaryTabsContainer: {
    flexDirection: 'row',
    backgroundColor: PremiumTheme.colors.surface,
    marginHorizontal: PremiumTheme.spacing.lg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: 3,
    marginBottom: PremiumTheme.spacing.md
  },
  primaryTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 6
  },
  primaryTabItemActive: {
    backgroundColor: 'rgba(214, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.2)'
  },
  primaryTabText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  primaryTabActiveText: {
    color: PremiumTheme.colors.accent
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: PremiumTheme.spacing.md
  },
  summaryCard: {
    width: '31%',
    backgroundColor: PremiumTheme.colors.surface,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    borderRadius: 10,
    padding: PremiumTheme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  summaryVal: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 2
  },
  summaryLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 8,
    textAlign: 'center',
    fontWeight: '500'
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: 4,
    marginBottom: PremiumTheme.spacing.md
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6
  },
  tabBtnActive: {
    backgroundColor: 'rgba(214, 175, 55, 0.12)'
  },
  tabText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  tabTextActive: {
    color: PremiumTheme.colors.accent
  },
  chartCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: PremiumTheme.spacing.md,
    marginBottom: PremiumTheme.spacing.md
  },
  chartTitle: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  chartTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    width: '100%'
  },
  weightTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  chartStyle: {
    marginVertical: 4,
    borderRadius: 10
  },
  chartPlaceholder: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center'
  },
  placeholderText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 12
  },
  quoteCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.1)',
    padding: PremiumTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center'
  },
  quoteIcon: {
    marginRight: 12
  },
  quoteText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontStyle: 'italic',
    flex: 1,
    lineHeight: 16
  },

  // ── MI CAMBIO STYLE DEFINITIONS ──
  cambioContainer: {
    width: '100%'
  },
  weightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  sectionTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.5
  },
  filterRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    padding: 2
  },
  filterBtn: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 4
  },
  filterBtnActive: {
    backgroundColor: PremiumTheme.colors.accent
  },
  filterText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    fontWeight: 'bold'
  },
  filterTextActive: {
    color: PremiumTheme.colors.background
  },
  trendRow: {
    marginBottom: 12,
    flexDirection: 'row'
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1
  },
  trendBadgeDown: {
    backgroundColor: 'rgba(76, 175, 80, 0.06)',
    borderColor: 'rgba(76, 175, 80, 0.2)'
  },
  trendBadgeUp: {
    backgroundColor: 'rgba(214, 175, 55, 0.06)',
    borderColor: 'rgba(214, 175, 55, 0.2)'
  },
  trendBadgeUpRed: {
    backgroundColor: 'rgba(255, 82, 82, 0.06)',
    borderColor: 'rgba(255, 82, 82, 0.2)'
  },
  trendBadgeText: {
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginLeft: 6
  },
  giftedChartCard: {
    backgroundColor: '#000000',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: PremiumTheme.colors.accent,
    paddingVertical: 15,
    paddingHorizontal: 12,
    marginBottom: 20,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3
  },
  giftedChartWrapper: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  tooltipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(214, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.3)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 15
  },
  tooltipInner: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  tooltipText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 11
  },
  tooltipWeight: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold'
  },
  tooltipDate: {
    color: PremiumTheme.colors.accent,
    fontWeight: '500'
  },
  tooltipClose: {
    padding: 2
  },
  tooltipPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12
  },
  tooltipPlaceholderText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    fontStyle: 'italic'
  },
  photoSection: {
    marginTop: 15
  },
  photoSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  addProgressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(214, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.3)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 4
  },
  addProgressBtnText: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  photoScroll: {
    paddingVertical: 10,
    gap: 12
  },
  premiumPhotoCard: {
    width: 155,
    height: 230,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D4AF37',
    backgroundColor: PremiumTheme.colors.surface,
    overflow: 'hidden',
    position: 'relative'
  },
  premiumPhotoImageFull: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0
  },
  premiumPhotoGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%'
  },
  deleteProgressBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 10
  },
  premiumPhotoContent: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    alignItems: 'flex-start',
    gap: 4
  },
  weightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D4AF37',
    borderWidth: 1,
    borderColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 4
  },
  weightPillText: {
    color: '#000000',
    fontSize: 9,
    fontWeight: 'bold'
  },
  weightPillDivider: {
    color: 'rgba(0, 0, 0, 0.3)',
    marginHorizontal: 4,
    fontSize: 9,
    fontWeight: 'bold'
  },
  premiumPhotoDateWhite: {
    color: '#E0E0E0',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  premiumPhotoDescription: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 9,
    lineHeight: 12,
    marginTop: 2
  },
  emptyProgressBox: {
    backgroundColor: PremiumTheme.colors.surface,
    padding: PremiumTheme.spacing.xl,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10
  },
  emptyProgressText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 10
  },
  emptyAddBtn: {
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6
  },
  emptyAddBtnText: {
    color: PremiumTheme.colors.background,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  emptyChartCard: {
    backgroundColor: PremiumTheme.colors.surface,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    borderRadius: 12,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginBottom: 20
  },
  emptyChartText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 10,
    textAlign: 'center',
    fontStyle: 'italic'
  },

  // Modal Upload styles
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
    width: '100%'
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
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1.5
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
  inputSectionLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 8
  },
  modalPhotoSelector: {
    height: 180,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.3)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(214, 175, 55, 0.02)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    overflow: 'hidden'
  },
  selectedPhotoWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative'
  },
  selectedPhotoPreview: {
    width: '100%',
    height: '100%'
  },
  photoEditBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: PremiumTheme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: PremiumTheme.colors.surface
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20
  },
  photoPlaceholderText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textAlign: 'center'
  },
  photoPlaceholderSubText: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    marginTop: 4,
    textAlign: 'center'
  },
  formContainer: {
    gap: 4
  },
  submitProgressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 15
  },
  submitProgressBtnDisabled: {
    opacity: 0.5
  },
  submitProgressBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  },

  // Viewer Visor styles
  viewerOverlay: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'space-between'
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: PremiumTheme.spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 10,
    zIndex: 10
  },
  viewerTitle: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5
  },
  viewerCloseBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)'
  },
  viewerScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  viewerImage: {
    width: screenWidth,
    height: screenWidth * 1.25
  },
  viewerBottomGuide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    paddingTop: 10
  },
  viewerGuideText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    letterSpacing: 0.5
  },
  performanceTooltipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(20, 20, 20, 0.95)',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 15,
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 6
  },
  tooltipLabel: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2
  },
  premiumTooltipBox: {
    backgroundColor: 'rgba(20, 20, 20, 0.95)',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 12,
    padding: 12,
    marginTop: 15,
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 6
  },
  premiumTooltipContent: {
    width: '100%'
  },
  tooltipMetaText: {
    color: '#D4AF37',
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 6,
    letterSpacing: 0.5
  },
  tooltipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingBottom: 6,
    marginBottom: 8
  },
  tooltipDateText: {
    color: '#E0E0E0',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  tooltipCloseBtn: {
    padding: 2
  },
  tooltipMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  tooltipBigWeight: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold'
  },
  tooltipWeightUnit: {
    fontSize: 12,
    color: '#D4AF37',
    fontWeight: 'normal'
  },
  tooltipMetaCol: {
    alignItems: 'flex-end'
  },
  tooltipMetaLabel: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  tooltipMetaDiff: {
    color: '#D4AF37',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2
  },
  tooltipDescText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.04)'
  },
  detailModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end'
  },
  detailModalContent: {
    backgroundColor: PremiumTheme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(214, 175, 55, 0.15)',
    maxHeight: '92%',
    width: '100%'
  },
  detailModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: PremiumTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: PremiumTheme.colors.border
  },
  detailModalTitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    flex: 1,
    marginRight: 10
  },
  detailModalCloseBtn: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)'
  },
  detailModalScroll: {
    paddingBottom: 40
  },
  detailModalBody: {
    padding: PremiumTheme.spacing.lg,
    alignItems: 'center'
  },
  detailPhotoContainer: {
    width: 200,
    height: 250,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 5
  },
  detailPhotoImage: {
    width: '100%',
    height: '100%'
  },
  detailPhotoZoomBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#000000'
  },
  detailPhotoHint: {
    color: PremiumTheme.colors.disabled,
    fontSize: 9,
    marginTop: 8,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 20
  },
  detailStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
    gap: 8
  },
  detailStatPill: {
    flex: 1,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3
  },
  detailStatVal: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 2
  },
  detailStatLbl: {
    color: PremiumTheme.colors.disabled,
    fontSize: 8,
    marginTop: 2,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textAlign: 'center',
    textTransform: 'uppercase'
  },
  detailDescBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 10,
    padding: 12,
    width: '100%',
    marginBottom: 20
  },
  detailDescTitle: {
    color: '#D4AF37',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 6
  },
  detailDescText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic'
  },
  detailActionsContainer: {
    width: '100%',
    gap: 10
  },
  detailPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D4AF37',
    paddingVertical: 12,
    borderRadius: 8,
    width: '100%'
  },
  detailPrimaryBtnText: {
    color: PremiumTheme.colors.background,
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  },
  detailSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 82, 82, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 82, 82, 0.2)',
    paddingVertical: 12,
    borderRadius: 8,
    width: '100%'
  },
  detailSecondaryBtnText: {
    color: '#FF5252',
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1
  }
});
