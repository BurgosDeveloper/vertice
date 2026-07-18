import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AdminControl } from '../screens/AdminControl';
import { AdminWorkoutsScreen } from '../screens/AdminWorkoutsScreen';
import { AdminRoutinesScreen } from '../screens/AdminRoutinesScreen';
import { AdminRegisterClientScreen } from '../screens/AdminRegisterClientScreen';
import { AdminFoodsScreen } from '../screens/AdminFoodsScreen';
import { AdminProductsScreen } from '../screens/AdminProductsScreen';
import { PremiumTheme } from '../theme/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const PanelStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: PremiumTheme.colors.background }
      }}
    >
      <Stack.Screen name="AdminHome" component={AdminControl} />
    </Stack.Navigator>
  );
};

export const AdminTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: PremiumTheme.colors.surface,
          borderTopColor: PremiumTheme.colors.border,
          height: 65,
          paddingBottom: 8,
          paddingTop: PremiumTheme.spacing.xs
        },
        tabBarActiveTintColor: PremiumTheme.colors.accent,
        tabBarInactiveTintColor: PremiumTheme.colors.disabled,
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: 'bold',
          letterSpacing: 0.5
        },
        tabBarIcon: ({ color, size }) => {
          let iconName = 'shield-checkmark';
          if (route.name === 'Panel') iconName = 'shield-checkmark';
          else if (route.name === 'Ejercicios') iconName = 'barbell';
          else if (route.name === 'Rutinas') iconName = 'calendar';
          else if (route.name === 'Menú') iconName = 'restaurant-outline';
          else if (route.name === 'Tienda') iconName = 'bag-handle-outline';
          else if (route.name === 'Clientes') iconName = 'person-add-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        }
      })}
    >
      <Tab.Screen name="Panel" component={PanelStack} />
      <Tab.Screen name="Ejercicios" component={AdminWorkoutsScreen} />
      <Tab.Screen name="Rutinas" component={AdminRoutinesScreen} />
      <Tab.Screen name="Menú" component={AdminFoodsScreen} />
      <Tab.Screen name="Tienda" component={AdminProductsScreen} />
      <Tab.Screen name="Clientes" component={AdminRegisterClientScreen} />
    </Tab.Navigator>
  );
};
