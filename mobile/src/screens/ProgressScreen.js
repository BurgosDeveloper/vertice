import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView, ActivityIndicator, Alert, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { NeonTitle } from '../components/NeonTitle';

// Safely import react-native-chart-kit LineChart
let LineChart = null;
try {
  LineChart = require('react-native-chart-kit').LineChart;
} catch (e) {
  console.warn('react-native-chart-kit could not be loaded dynamically:', e);
}

export const ProgressScreen = () => {
  const { token, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('volume'); // 'volume' | 'completions'

  const screenWidth = Dimensions.get('window').width;

  useEffect(() => {
    fetchStats();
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

  const chartConfig = {
    backgroundColor: PremiumTheme.colors.surface,
    backgroundGradientFrom: PremiumTheme.colors.surface,
    backgroundGradientTo: PremiumTheme.colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(214, 175, 55, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    style: {
      borderRadius: 16
    },
    propsForDots: {
      r: '5',
      strokeWidth: '2',
      stroke: PremiumTheme.colors.accent
    }
  };

  const getChartData = () => {
    if (!stats || !stats.chartData) {
      return {
        labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
        datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }]
      };
    }

    const { days, volume, completions } = stats.chartData;
    return {
      labels: days,
      datasets: [
        {
          data: activeTab === 'volume' ? volume : completions
        }
      ]
    };
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <NeonTitle text="PROGRESO SEMANAL" subtitle="RENDIMIENTO INTEGRAL" />
        <Pressable style={styles.refreshBtn} onPress={fetchStats}>
          <Ionicons name="refresh-outline" size={20} color={PremiumTheme.colors.accent} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
        </View>
      ) : (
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
              onPress={() => setActiveTab('volume')}
            >
              <Text style={[styles.tabText, activeTab === 'volume' && styles.tabTextActive]}>
                VOLUMEN (KG)
              </Text>
            </Pressable>

            <Pressable 
              style={[styles.tabBtn, activeTab === 'completions' && styles.tabBtnActive]}
              onPress={() => setActiveTab('completions')}
            >
              <Text style={[styles.tabText, activeTab === 'completions' && styles.tabTextActive]}>
                EJERCICIOS LOGRADOS
              </Text>
            </Pressable>
          </Animated.View>

          {/* Chart Container */}
          <Animated.View entering={FadeInDown.duration(600).delay(300)} style={styles.chartCard}>
            <Text style={styles.chartTitle}>
              {activeTab === 'volume' ? 'Volumen diario acumulado (kg)' : 'Ejercicios completados por día'}
            </Text>
            
            {LineChart ? (
              <LineChart
                data={getChartData()}
                width={screenWidth - 48}
                height={220}
                chartConfig={chartConfig}
                bezier
                style={styles.chartStyle}
              />
            ) : (
              <View style={styles.chartPlaceholder}>
                <Ionicons name="analytics" size={48} color={PremiumTheme.colors.accent} style={{ marginBottom: 10 }} />
                <Text style={styles.placeholderText}>Gráficos interactivos no disponibles</Text>
              </View>
            )}
          </Animated.View>

          {/* Quote Card */}
          <Animated.View entering={FadeInDown.duration(600).delay(450)} style={styles.quoteCard}>
            <Ionicons name="trophy-outline" size={24} color={PremiumTheme.colors.accent} style={styles.quoteIcon} />
            <Text style={styles.quoteText}>
              "La constancia es la base del éxito premium. Cada repetición grabada en Vértice te acerca a tu mejor versión."
            </Text>
          </Animated.View>

        </ScrollView>
      )}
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
    marginBottom: 12,
    textAlign: 'center'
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
  }
});
