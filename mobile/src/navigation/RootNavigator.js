import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { PremiumTheme } from '../theme/theme';

import { ClientTabs } from './ClientTabs';
import { AdminTabs } from './AdminTabs';
import { KitchenTabs } from './KitchenTabs';
import { AuthStack } from './AuthStack';

export const RootNavigator = () => {
  const { loading, token, user } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: PremiumTheme.colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={PremiumTheme.colors.accent} />
      </View>
    );
  }

  if (!token || !user) {
    return <AuthStack />;
  }

  switch (user.role) {
    case 'ADMIN':
      return <AdminTabs />;
    case 'KITCHEN':
      return <KitchenTabs />;
    case 'CLIENT':
    default:
      return <ClientTabs />;
  }
};
