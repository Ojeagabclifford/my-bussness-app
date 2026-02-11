import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, ActivityIndicator } from 'react-native';
import { showToast } from './components/ToastService';
import FormWrapper from '../src/components/FormWrapper';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';
import * as ImagePicker from 'expo-image-picker';
import { uploadFileUri } from '../src/utils/storageUpload';

export default function AssetsScreen(){
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [saving, setSaving] = useState(false);

  const save = async ()=>{
    if (!name || !price) return Alert.alert('Error','Fill name and price');
    const auth = getAuth(); if (!auth.currentUser) return Alert.alert('Error','Login required');
    let photoUrl = null;
    if (photoUri) {
      try { photoUrl = await uploadFileUri(photoUri, 'asset_photos'); } catch(e){console.error(e);}    
    }
    try{
      setSaving(true);
      await addDoc(collection(db,'fixed_assets'),{name,price:parseFloat(price),date:date||new Date().toLocaleDateString(),notes,userId:auth.currentUser.uid, photoUrl});
      showToast('Asset recorded'); setName(''); setPrice(''); setDate(''); setNotes(''); setPhotoUri(null);
    }catch(e){console.error(e);showToast('Error: Failed to save asset');} finally { setSaving(false); }
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false });
    if (!res.canceled) setPhotoUri(res.assets[0].uri);
  };

  return (
    <FormWrapper style={styles.container}>
      <Text style={styles.title}>Fixed Asset</Text>
      <TextInput style={styles.input} placeholder="Asset Name" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Purchase Price" keyboardType="numeric" value={price} onChangeText={setPrice} />
      <TextInput style={styles.input} placeholder="Purchase Date (optional)" value={date} onChangeText={setDate} />
      <TextInput style={[styles.input,{minHeight:80}]} placeholder="Notes" value={notes} onChangeText={setNotes} multiline />
      <TouchableOpacity style={[styles.input, {justifyContent:'center', flexDirection:'row', alignItems:'center', gap:10}]} onPress={pickPhoto}>
        {photoUri && <Image source={{uri: photoUri}} style={{width:60,height:40,borderRadius:6}} />}
        <Text style={{color: photoUri ? '#111' : '#888'}}>{photoUri ? 'Photo attached (tap to change)' : 'Attach Photo (optional)'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Save</Text>}</TouchableOpacity>
    </FormWrapper>
  );
}

const styles = StyleSheet.create({ container:{flex:1,padding:20,backgroundColor:'#f8f9fa'}, title:{fontSize:20,fontWeight:'bold',marginBottom:15}, input:{backgroundColor:'#fff',padding:12,borderRadius:8,marginBottom:10,borderWidth:1,borderColor:'#eee'}, btn:{backgroundColor:'#2563eb',padding:12,alignItems:'center',borderRadius:8}, btnText:{color:'white',fontWeight:'bold'}});
