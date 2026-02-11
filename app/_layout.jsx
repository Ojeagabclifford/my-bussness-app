import { Stack, Tabs } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Toast from './components/Toast';
import { SubscriptionProvider } from '../src/context/SubscriptionContext';
import notificationService from '../src/services/notificationService';
import { useEffect } from 'react';

export default function RootLayout() {
  useEffect(() => {
    // Initialize notifications
    notificationService.initialize();
  }, []);

  return (
    <SubscriptionProvider>
      <Stack>
        {/* LOGIN STACK - Shown before user logs in */}
        <Stack.Screen 
          name="index" 
          options={{ 
            headerShown: false,
            animationEnabled: true,
          }} 
        />

        {/* MAIN APP STACK - Shown after user logs in */}
        <Stack.Screen 
          name="(tabs)" 
          options={{ 
            headerShown: false,
            animationEnabled: true,
          }} 
        />

        {/* MODAL SCREENS - Stack-based navigation for modals */}
        <Stack.Screen 
          name="inventory" 
          options={{ 
            title: "Add/Edit Product",
            presentation: 'modal',
            animationEnabled: true,
          }} 
        />
        <Stack.Screen 
          name="products" 
          options={{ 
            title: "All Products",
            presentation: 'card',
            animationEnabled: true,
          }} 
        />
        <Stack.Screen 
          name="categories" 
          options={{ 
            title: "Manage Categories",
            presentation: 'card',
            animationEnabled: true,
          }} 
        />
        <Stack.Screen 
          name="expenses" 
          options={{ 
            title: "Log Expense",
            presentation: 'card',
            animationEnabled: true,
          }} 
        />
        <Stack.Screen 
          name="analytics" 
          options={{ 
            title: "Analytics",
            presentation: 'card',
            animationEnabled: true,
          }} 
        />
        <Stack.Screen 
          name="digitalstore" 
          options={{ 
            title: "Digital Store",
            presentation: 'modal',
            animationEnabled: true,
          }} 
        />
        <Stack.Screen 
          name="subscription" 
          options={{ 
            title: "Premium Subscription",
            presentation: 'card',
            animationEnabled: true,
          }} 
        />
      </Stack>
      <Toast />
    </SubscriptionProvider>
  );
}