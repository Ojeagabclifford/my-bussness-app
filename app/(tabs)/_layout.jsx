import { Tabs } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FAB from '../components/FAB';

export default function TabsLayout() {
  const router = useRouter();

  return (
    <>
    <Tabs 
      screenOptions={{ 
        tabBarActiveTintColor: '#2b6cb0',
        tabBarInactiveTintColor: '#a0aec0',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#e2e8f0',
          borderTopWidth: 1,
          paddingBottom: 5,
        },
        headerStyle: {
          backgroundColor: '#2b6cb0',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
      }}>
      
      {/* 1. DASHBOARD with Settings button in header */}
      <Tabs.Screen 
        name="dashboard" 
        options={{ 
          title: 'Home',
          tabBarIcon: ({ color, size }) => <FontAwesome name="home" size={size} color={color} />,
          headerTitle: 'Dashboard 📊',
          headerRight: () => (
            <TouchableOpacity 
              onPress={() => router.push('/settings')}
              style={{ marginRight: 20, padding: 8 }}
            >
              <FontAwesome name="cog" size={24} color="#fff" />
            </TouchableOpacity>
          ),
        }} 
      />

      {/* 2. (Removed Add tab) */}

      {/* 3. HISTORY (Records) */}
      <Tabs.Screen 
        name="history" 
        options={{ 
          title: 'History',
          tabBarIcon: ({ color, size }) => <FontAwesome name="history" size={size} color={color} />,
          headerTitle: 'Sales History 📋',
        }} 
      />

      4. ADD (Quick Add Screen)
      <Tabs.Screen
        name="add"
        options={{
          title: 'Add',
          tabBarIcon: ({ color, size }) => <FontAwesome name="plus" size={size} color={color} />,
          headerTitle: 'Quick Add ➕',
        }}
      />

      {/* HIDDEN: Settings (accessible via stack navigation from settings button) */}
      <Tabs.Screen 
        name="settings" 
        options={{ 
          href: null, // Hide from tabs - accessible via header button
          title: 'Settings',
          headerTitle: 'Settings ⚙️',
        }} 
      />

      {/* HIDDEN: Products (accessible via stack navigation) */}
      <Tabs.Screen 
        name="products" 
        options={{ 
          href: null, // Hide from tabs
          title: 'Products',
          headerTitle: 'All Products 📦',
        }} 
      />
    </Tabs>
    <FAB />
    </>
  );
}
