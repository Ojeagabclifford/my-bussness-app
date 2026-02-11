import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, ActivityIndicator } from 'react-native';
import { showToast } from './components/ToastService';
import FormWrapper from '../src/components/FormWrapper';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';
import * as ImagePicker from 'expo-image-picker';
import { uploadFileUri } from '../src/utils/storageUpload';

export default function PettyCashScreen(){
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [receiptUri, setReceiptUri] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async ()=>{
    if (!amount || isNaN(amount)) return Alert.alert('Error','Enter valid amount');
    const auth = getAuth(); if (!auth.currentUser) return Alert.alert('Error','Login required');
    let receiptUrl = null;
    if (receiptUri) {
      try { receiptUrl = await uploadFileUri(receiptUri, 'petty_receipts'); } catch(e){console.error(e);}    
    }
      try{
        setSaving(true);
        await addDoc(collection(db,'petty_cash'),{amount:parseFloat(amount),reason,date:new Date().toLocaleDateString(),userId:auth.currentUser.uid, receiptUrl});
        showToast('Petty cash entry recorded'); setAmount(''); setReason(''); setReceiptUri(null);
      }catch(e){console.error(e);showToast('Error: Failed to save');} finally { setSaving(false); }
  };

  const pickReceipt = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false });
    if (!res.canceled) setReceiptUri(res.assets[0].uri);
  };

  return (
    <FormWrapper style={styles.container}>
      <Text style={styles.title}>Petty Cash</Text>
      <TextInput style={styles.input} placeholder="Amount" keyboardType="numeric" value={amount} onChangeText={setAmount} />
      <TextInput style={[styles.input,{minHeight:80}]} placeholder="Reason" value={reason} onChangeText={setReason} multiline />
      <TouchableOpacity style={[styles.input, {justifyContent: 'center', flexDirection:'row', alignItems:'center', gap:10}]} onPress={pickReceipt}>
        {receiptUri && <Image source={{uri: receiptUri}} style={{width:60,height:40,borderRadius:6}} />}
        <Text style={{color: receiptUri ? '#111' : '#888'}}>{receiptUri ? 'Receipt attached (tap to change)' : 'Attach Receipt (optional)'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}>
        {saving ? <ActivityIndicator color="white"/> : <Text style={styles.btnText}>Save</Text>}
      </TouchableOpacity>
    </FormWrapper>
  );
}

const styles = StyleSheet.create({ container:{flex:1,padding:20,backgroundColor:'#f8f9fa'}, title:{fontSize:20,fontWeight:'bold',marginBottom:15}, input:{backgroundColor:'#fff',padding:12,borderRadius:8,marginBottom:10,borderWidth:1,borderColor:'#eee'}, btn:{backgroundColor:'#10b981',padding:12,alignItems:'center',borderRadius:8}, btnText:{color:'white',fontWeight:'bold'}});
