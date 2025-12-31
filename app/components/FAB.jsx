import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Modal } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';

export default function FAB() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const items = [
    { key: 'product', label: 'Add Product', action: () => router.push('/inventory') },
    { key: 'expense', label: 'Add Expense', action: () => router.push('/expenses') },
    { key: 'purchase', label: 'Add Purchase', action: () => router.push('/purchases') },
    { key: 'petty', label: 'Petty Cash', action: () => router.push('/pettycash') },
    { key: 'debtor', label: 'Debtor', action: () => router.push('/debtors') },
    { key: 'creditor', label: 'Creditor', action: () => router.push('/creditors') },
    { key: 'asset', label: 'Asset', action: () => router.push('/assets') },
    { key: 'note', label: 'Note', action: () => router.push('/notes') },
  ];

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <Modal transparent visible={open} animationType="fade">
        <TouchableOpacity style={styles.overlay} onPress={() => setOpen(false)} />
        <View style={styles.menuContainer}>
          {items.map(i => (
            <TouchableOpacity key={i.key} style={styles.menuItem} onPress={() => { setOpen(false); i.action(); }}>
              <Text style={styles.menuText}>{i.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <TouchableOpacity style={styles.fab} onPress={() => setOpen(true)}>
        <FontAwesome name="plus" size={22} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', right: 20, bottom: 30, zIndex: 1000 },
  fab: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#10b981', justifyContent: 'center', alignItems: 'center', elevation: 6 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)' },
  menuContainer: { position: 'absolute', right: 20, bottom: 110, backgroundColor: 'white', borderRadius: 10, padding: 8, elevation: 8, width: 220 },
  menuItem: { paddingVertical: 10, paddingHorizontal: 12, borderBottomColor: '#eee', borderBottomWidth: 1 },
  menuText: { fontSize: 16, color: '#333' },
});
