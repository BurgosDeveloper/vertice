import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';

export const ClientDashboard = () => {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <Ionicons name="fitness-outline" size={64} color={PremiumTheme.colors.accent} style={styles.icon} />
      <Text style={styles.welcome}>¡BIENVENIDO, CLIENTE!</Text>
      <Text style={styles.email}>{user?.email}</Text>
      <Text style={styles.roleLabel}>ROL: CLIENTE</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Tu Entrenamiento de Hoy</Text>
        <Text style={styles.cardText}>Lunes - Pecho & Tríceps (Fuerza)</Text>
        <Text style={styles.cardCaption}>4 Ejercicios asignados por Coach Admin</Text>
      </View>

      <Pressable style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>CERRAR SESIÓN</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: PremiumTheme.spacing.lg
  },
  icon: {
    marginBottom: PremiumTheme.spacing.md
  },
  welcome: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontWeight: 'bold',
    letterSpacing: 2,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginBottom: 4
  },
  email: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    marginBottom: PremiumTheme.spacing.sm,
    fontFamily: PremiumTheme.typography.fontFamilyRegular
  },
  roleLabel: {
    color: PremiumTheme.colors.accent,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: PremiumTheme.spacing.xl
  },
  card: {
    width: '100%',
    backgroundColor: PremiumTheme.colors.surface,
    padding: PremiumTheme.spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    marginBottom: PremiumTheme.spacing.xl
  },
  cardTitle: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    fontSize: PremiumTheme.typography.fontSizeSubtitle,
    marginBottom: PremiumTheme.spacing.xs
  },
  cardText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    marginBottom: 4
  },
  cardCaption: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeCaption
  },
  button: {
    borderWidth: 1,
    borderColor: PremiumTheme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: PremiumTheme.spacing.xl,
    borderRadius: 6
  },
  buttonText: {
    color: PremiumTheme.colors.accent,
    fontWeight: 'bold',
    letterSpacing: 1
  }
});
