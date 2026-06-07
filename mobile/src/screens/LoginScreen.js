import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withRepeat, 
  withSequence,
  FadeInDown, 
  FadeInUp 
} from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PremiumTheme } from '../theme/theme';
import { PremiumInput } from '../components/PremiumInput';
import { useAuth } from '../context/AuthContext';
import { getApiUrl } from '../utils/api';

export const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  // Background ambient glowing orbs animation values
  const orb1X = useSharedValue(-50);
  const orb1Y = useSharedValue(-50);
  const orb2X = useSharedValue(100);
  const orb2Y = useSharedValue(400);

  // Neon Breathing Glow value for Title
  const glowOpacity = useSharedValue(0.4);

  // Button interactive scale value
  const buttonScale = useSharedValue(1);

  useEffect(() => {
    // Start ambient golden background animations (slow loop)
    orb1X.value = withRepeat(
      withSequence(
        withTiming(150, { duration: 15000 }),
        withTiming(-50, { duration: 15000 })
      ),
      -1,
      true
    );
    orb1Y.value = withRepeat(
      withSequence(
        withTiming(100, { duration: 18000 }),
        withTiming(-50, { duration: 18000 })
      ),
      -1,
      true
    );

    orb2X.value = withRepeat(
      withSequence(
        withTiming(-100, { duration: 20000 }),
        withTiming(100, { duration: 20000 })
      ),
      -1,
      true
    );
    orb2Y.value = withRepeat(
      withSequence(
        withTiming(200, { duration: 22000 }),
        withTiming(400, { duration: 22000 })
      ),
      -1,
      true
    );

    // Title Neon Glow pulsating animation
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(1.0, { duration: 1500 }),
        withTiming(0.3, { duration: 1500 })
      ),
      -1,
      true
    );
  }, []);

  const animatedOrb1 = useAnimatedStyle(() => ({
    transform: [
      { translateX: orb1X.value },
      { translateY: orb1Y.value }
    ]
  }));

  const animatedOrb2 = useAnimatedStyle(() => ({
    transform: [
      { translateX: orb2X.value },
      { translateY: orb2Y.value }
    ]
  }));

  const animatedGlow = useAnimatedStyle(() => ({
    opacity: glowOpacity.value
  }));

  const animatedButton = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }]
  }));

  const handlePressIn = () => {
    buttonScale.value = withTiming(0.96, { duration: 100 });
  };

  const handlePressOut = () => {
    buttonScale.value = withTiming(1, { duration: 100 });
  };

  const handleLogin = async () => {
    const newErrors = {};
    if (!email.includes('@')) newErrors.email = 'Formato de correo electrónico inválido.';
    if (password.length < 8) newErrors.password = 'La contraseña debe tener al menos 8 caracteres.';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setLoading(true);

    try {
      if (email === 'admin@gym.com' && password === 'admin1234') {
        await login('mock-jwt-admin-token', { id: 'admin-id', email, role: 'ADMIN' });
        setLoading(false);
        return;
      } else if (email === 'kitchen@gym.com' && password === 'kitchen1234') {
        await login('mock-jwt-kitchen-token', { id: 'kitchen-id', email, role: 'KITCHEN' });
        setLoading(false);
        return;
      } else if (email === 'client@gym.com' && password === 'client1234') {
        await login('mock-jwt-client-token', { id: 'client-id', email, role: 'CLIENT' });
        setLoading(false);
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000); // Límite de 4 segundos

      const response = await fetch(`${getApiUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (response.ok && data.status === 'success') {
        await login(data.token, data.user);
      } else {
        Alert.alert('Error de Autenticación', data.message || 'Credenciales incorrectas.');
      }
    } catch (err) {
      Alert.alert(
        'Modo Demo Local',
        'No se pudo conectar al servidor backend. Se utilizaron credenciales de demostración.\n\nPrueba con:\n- Cliente: client@gym.com / client1234\n- Admin: admin@gym.com / admin1234\n- Cocina: kitchen@gym.com / kitchen1234'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Golden Glowing Ambient Orbs */}
      <Animated.View style={[styles.orb, styles.orb1, animatedOrb1]} />
      <Animated.View style={[styles.orb, styles.orb2, animatedOrb2]} />

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {/* Animated Header with Neon Glow */}
        <Animated.View entering={FadeInDown.duration(800).springify()} style={styles.header}>
          <Ionicons name="trophy" size={44} color={PremiumTheme.colors.accent} style={styles.logoIcon} />
          
          <View style={styles.brandContainer}>
            {/* Pulsating Neon Shadow Layer */}
            <Animated.Text style={[styles.brandGlow, animatedGlow]}>VÉRTICE</Animated.Text>
            {/* Foreground Solid White Layer */}
            <Text style={styles.brand}>VÉRTICE</Text>
          </View>

          <View style={styles.dividerContainer}>
            <View style={styles.goldLine} />
            <Text style={styles.tagline}>HIGH-PERFORMANCE CLUB</Text>
            <View style={styles.goldLine} />
          </View>
        </Animated.View>

        {/* Animated Elevated Card */}
        <Animated.View 
          entering={FadeInUp.duration(1000).delay(200).springify().damping(15)} 
          style={styles.form}
        >
          {/* Section Indicator Icon */}
          <View style={styles.cardHeader}>
            <Ionicons name="lock-open-outline" size={24} color={PremiumTheme.colors.accent} />
            <Text style={styles.title}>INICIAR SESIÓN</Text>
          </View>
          
          <Animated.View entering={FadeInDown.delay(350).duration(500)}>
            <PremiumInput
              label="CORREO ELECTRÓNICO"
              value={email}
              onChangeText={setEmail}
              errorMessage={errors.email}
              icon="mail-outline"
              tooltipText="Introduce la dirección de correo electrónico registrada."
            />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(450).duration(500)}>
            <PremiumInput
              label="CONTRASEÑA"
              value={password}
              onChangeText={setPassword}
              type="password"
              errorMessage={errors.password}
              icon="lock-closed-outline"
              tooltipText="Introduce tu clave secreta de acceso."
            />
          </Animated.View>

          {/* Interactive Button with Ionicons */}
          <Animated.View entering={FadeInDown.delay(550).duration(500)} style={styles.btnWrapper}>
            <Pressable 
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={handleLogin}
              disabled={loading}
              style={{ width: '100%' }}
            >
              <Animated.View style={[styles.button, animatedButton, loading && styles.buttonDisabled]}>
                <Ionicons name="enter-outline" size={20} color={PremiumTheme.colors.background} style={styles.buttonIcon} />
                <Text style={styles.buttonText}>{loading ? 'CARGANDO...' : 'ACCEDER AL CLUB'}</Text>
              </Animated.View>
            </Pressable>
          </Animated.View>

          {/* Premium SSL security footer */}
          <Animated.View entering={FadeInDown.delay(650).duration(500)} style={styles.securityRow}>
            <Ionicons name="shield-checkmark" size={12} color={PremiumTheme.colors.accent} style={{ marginRight: 4 }} />
            <Text style={styles.securityText}>Encriptación SSL de 256 bits y acceso seguro</Text>
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PremiumTheme.colors.background,
    overflow: 'hidden'
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: PremiumTheme.spacing.lg,
    zIndex: 10
  },
  orb: {
    position: 'absolute',
    borderRadius: 150,
    backgroundColor: PremiumTheme.colors.accent,
    zIndex: 1,
  },
  orb1: {
    width: 320,
    height: 320,
    opacity: 0.05,
    top: -50,
    left: -50,
  },
  orb2: {
    width: 250,
    height: 250,
    opacity: 0.03,
    bottom: 50,
    right: -50,
  },
  header: {
    alignItems: 'center',
    marginBottom: PremiumTheme.spacing.xl
  },
  logoIcon: {
    marginBottom: PremiumTheme.spacing.sm,
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5
  },
  brandContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60
  },
  brand: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: 38,
    fontWeight: 'bold',
    letterSpacing: 10,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    zIndex: 2
  },
  brandGlow: {
    position: 'absolute',
    color: PremiumTheme.colors.accent,
    fontSize: 38,
    fontWeight: 'bold',
    letterSpacing: 10,
    fontFamily: PremiumTheme.typography.fontFamilyBold,
    textShadowColor: PremiumTheme.colors.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
    zIndex: 1
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: PremiumTheme.spacing.xs
  },
  goldLine: {
    width: 30,
    height: 1,
    backgroundColor: PremiumTheme.colors.accent,
    opacity: 0.6
  },
  tagline: {
    color: PremiumTheme.colors.accent,
    fontSize: 10,
    letterSpacing: 3,
    paddingHorizontal: 10,
    fontFamily: PremiumTheme.typography.fontFamilyRegular,
    fontWeight: '600'
  },
  form: {
    backgroundColor: 'rgba(18, 18, 18, 0.85)',
    padding: PremiumTheme.spacing.lg + 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 15,
    elevation: 10
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: PremiumTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.1)',
    paddingBottom: PremiumTheme.spacing.sm
  },
  title: {
    color: PremiumTheme.colors.textPrimary,
    fontSize: PremiumTheme.typography.fontSizeTitle - 2,
    fontWeight: 'bold',
    marginLeft: PremiumTheme.spacing.sm,
    letterSpacing: 2,
    fontFamily: PremiumTheme.typography.fontFamilyBold
  },
  btnWrapper: {
    marginTop: PremiumTheme.spacing.md,
    width: '100%',
    alignItems: 'center'
  },
  button: {
    backgroundColor: PremiumTheme.colors.accent,
    paddingVertical: 15,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    shadowColor: PremiumTheme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3
  },
  buttonIcon: {
    marginRight: PremiumTheme.spacing.sm
  },
  buttonDisabled: {
    backgroundColor: PremiumTheme.colors.disabled
  },
  buttonText: {
    color: PremiumTheme.colors.background,
    fontSize: PremiumTheme.typography.fontSizeSubtitle - 1,
    fontWeight: 'bold',
    letterSpacing: 2,
    fontFamily: PremiumTheme.typography.fontFamilyBold
  },
  link: {
    marginTop: PremiumTheme.spacing.lg + 5,
    alignItems: 'center'
  },
  linkLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  linkText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: PremiumTheme.typography.fontSizeCaption,
    textDecorationLine: 'underline',
    fontFamily: PremiumTheme.typography.fontFamilyRegular
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: PremiumTheme.spacing.lg,
    opacity: 0.6
  },
  securityText: {
    color: PremiumTheme.colors.textSecondary,
    fontSize: 10,
    fontFamily: PremiumTheme.typography.fontFamilyRegular
  }
});
