import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import FormWrapper from '../src/components/FormWrapper';
import { useRouter } from 'expo-router';
import { showToast } from './components/ToastService';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';

export default function DebtorsScreen(){
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async ()=>{
    if (!name || !amount) return Alert.alert('Error','Fill name and amount');
    const auth = getAuth(); if (!auth.currentUser) return Alert.alert('Error','Login required');
    try{
      setSaving(true);
      await addDoc(collection(db,'debtors'),{name,phone,amount:parseFloat(amount),dueDate:dueDate||null,date:new Date().toLocaleDateString(),userId:auth.currentUser.uid});
      showToast('Debtor recorded'); setName(''); setPhone(''); setAmount(''); setDueDate('');
    }catch(e){console.error(e);showToast('Error: Failed to save debtor');} finally { setSaving(false); }
  };

  return (
    <FormWrapper style={styles.container}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text style={styles.title}>Add Debtor</Text>
        <TouchableOpacity onPress={() => router.push('/debtors-list')} style={{padding:8}}><Text style={{color:'#2b6cb0',fontWeight:'700'}}>View All</Text></TouchableOpacity>
      </View>
      <TextInput style={styles.input} placeholder="Customer Name" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <TextInput style={styles.input} placeholder="Amount Owed" keyboardType="numeric" value={amount} onChangeText={setAmount} />
      <TextInput style={styles.input} placeholder="Due Date (optional)" value={dueDate} onChangeText={setDueDate} />
      <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Save</Text>}</TouchableOpacity>
    </FormWrapper>
  );
}

const styles = StyleSheet.create({ container:{flex:1,padding:20,backgroundColor:'#f8f9fa'}, title:{fontSize:20,fontWeight:'bold',marginBottom:15}, input:{backgroundColor:'#fff',padding:12,borderRadius:8,marginBottom:10,borderWidth:1,borderColor:'#eee'}, btn:{backgroundColor:'#9f7aea',padding:12,alignItems:'center',borderRadius:8}, btnText:{color:'white',fontWeight:'bold'}});
