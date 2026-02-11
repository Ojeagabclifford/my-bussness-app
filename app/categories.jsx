import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, Modal, Alert, ActivityIndicator, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
// --- FIREBASE IMPORTS (CRITICAL) ---
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore'; 
import { db } from '../firebaseConfig'; 
import { getAuth } from 'firebase/auth'; 

export default function CategoriesScreen() {
  const [categoryName, setCategoryName] = useState('');
  const [categories, setCategories] = useState([]);
  const [editingCategory, setEditingCategory] = useState(null); // Stores {name, id} for editing
  const [statusMsg, setStatusMsg] = useState({ text: "", color: "" });
  const [loading, setLoading] = useState(false);

  // --- NEW: DELETE MODAL STATE ---
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null); // Stores the full category object

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [])
  );

  const loadCategories = async () => {
    setLoading(true);
    try {
      // 1. Fetch from Firebase
      const querySnapshot = await getDocs(collection(db, 'custom_categories'));
      const fetchedCats = [];
      querySnapshot.forEach(doc => {
          // IMPORTANT: Store the Firebase doc ID with the name
          fetchedCats.push({ id: doc.id, name: doc.data().name }); 
      });
      
      setCategories(fetchedCats);

      // We still use AsyncStorage for the categories dropdown in Inventory/Expenses, so we update it.
      const namesOnly = fetchedCats.map(c => c.name);
      await AsyncStorage.setItem('custom_categories', JSON.stringify(namesOnly));

    } catch (e) { 
      console.error('Failed to load categories from Firebase:', e); 
      // Fallback to local data on failure
      const saved = await AsyncStorage.getItem('custom_categories');
      setCategories(saved ? JSON.parse(saved).map(name => ({ id: name, name: name })) : ["General"].map(name => ({ id: name, name: name })));
    } finally {
        setLoading(false);
    }
  };

  const handleSave = async () => {
    setStatusMsg({ text: "", color: "" }); 
    const trimmedName = categoryName.trim();
    if (!trimmedName) return;

    const auth = getAuth();
    if (!auth.currentUser) {
        setStatusMsg({ text: "Error: Login required.", color: "red" });
        return;
    }
    
    // Check if category already exists (case-insensitive)
    const exists = categories.some(cat => cat.name.toLowerCase() === trimmedName.toLowerCase() && cat.id !== (editingCategory ? editingCategory.id : null));

    if (exists) {
      setStatusMsg({ text: "Error: Category already exists ⚠️", color: "red" });
      return;
    }
    
    setLoading(true);

    try {
      if (editingCategory) {
        // --- EDIT EXISTING CATEGORY IN FIREBASE ---
        const docRef = doc(db, 'custom_categories', editingCategory.id);
        await updateDoc(docRef, { name: trimmedName, userId: auth.currentUser.uid });

        setStatusMsg({ text: "Category Updated in Cloud! ✅", color: "green" });
      } else {
        // --- ADD NEW CATEGORY TO FIREBASE ---
        await addDoc(collection(db, 'custom_categories'), {
          name: trimmedName,
          userId: auth.currentUser.uid
        });
        setStatusMsg({ text: "Category Added to Cloud! ✅", color: "green" });
      }
    } catch (e) {
      setStatusMsg({ text: `Cloud Save Failed. Error: ${e.message}`, color: "red" });
    } finally {
      setCategoryName('');
      setEditingCategory(null);
      loadCategories(); // Reload the list from the cloud
      setLoading(false);
    }
  };

  const handleEdit = (categoryItem) => {
    setCategoryName(categoryItem.name);
    setEditingCategory(categoryItem);
    setStatusMsg({ text: "", color: "" });
  };

  // --- NEW: TRIGGER DELETE ---
  const confirmDelete = (categoryItem) => {
    setCategoryToDelete(categoryItem);
    setDeleteModalVisible(true);
  };

  // --- NEW: PERFORM DELETE ---
  const performDelete = async () => {
    if (!categoryToDelete) return;
    
    try {
        // --- DELETE FROM FIREBASE ---
        await deleteDoc(doc(db, 'custom_categories', categoryToDelete.id));

        // Close Modal & Refresh List
        setDeleteModalVisible(false);
        setCategoryToDelete(null);
        setStatusMsg({ text: "Category Deleted from Cloud 🗑️", color: "red" });
        loadCategories();
    } catch (e) {
        setStatusMsg({ text: `Failed to delete from Cloud.`, color: "red" });
        setDeleteModalVisible(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Manage Categories 🏷️</Text>
      
      {statusMsg.text !== "" && (
          <View style={{padding: 10, marginBottom: 10, alignItems: 'center'}}>
            <Text style={{color: statusMsg.color, fontWeight: 'bold'}}>{statusMsg.text}</Text>
          </View>
      )}

      <View style={styles.inputRow}>
        <TextInput 
          style={styles.input} 
          placeholder={editingCategory !== null ? `Editing: ${editingCategory.name}` : "New Category Name"}
          placeholderTextColor="#a0aec0"
          value={categoryName}
          onChangeText={setCategoryName}
        />
        <TouchableOpacity 
          style={[styles.addBtn, {backgroundColor: editingCategory !== null ? 'orange' : '#2b6cb0'}]} 
          onPress={handleSave}
        >
           <FontAwesome name={editingCategory !== null ? "check" : "plus"} size={20} color="white" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2b6cb0" style={{marginTop: 50}} />
      ) : (
      <FlatList
        data={categories}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.catName}>{item.name}</Text>
            
            <View style={styles.cardActions}>
               <TouchableOpacity onPress={() => handleEdit(item)} style={{marginRight: 15}}>
                 <FontAwesome name="pencil" size={20} color="orange" />
               </TouchableOpacity>

               {/* DELETE TRIGGER */}
               <TouchableOpacity onPress={() => confirmDelete(item)}>
                 <FontAwesome name="trash" size={20} color="red" />
               </TouchableOpacity>
            </View>
          </View>
        )}
      />
      )}

      {/* --- CUSTOM DELETE POP-UP --- */}
      <Modal animationType="fade" transparent={true} visible={deleteModalVisible} onRequestClose={() => setDeleteModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Category?</Text>
            <Text style={styles.modalText}>Are you sure you want to remove &quot;{categoryToDelete?.name}&quot;?</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setDeleteModalVisible(false)}>
                <Text style={styles.btnTextBlack}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.confirmBtn]} onPress={performDelete}>
                <Text style={styles.btnTextWhite}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#333' },
  inputRow: { flexDirection: 'row', marginBottom: 20, alignItems: 'center' },
  input: { flex: 1, backgroundColor: 'white', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginRight: 10, height: 50 }, // Added fixed height
  addBtn: { width: 50, borderRadius: 10, justifyContent: 'center', alignItems: 'center', paddingVertical: 15, height: 50 }, // Added fixed height
  card: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    padding: 15, 
    backgroundColor: 'white', 
    borderRadius: 10, 
    marginBottom: 10, 
    elevation: 2, 
    alignItems: 'center' 
},
  catName: { fontSize: 18, fontWeight: '500' },
  cardActions: {
      flexDirection: 'row',
      alignItems: 'center',
      // No extra spacing here, margin will be on the inner element
  },

  // Modal Styles
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { width: '80%', backgroundColor: 'white', borderRadius: 15, padding: 25, alignItems: 'center', elevation: 5 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  modalText: { marginBottom: 20, textAlign: 'center', color: '#666' },
  modalButtons: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', marginTop: 20 },
  modalBtn: { flex: 1, padding: 12, borderRadius: 8, elevation: 2, width: '48%', alignItems: 'center' },
  cancelBtn: { backgroundColor: '#e0e0e0' },
  confirmBtn: { backgroundColor: 'red' },
  btnTextWhite: { color: 'white', fontWeight: 'bold' },
  btnTextBlack: { color: 'black', fontWeight: 'bold' }
});