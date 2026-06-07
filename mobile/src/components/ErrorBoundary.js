import React, { Component } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Ionicons name="warning-outline" size={64} color={PremiumTheme.colors.accent} style={styles.icon} />
          <Text style={styles.title}>ALGO SALIÓ MAL</Text>
          <Text style={styles.message}>
            La aplicación ha experimentado un error inesperado. Presione el botón de abajo para intentar restablecer la sesión.
          </Text>
          <Pressable style={styles.button} onPress={this.handleReset}>
            <Text style={styles.buttonText}>REINICIAR APLICACIÓN</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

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
  title: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginBottom: PremiumTheme.spacing.sm,
    letterSpacing: 2
  },
  message: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    fontFamily: PremiumTheme.typography.fontFamilyRegular,
    textAlign: 'center',
    marginBottom: PremiumTheme.spacing.xl,
    lineHeight: 20
  },
  button: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: PremiumTheme.colors.accent,
    paddingVertical: PremiumTheme.spacing.sm + 4,
    paddingHorizontal: PremiumTheme.spacing.lg,
    borderRadius: 4
  },
  buttonText: {
    color: PremiumTheme.colors.accent,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    fontSize: PremiumTheme.typography.fontSizeBody,
    letterSpacing: 1
  }
});
