import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { KitchenQueue } from '../screens/KitchenQueue';
import { PremiumTheme } from '../theme/theme';

const Tab = createBottomTabNavigator();

export const KitchenTabs = () => {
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
          let iconName = 'restaurant';
          if (route.name === 'Kitchen') iconName = 'restaurant';
          return <Ionicons name={iconName} size={size} color={color} />;
        }
      })}
    >
      <Tab.Screen name="Kitchen" component={KitchenQueue} />
    </Tab.Navigator>
  );
};
