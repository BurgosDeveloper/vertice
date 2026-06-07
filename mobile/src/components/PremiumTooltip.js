import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { PremiumTheme } from '../theme/theme';

export const PremiumTooltip = ({ text, icon = 'help-circle-outline' }) => {
  const [visible, setVisible] = useState(false);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(5);

  const toggleTooltip = () => {
    if (visible) {
      opacity.value = withTiming(0, { duration: 150 });
      translateY.value = withTiming(5, { duration: 150 });
      setVisible(false);
    } else {
      setVisible(true);
      opacity.value = withTiming(1, { duration: 200 });
      translateY.value = withTiming(0, { duration: 200 });
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }]
  }));

  return (
    <View style={styles.container}>
      <Pressable onPress={toggleTooltip} hitSlop={15} style={styles.triggerButton}>
        <Ionicons name={icon} size={18} color={PremiumTheme.colors.accent} />
      </Pressable>

      {visible && (
        <Animated.View style={[styles.tooltipContainer, animatedStyle]}>
          <View style={styles.arrow} />
          <Text style={styles.tooltipText}>{text}</Text>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100
  },
  triggerButton: {
    padding: 2
  },
  tooltipContainer: {
    position: 'absolute',
    bottom: 25,
    width: 160,
    backgroundColor: PremiumTheme.colors.surfaceVariant,
    borderRadius: 6,
    padding: PremiumTheme.spacing.sm,
    borderWidth: 1,
    borderColor: PremiumTheme.colors.accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5
  },
  tooltipText: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    fontFamily: PremiumTheme.typography.fontFamilyRegular,
    textAlign: 'center'
  },
  arrow: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    marginLeft: -6,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: 'transparent',
    borderRightWidth: 6,
    borderRightColor: 'transparent',
    borderTopWidth: 6,
    borderTopColor: PremiumTheme.colors.accent
  }
});
