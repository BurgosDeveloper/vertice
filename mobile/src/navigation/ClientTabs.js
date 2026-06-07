import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ClientDashboard } from '../screens/ClientDashboard';
import { ClientRoutineScreen } from '../screens/ClientRoutineScreen';
import { WorkoutDetailScreen } from '../screens/WorkoutDetailScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { PremiumTheme } from '../theme/theme';

import { CatalogScreen } from '../screens/CatalogScreen';
import { CartScreen } from '../screens/CartScreen';
import { useCart } from '../context/CartContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const RoutineStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: PremiumTheme.colors.background }
      }}
    >
      <Stack.Screen name="ClientRoutineList" component={ClientRoutineScreen} />
      <Stack.Screen name="WorkoutDetail" component={WorkoutDetailScreen} />
    </Stack.Navigator>
  );
};

export const ClientTabs = () => {
  const { getCartCount } = useCart();
  const cartCount = getCartCount();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: PremiumTheme.colors.surface,
          borderTopColor: PremiumTheme.colors.border,
          height: 60,
          paddingBottom: PremiumTheme.spacing.xs,
          paddingTop: PremiumTheme.spacing.xs
        },
        tabBarActiveTintColor: PremiumTheme.colors.accent,
        tabBarInactiveTintColor: PremiumTheme.colors.disabled,
        tabBarIcon: ({ color, size }) => {
          let iconName = 'fitness';
          if (route.name === 'Inicio') iconName = 'home';
          else if (route.name === 'Rutina') iconName = 'barbell';
          else if (route.name === 'Catálogo') iconName = 'storefront-outline';
          else if (route.name === 'Carrito') iconName = 'cart-outline';
          else if (route.name === 'Progreso') iconName = 'analytics';
          return <Ionicons name={iconName} size={size} color={color} />;
        }
      })}
    >
      <Tab.Screen name="Inicio" component={ClientDashboard} />
      <Tab.Screen name="Rutina" component={RoutineStack} />
      <Tab.Screen name="Catálogo" component={CatalogScreen} />
      <Tab.Screen 
        name="Carrito" 
        component={CartScreen}
        options={{
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: { 
            backgroundColor: '#D4AF37', 
            color: '#000', 
            fontSize: 10, 
            fontWeight: 'bold' 
          }
        }}
      />
      <Tab.Screen name="Progreso" component={ProgressScreen} />
    </Tab.Navigator>
  );
};
