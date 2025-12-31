import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';
import { showToast } from './components/ToastService';

export default function DebtorsList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useFocusEffect(useCallback(() => { load(); }, []));

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'debtors'));
      const auth = getAuth();
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(i => !i.userId || i.userId === (auth.currentUser && auth.currentUser.uid));
      setItems(list.reverse());
    } catch (e) { console.error('Load debtors failed', e); }
    finally { setLoading(false); }
  };

  const confirmDelete = (id) => {
    Alert.alert('Delete', 'Remove this debtor?', [ { text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove(id) } ]);
  };

  const remove = async (id) => {
    try { await deleteDoc(doc(db, 'debtors', id)); showToast('Debtor removed'); load(); } catch (e) { console.error(e); Alert.alert('Error','Failed to delete'); }
  };

  const render = ({ item }) => (
    <View style={styles.card}>
      <View style={{flex:1}}>
        <Text style={styles.title}>{item.name}</Text>
        <Text style={styles.meta}>₦{(item.amount||0).toLocaleString()} • {item.dueDate || 'No due date'}</Text>
      </View>
      <TouchableOpacity onPress={() => confirmDelete(item.id)} style={styles.delBtn}><Text style={{color:'red'}}>Delete</Text></TouchableOpacity>
    </View>
  );

  if (loading) return <View style={styles.center}><ActivityIndicator /></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Debtors</Text>
      {items.length === 0 ? <Text style={{color:'#666',textAlign:'center',marginTop:20}}>No debtors recorded</Text> : (
        <FlatList data={items} keyExtractor={i=>i.id} renderItem={render} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ container:{flex:1,backgroundColor:'#f8f9fa',padding:12}, header:{fontSize:20,fontWeight:'bold',marginBottom:12}, card:{flexDirection:'row',padding:12,backgroundColor:'#fff',borderRadius:8,marginBottom:8,alignItems:'center'}, title:{fontWeight:'700'}, meta:{fontSize:12,color:'#666'}, delBtn:{paddingLeft:12,justifyContent:'center'} , center:{flex:1,justifyContent:'center',alignItems:'center'}});
