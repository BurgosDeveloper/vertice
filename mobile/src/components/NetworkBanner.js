import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';

export const NetworkBanner = () => {
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected !== false);
    });

    return () => unsubscribe();
  }, []);

  if (isConnected) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.banner}>
        <Ionicons name="wifi-outline" size={16} color={PremiumTheme.colors.background} style={styles.icon} />
        <Text style={styles.text}>SIN CONEXIÓN A INTERNET - OPERACIONES BLOQUEADAS</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: PremiumTheme.colors.accent,
    zIndex: 1000,
  },
  banner: {
    backgroundColor: PremiumTheme.colors.accent,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: PremiumTheme.spacing.md,
  },
  icon: {
    marginRight: PremiumTheme.spacing.sm
  },
  text: {
    color: PremiumTheme.colors.background,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5
  }
});
