import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { PremiumTheme } from '../theme/theme';

export const NeonTitle = ({ text, subtitle, style }) => {
  const glowOpacity = useSharedValue(0.6);

  useEffect(() => {
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(1.0, { duration: 1800 }),
        withTiming(0.4, { duration: 1800 })
      ),
      -1,
      true
    );
  }, []);

  const animatedGlow = useAnimatedStyle(() => ({
    opacity: glowOpacity.value
  }));

  return (
    <View style={[styles.container, style]}>
      {subtitle && (
        <Text style={styles.subtitle}>{subtitle}</Text>
      )}
      <View style={styles.titleContainer}>
        {/* Pulsating Neon Shadow Layer */}
        <Animated.Text style={[styles.titleGlow, animatedGlow]}>
          {text}
        </Animated.Text>
        {/* Foreground Solid White Layer */}
        <Text style={styles.title}>{text}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start'
  },
  subtitle: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 2
  },
  titleContainer: {
    position: 'relative',
    height: 30,
    justifyContent: 'center'
  },
  titleGlow: {
    position: 'absolute',
    color: PremiumTheme.colors.accent,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontWeight: 'bold',
    letterSpacing: 2,
    textShadowColor: PremiumTheme.colors.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
    zIndex: 1
  },
  title: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle,
    fontWeight: 'bold',
    letterSpacing: 2,
    zIndex: 2
  }
});
