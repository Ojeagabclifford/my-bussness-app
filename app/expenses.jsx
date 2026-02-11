import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, Alert, ActivityIndicator, ScrollView, Modal, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFocusEffect } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker'; 
import { showToast } from './components/ToastService';
// --- FIREBASE IMPORTS ---
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore'; 
import FormWrapper from '../src/components/FormWrapper';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';

const getCategoryIcon = (category) => {
  const map = {
    'Inventory': 'cube', 'Rent': 'building', 'Utilities': 'plug',
    'Transport': 'truck', 'Marketing': 'bullhorn', 'Supplies': 'shopping-cart',
    'Salary': 'money', 'Other': 'tag'
  };
  return map[category] || 'tag';
};

const getCategoryColor = (category) => {
  const map = {
    'Inventory': '#3182ce', 'Rent': '#e53e3e', 'Utilities': '#d69e2e',
    'Transport': '#744210', 'Marketing': '#9f7aea', 'Supplies': '#38a169',
    'Salary': '#ed8936', 'Other': '#718096'
  };
  return map[category] || '#718096';
};

const calculateBestSeller = (sales) => {
    const itemCounts = {};
    sales.forEach(sale => {
      if (sale.items) {
        sale.items.forEach(i => {
          itemCounts[i.name] = (itemCounts[i.name] || 0) + i.qty;
        });
      }
    });
    
    let bestItem = "None";
    let maxCount = 0;
    for (const [name, count] of Object.entries(itemCounts)) {
      if (count > maxCount) {
        maxCount = count;
        bestItem = `${name} (${count} units)`;
      }
    }
    return maxCount > 0 ? bestItem : "None";
};

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other');
  const [loading, setLoading] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  
  const [revenue, setRevenue] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [filteredRevenue, setFilteredRevenue] = useState(0);
  const [filteredTotalExpense, setFilteredTotalExpense] = useState(0);
  const [bestSeller, setBestSeller] = useState("None");
  const [filterType, setFilterType] = useState('day'); 
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [salesFiltered, setSalesFiltered] = useState([]); 

  const [categories, setCategories] = useState(['Inventory', 'Rent', 'Utilities', 'Transport', 'Marketing', 'Supplies', 'Salary', 'Other']);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addCategoryModalVisible, setAddCategoryModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);

  const [deleteConfirmationVisible, setDeleteConfirmationVisible] = useState(false);
  const [expenseToDeleteId, setExpenseToDeleteId] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [selectedDate, filterType])
  );
  
  const loadData = async () => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      const expensesSnapshot = await getDocs(collection(db, 'expenses_history'));
      const allExpList = expensesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExpenses(allExpList);

      const salesSnapshot = await getDocs(collection(db, 'sales_history'));
      const allSalesList = salesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const savedCats = await AsyncStorage.getItem('expense_categories');
      if (savedCats) setCategories(JSON.parse(savedCats));

      setRevenue(allSalesList.reduce((sum, sale) => sum + sale.amount, 0));
      setTotalExpense(allExpList.reduce((sum, exp) => sum + exp.amount, 0));
      
      const targetDateStr = selectedDate.toLocaleDateString(); 
      const monthIndex = selectedDate.getMonth() + 1;
      const yearStr = selectedDate.getFullYear().toString();

      const dateFilter = (item) => {
        if (!item.date) return false;
        if (filterType === 'day') {
          return item.date === targetDateStr;
        } else {
          return item.date.includes(yearStr) && 
                 (item.date.startsWith(`${monthIndex}/`) || item.date.includes(`/${monthIndex}/`));
        }
      };
      
      const salesFiltered = allSalesList.filter(dateFilter);
      const expensesFiltered = allExpList.filter(dateFilter);
      
      const filteredRev = salesFiltered.reduce((sum, sale) => sum + sale.amount, 0);
      const filteredTotalExp = expensesFiltered.reduce((sum, exp) => sum + exp.amount, 0);
      
      setFilteredRevenue(filteredRev);
      setFilteredTotalExpense(filteredTotalExp);
      setFilteredExpenses(expensesFiltered);
      setSalesFiltered(salesFiltered);
      setBestSeller(calculateBestSeller(salesFiltered));

    } catch (e) {
      console.error('Error loading data:', e);
      Alert.alert("Connection Error", "Could not load data from Firebase. Check rules and internet.");
    } finally {
      setLoading(false);
    }
  };
  
  const onChangeDate = (event, date) => {
    setShowPicker(false); 
    if (date) {
      setSelectedDate(date);
    }
  };


  const addExpense = async () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (isNaN(amount)) {
      Alert.alert('Error', 'Amount must be a number');
      return;
    }
    
    const auth = getAuth();
    if (!auth.currentUser) {
        Alert.alert('Error', 'You must be logged in to add an expense.');
        return;
    }

    const newExpense = {
      description,
      amount: parseFloat(amount),
      category,
      date: new Date().toLocaleDateString(),
      time: new Date().toLocaleTimeString(),
      userId: auth.currentUser.uid,
    };

    try {
      setSavingExpense(true);
      await addDoc(collection(db, 'expenses_history'), newExpense);

      loadData(); 

      setDescription('');
      setAmount('');
      setCategory('Other');
      showToast('Expense added to Cloud!');
    } catch (e) { 
      console.error("Add Expense Error:", e);
      showToast('Error: Failed to add expense to Cloud.');
    } finally { setSavingExpense(false); }
  };

  const deleteExpense = (item) => {
    setExpenseToDeleteId(item.id);
    setDeleteConfirmationVisible(true);
  };
  
  // This function was missing its trigger in the UI, but kept here for logic
  const performDelete = async () => {
    if (!expenseToDeleteId) return;

    try {
        await deleteDoc(doc(db, 'expenses_history', expenseToDeleteId));

        setDeleteConfirmationVisible(false);
        loadData(); 
        Alert.alert('Success', 'Expense deleted from Cloud.');

    } catch (e) {
        Alert.alert('Error', 'Failed to delete from Cloud.');
    }
  };


  const startEdit = (expense) => {
    setEditingExpense(expense);
    setDescription(expense.description);
    setAmount(String(expense.amount));
    setCategory(expense.category);
    setEditModalVisible(true);
  };

  const updateExpense = async () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (isNaN(amount)) {
      Alert.alert('Error', 'Amount must be a number');
      return;
    }
    
    const auth = getAuth();
    if (!auth.currentUser) {
        Alert.alert('Error', 'You must be logged in to update.');
        return;
    }

    try {
      const expenseRef = doc(db, 'expenses_history', editingExpense.id);
      
      await updateDoc(expenseRef, {
        description,
        amount: parseFloat(amount),
        category,
        date: new Date().toLocaleDateString(),
      });

      setEditModalVisible(false);
      setEditingExpense(null);
      setDescription('');
      setAmount('');
      setCategory('Other');
      Alert.alert('Success', 'Expense updated in Cloud!');
      loadData();
      
    } catch (e) {
      console.error("Update Expense Error:", e);
      Alert.alert('Error', 'Failed to update expense in Cloud.');
    }
  };

  const addCustomCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    if (categories.includes(newCategoryName)) {
      Alert.alert('Error', 'This category already exists');
      return;
    }

    const updated = [...categories, newCategoryName];
    setCategories(updated);
    await AsyncStorage.setItem('expense_categories', JSON.stringify(updated));
    setNewCategoryName('');
    setAddCategoryModalVisible(false);
    setCategory(newCategoryName);
    Alert.alert('Success', `"${newCategoryName}" added!`);
  };

  const profit = filteredRevenue - filteredTotalExpense;
  const margin = filteredRevenue > 0 ? ((profit / filteredRevenue) * 100).toFixed(1) : 0;
  const filteredProfitLabel = filterType === 'day' ? 'Daily' : 'Monthly';
  const filteredDateLabel = filterType === 'day' 
    ? selectedDate.toLocaleDateString() 
    : selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const renderExpenseItem = ({ item }) => (
    <View style={styles.expenseCard}>
      <View style={styles.expenseLeft}>
        <View style={[styles.categoryIcon, { backgroundColor: getCategoryColor(item.category) }]}>
          <FontAwesome name={getCategoryIcon(item.category)} size={16} color="white" />
        </View>
        <View style={{flex:1}}>
          <Text style={styles.expenseDesc}>{item.description}</Text>
          <Text style={styles.expenseMeta}>{item.category} • {item.date}</Text>
        </View>
      </View>
      <View style={{alignItems:'flex-end', gap: 8}}>
        <Text style={styles.expenseAmount}>-₦{item.amount.toLocaleString()}</Text>
        <View style={{flexDirection: 'row', gap: 10}}>
          <TouchableOpacity onPress={() => startEdit(item)}>
            <FontAwesome name="pencil" size={14} color="#ed8936" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteExpense(item)}>
            <FontAwesome name="trash" size={14} color="#e53e3e" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2b6cb0" />
      </View>
    );
  }

  return (
    <FormWrapper style={styles.container} contentStyle={{ paddingBottom: 80 }}>
      {/* 1. Summary Section */}
      <View style={styles.summarySection}>
        <Text style={styles.sectionTitle}>All-Time Totals</Text>
        
        <View style={styles.plGrid}>
          <View style={[styles.plCard, { backgroundColor: '#e6ffed' }]}>
            <Text style={styles.plLabel}>Total Revenue</Text>
            <Text style={[styles.plValue, { color: '#48bb78' }]}>₦{revenue.toLocaleString()}</Text>
          </View>
          <View style={[styles.plCard, { backgroundColor: '#ffe6e6' }]}>
            <Text style={styles.plLabel}>Total Expenses</Text>
            <Text style={[styles.plValue, { color: '#e53e3e' }]}>₦{totalExpense.toLocaleString()}</Text>
          </View>
        </View>
      </View>

      {/* 2. Filtered Analysis Section */}
      <View style={styles.summarySection}>
        <Text style={styles.sectionTitle}>Filtered Analysis</Text>

        <View style={styles.controlPanel}>
          <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
            <FontAwesome name="calendar" size={20} color="white" />
            <Text style={styles.dateBtnText}>
              {selectedDate.toLocaleDateString()} 
              <FontAwesome name="caret-down" size={14} color="white" style={{marginLeft:5}} />
            </Text>
          </TouchableOpacity>

          <View style={styles.toggleRow}>
            <TouchableOpacity 
              style={[styles.toggleBtn, filterType === 'day' ? styles.activeToggle : null]} 
              onPress={() => setFilterType('day')}
            >
              <Text style={[styles.toggleText, filterType === 'day' ? styles.activeText : null]}>Day</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.toggleBtn, filterType === 'month' ? styles.activeToggle : null]} 
              onPress={() => setFilterType('month')}
            >
              <Text style={[styles.toggleText, filterType === 'month' ? styles.activeText : null]}>Month</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.plGrid}>
          <View style={[styles.plCard, { backgroundColor: '#f0f0f0' }]}>
            <Text style={styles.plLabel}>Total Transactions</Text>
            <Text style={[styles.plValue, { color: '#2b6cb0' }]}>{filteredExpenses.length + salesFiltered.length}</Text>
          </View>
          <View style={[styles.plCard, { backgroundColor: '#f0f0f0' }]}>
            <Text style={styles.plLabel}>Top Seller</Text>
            <Text style={[styles.plValue, { color: '#9f7aea', fontSize: 16 }]} numberOfLines={1}>
              {bestSeller}
            </Text>
          </View>
        </View>

        <View style={[styles.profitCard, { backgroundColor: profit >= 0 ? '#e6ffed' : '#ffe6e6' }]}>
          <Text style={styles.profitLabel}>Net Profit ({filteredDateLabel})</Text>
          <Text style={[styles.profitValue, { color: profit >= 0 ? '#48bb78' : '#e53e3e' }]}>
            {profit >= 0 ? '+' : ''}₦{profit.toLocaleString()}
          </Text>
          <Text style={styles.marginText}>Margin: {margin}%</Text>
        </View>
      </View>

      {/* 3. Add Expense Form */}
      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Add New Expense</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Description (e.g. Bought inventory)"
          placeholderTextColor="#999"
          value={description}
          onChangeText={setDescription}
        />

        <TextInput
          style={styles.input}
          placeholder="Amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        <View style={styles.categoryScroll}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.catButton, category === cat && styles.catButtonActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.catText, category === cat && styles.catTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.catButton, styles.addCatButton]}
            onPress={() => setAddCategoryModalVisible(true)}
          >
            <FontAwesome name="plus" size={14} color="#2b6cb0" />
            <Text style={[styles.catText, { marginLeft: 4 }]}>Add</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={addExpense} disabled={savingExpense}>
          {savingExpense ? <ActivityIndicator color="white" /> : <FontAwesome name="plus" size={18} color="white" />}
          <Text style={{ color: 'white', fontWeight: 'bold', marginLeft: 8 }}>{savingExpense ? 'Saving...' : 'Add Expense'}</Text>
        </TouchableOpacity>
      </View>

      {/* 4. Expense List */}
      <View style={styles.listSection}>
        <Text style={styles.sectionTitle}>Recent Expenses</Text>
        {expenses.length === 0 ? (
          <Text style={{ color: '#999', textAlign: 'center', marginTop: 20 }}>No expenses yet</Text>
        ) : (
          <FlatList
            data={expenses}
            keyExtractor={item => item.id}
            renderItem={renderExpenseItem}
            scrollEnabled={false}
          />
        )}
      </View>

      {/* Modals */}
      {/* Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.editModalContent}>
            <View style={styles.editModalHeader}>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <FontAwesome name="times" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.editModalTitle}>Edit Expense</Text>
              <View style={{width: 24}} />
            </View>

            <TextInput
              style={styles.input}
              placeholder="Description"
              placeholderTextColor="#999"
              value={description}
              onChangeText={setDescription}
            />

            <TextInput
              style={styles.input}
              placeholder="Amount"
              placeholderTextColor="#999"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <View style={styles.categoryScroll}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catButton, category === cat && styles.catButtonActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.catText, category === cat && styles.catTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={[styles.addBtn, {marginTop: 20}]} onPress={updateExpense}>
              <FontAwesome name="check" size={18} color="white" />
              <Text style={{ color: 'white', fontWeight: 'bold', marginLeft: 8 }}>Update Expense</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Category Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={addCategoryModalVisible}
        onRequestClose={() => setAddCategoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Custom Category</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Category name (e.g. Office Rent)"
              placeholderTextColor="#999"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#e2e8f0' }]}
                onPress={() => setAddCategoryModalVisible(false)}
              >
                <Text style={{ color: '#333', fontWeight: 'bold' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#2b6cb0' }]}
                onPress={addCustomCategory}
              >
                <Text style={{ color: 'white', fontWeight: 'bold' }}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal (Added logic for this) */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={deleteConfirmationVisible}
        onRequestClose={() => setDeleteConfirmationVisible(false)}
      >
         <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, {color: '#e53e3e'}]}>Delete Expense?</Text>
            <Text style={{marginBottom: 20, textAlign: 'center', color: '#666'}}>Are you sure you want to delete this expense permanently?</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#e2e8f0' }]}
                onPress={() => setDeleteConfirmationVisible(false)}
              >
                <Text style={{ color: '#333', fontWeight: 'bold' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#e53e3e' }]}
                onPress={performDelete}
              >
                <Text style={{ color: 'white', fontWeight: 'bold' }}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      
      {showPicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onChangeDate}
        />
      )}
    </FormWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  summarySection: { padding: 15, backgroundColor: 'white', margin: 15, borderRadius: 12, elevation: 2 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  plGrid: { flexDirection: 'row', marginBottom: 12, gap: 10 },
  plCard: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  plLabel: { fontSize: 12, color: '#666' },
  plValue: { fontSize: 18, fontWeight: 'bold', marginTop: 4 },
  profitCard: { padding: 15, borderRadius: 10, alignItems: 'center' },
  profitLabel: { fontSize: 12, color: '#666' },
  profitValue: { fontSize: 26, fontWeight: 'bold', marginTop: 4 },
  marginText: { fontSize: 11, color: '#666', marginTop: 6 },
  formSection: { padding: 15, backgroundColor: 'white', margin: 15, borderRadius: 12, elevation: 2 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 10, backgroundColor: '#f7fafc' },
  categoryScroll: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12, gap: 8 },
  catButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#e2e8f0', borderWidth: 1, borderColor: '#ddd', flexDirection: 'row', alignItems: 'center' },
  addCatButton: { backgroundColor: '#f0f7ff', borderColor: '#2b6cb0' },
  catButtonActive: { backgroundColor: '#2b6cb0', borderColor: '#2b6cb0' },
  catText: { color: '#333', fontSize: 12, fontWeight: '600' },
  catTextActive: { color: 'white' },
  addBtn: { flexDirection: 'row', backgroundColor: '#2b6cb0', padding: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  listSection: { padding: 15, backgroundColor: 'white', margin: 15, marginTop: 0, borderRadius: 12, elevation: 2 },
  expenseCard: { flexDirection: 'row', padding: 12, backgroundColor: '#f7fafc', borderRadius: 8, marginBottom: 8, alignItems: 'center', justifyContent: 'space-between' },
  expenseLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  categoryIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  expenseDesc: { fontWeight: '600', color: '#333' },
  expenseMeta: { fontSize: 12, color: '#999', marginTop: 2 },
  expenseAmount: { fontWeight: 'bold', color: '#e53e3e', marginBottom: 6 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  modalContent: { width: '85%', backgroundColor: 'white', borderRadius: 12, padding: 20, alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  modalInput: { width: '100%', borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 15, backgroundColor: '#f7fafc' },
  modalButtons: { flexDirection: 'row', width: '100%', gap: 10 },
  modalBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.3)', justifyContent: 'flex-end' },
  editModalContent: { backgroundColor: 'white', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, maxHeight: '90%' },
  editModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  editModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  controlPanel: { flexDirection: 'row', marginBottom: 20, gap: 10 },
  dateBtn: { flex: 1, flexDirection: 'row', backgroundColor: '#2d3748', padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  dateBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },
  toggleRow: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 4, flex: 1 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  activeToggle: { backgroundColor: 'white', elevation: 2 },
  toggleText: { color: 'gray', fontWeight: 'bold' },
  activeText: { color: '#2d3748' },
});