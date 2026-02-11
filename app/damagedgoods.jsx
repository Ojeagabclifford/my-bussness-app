import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { showToast } from './components/ToastService';
import FormWrapper from '../src/components/FormWrapper';
import { collection, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';

export default function DamagedGoodsScreen(){
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(()=>{ loadProducts(); },[]);

  const loadProducts = async ()=>{
    try{
      const snap = await getDocs(collection(db,'products'));
      const list = snap.docs.map(d=>({ id: d.id, ...d.data() }));
      setProducts(list);
      if (list.length>0) setSelected(list[0].id);
    }catch(e){console.error(e);Alert.alert('Error','Failed to load products');}
  };

  const save = async ()=>{
    if (!selected || !qty) return Alert.alert('Error','Select product and quantity');
    const auth = getAuth(); if (!auth.currentUser) return Alert.alert('Error','Login required');
    setSaving(true);
      try{
      const change = -Math.abs(parseInt(qty));
      await addDoc(collection(db,'stock_adjustments'),{productId:selected, qtyChange:change, reason, date:new Date().toLocaleDateString(), userId: auth.currentUser.uid});
      // Update product stock
      const pRef = doc(db,'products',selected);
      await updateDoc(pRef, { stock: (parseInt((products.find(p=>p.id===selected)||{stock:0}).stock) + change) });
      showToast('Stock adjusted'); setQty(''); setReason('');
      loadProducts();
    }catch(e){console.error(e);showToast('Error: Failed to save adjustment');}
    finally { setSaving(false); }
  };

  return (
    <FormWrapper style={styles.container}>
      <Text style={styles.title}>Damaged / Expired Goods</Text>
      <View style={styles.inputRow}>
        <Text style={styles.label}>Product:</Text>
        <View style={styles.select}>{products.map(p=> (
          <TouchableOpacity key={p.id} style={[styles.selectItem, selected===p.id?{backgroundColor:'#e6f7ff'}:null]} onPress={()=>setSelected(p.id)}>
            <Text>{p.name} ({p.stock})</Text>
          </TouchableOpacity>
        ))}</View>
      </View>
      <TextInput style={styles.input} placeholder="Quantity damaged" keyboardType="numeric" value={qty} onChangeText={setQty} />
      <TextInput style={[styles.input,{minHeight:80}]} placeholder="Reason" value={reason} onChangeText={setReason} multiline />
      <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color="white"/> : <Text style={styles.btnText}>Record Adjustment</Text>}</TouchableOpacity>
    </FormWrapper>
  );
}

const styles = StyleSheet.create({ container:{flex:1,padding:20,backgroundColor:'#f8f9fa'}, title:{fontSize:20,fontWeight:'bold',marginBottom:15}, input:{backgroundColor:'#fff',padding:12,borderRadius:8,marginBottom:10,borderWidth:1,borderColor:'#eee'}, btn:{backgroundColor:'#f59e0b',padding:12,alignItems:'center',borderRadius:8}, btnText:{color:'white',fontWeight:'bold'}, inputRow:{marginBottom:10}, select:{marginTop:8}, selectItem:{padding:8,borderRadius:8,backgroundColor:'#fff',marginBottom:8}});
