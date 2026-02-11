import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import FormWrapper from '../src/components/FormWrapper';
import { useRouter } from 'expo-router';
import { showToast } from './components/ToastService';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';

export default function NotesScreen(){
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async ()=>{
    if (!title || !content) return Alert.alert('Error','Fill title and content');
    const auth = getAuth(); if (!auth.currentUser) return Alert.alert('Error','Login required');
    try{
      setSaving(true);
      await addDoc(collection(db,'notes'),{title,content,date:new Date().toLocaleDateString(),userId:auth.currentUser.uid});
      showToast('Note saved to Cloud'); setTitle(''); setContent('');
    }catch(e){console.error(e);showToast('Error: Failed to save note');} finally { setSaving(false); }
  };

  return (
    <FormWrapper style={styles.container}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text style={styles.title}>Quick Note</Text>
        <TouchableOpacity onPress={() => router.push('/notes-list')} style={{padding:8}}><Text style={{color:'#2b6cb0',fontWeight:'700'}}>View All</Text></TouchableOpacity>
      </View>
      <TextInput style={styles.input} placeholder="Title" value={title} onChangeText={setTitle} />
      <TextInput style={[styles.input,{minHeight:120}]} placeholder="Write note..." value={content} onChangeText={setContent} multiline />
      <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Save</Text>}</TouchableOpacity>
    </FormWrapper>
  );
}

const styles = StyleSheet.create({ container:{flex:1,padding:20,backgroundColor:'#f8f9fa'}, title:{fontSize:20,fontWeight:'bold',marginBottom:15}, input:{backgroundColor:'#fff',padding:12,borderRadius:8,marginBottom:10,borderWidth:1,borderColor:'#eee'}, btn:{backgroundColor:'#2d3748',padding:12,alignItems:'center',borderRadius:8}, btnText:{color:'white',fontWeight:'bold'}});
