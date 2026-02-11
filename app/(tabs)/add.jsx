import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function AddScreen(){
  const router = useRouter();

  const items = [
    { key: 'sale', label: 'New Sale', icon: 'calculator', route: '/calculator' },
    { key: 'product', label: 'Add Product', icon: 'cube', route: '/inventory' },
    { key: 'expense', label: 'Add Expense', icon: 'money', route: '/expenses' },
    { key: 'purchase', label: 'Add Purchase', icon: 'shopping-cart', route: '/purchases' },
    { key: 'petty', label: 'Petty Cash', icon: 'file', route: '/pettycash' },
    { key: 'debtor', label: 'Debtor', icon: 'user', route: '/debtors' },
    { key: 'creditor', label: 'Creditor', icon: 'user', route: '/creditors' },
    { key: 'asset', label: 'Asset', icon: 'camera', route: '/assets' },
    { key: 'note', label: 'Note', icon: 'sticky-note', route: '/notes' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Quick Add</Text>
      <View style={styles.grid}>
        {items.map(i => (
          <TouchableOpacity key={i.key} style={styles.card} onPress={() => router.push(i.route)}>
            <View style={styles.iconBox}>
              <FontAwesome name={i.icon} size={24} color="#2b6cb0" />
            </View>
            <Text style={styles.cardText}>{i.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  card: { width: '42%', backgroundColor: 'white', padding: 18, margin: 8, borderRadius: 10, alignItems: 'center', elevation: 2 },
  iconBox: { marginBottom: 8 },
  cardText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
