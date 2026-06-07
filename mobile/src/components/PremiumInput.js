import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { PremiumTooltip } from './PremiumTooltip';

export const PremiumInput = ({
  label,
  value,
  onChangeText,
  type = 'text', // 'text' | 'numeric' | 'alpha' | 'password'
  errorMessage,
  tooltipText,
  icon,
  multiline = false
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const handleTextChange = (text) => {
    let filteredText = text;

    if (type === 'numeric') {
      // Permite únicamente dígitos numéricos y punto decimal
      filteredText = text.replace(/[^0-9.]/g, '');
    } else if (type === 'alpha') {
      // Permite únicamente letras y espacios (incluyendo acentos y Ñ)
      filteredText = text.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ ]/g, '');
    }

    if (onChangeText) {
      onChangeText(filteredText);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {tooltipText && <PremiumTooltip text={tooltipText} />}
      </View>

      <View
        style={[
          styles.inputWrapper,
          isFocused && styles.inputWrapperFocused,
          errorMessage && styles.inputWrapperError,
          multiline && styles.inputWrapperMultiline
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={
              errorMessage
                ? PremiumTheme.colors.error
                : isFocused
                ? PremiumTheme.colors.accent
                : PremiumTheme.colors.textSecondary
            }
            style={styles.icon}
          />
        )}
        
        <TextInput
          style={[styles.input, multiline && styles.inputMultiline]}
          value={value}
          onChangeText={handleTextChange}
          secureTextEntry={type === 'password'}
          keyboardType={type === 'numeric' ? 'decimal-pad' : 'default'}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          autoCapitalize="none"
          placeholderTextColor="transparent"
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
        />
      </View>

      {errorMessage && (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={PremiumTheme.colors.error} />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: PremiumTheme.spacing.md,
    width: '100%'
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.xs
  },
  label: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    marginRight: PremiumTheme.spacing.xs
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PremiumTheme.colors.surface,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.border,
    borderRadius: 8,
    paddingHorizontal: PremiumTheme.spacing.sm + 4,
    height: 48
  },
  inputWrapperFocused: {
    borderColor: PremiumTheme.colors.accent
  },
  inputWrapperError: {
    borderColor: PremiumTheme.colors.error
  },
  inputWrapperMultiline: {
    height: 90,
    alignItems: 'flex-start',
    paddingVertical: PremiumTheme.spacing.sm
  },
  icon: {
    marginRight: PremiumTheme.spacing.sm
  },
  input: {
    flex: 1,
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeBody,
    fontFamily: PremiumTheme.typography.fontFamilyRegular,
    height: '100%'
  },
  inputMultiline: {
    textAlignVertical: 'top'
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: PremiumTheme.spacing.xs
  },
  errorText: {
    color: PremiumTheme.colors.error,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    fontFamily: PremiumTheme.typography.fontFamilyRegular,
    marginLeft: 4
  }
});
