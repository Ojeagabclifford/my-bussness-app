import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, ScrollView, Alert, ActivityIndicator, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFocusEffect } from 'expo-router';
// --- FIREBASE IMPORTS ---
import { collection, getDocs, deleteDoc, doc, getDoc, updateDoc, arrayUnion, getAuth } from 'firebase/firestore';
import { db } from '../../firebaseConfig'; 

export default function HistoryScreen() {
	const [history, setHistory] = useState([]);
	const [loading, setLoading] = useState(false);
	const [selected, setSelected] = useState(null);
	const [modalVisible, setModalVisible] = useState(false);

    // Edit sale modal
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editItems, setEditItems] = useState([]);
    const [editingSaving, setEditingSaving] = useState(false);

    // Expenses-in-sale modal
    const [expenseModalVisible, setExpenseModalVisible] = useState(false);
    const [expenseAmount, setExpenseAmount] = useState('');
    const [expenseDesc, setExpenseDesc] = useState('');
    const [expenseSaving, setExpenseSaving] = useState(false);
    
    // State for deleting
    const [itemToDeleteId, setItemToDeleteId] = useState(null);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);

	useFocusEffect(
		useCallback(() => {
			loadHistory();
		}, [])
	);

    // --- LOAD DATA FROM CLOUD ---
	const loadHistory = async () => {
        setLoading(true);
		try {
            // Fetch sales history 
			const querySnapshot = await getDocs(collection(db, 'sales_history'));
			
            const list = [];
            querySnapshot.forEach((doc) => {
                list.push({ id: doc.id, ...doc.data() });
            });
            
			setHistory(list.reverse()); // Reverse to show newest first
            
            // Optional: Keep AsyncStorage backup
            if (list.length > 0) {
                 await AsyncStorage.setItem('sales_history', JSON.stringify(list));
            }

		} catch (e) {
			console.error('Failed to load history from Firebase', e);
            Alert.alert("Connection Error", "Failed to load sales history from cloud. Check rules and internet connection.");
		} finally {
            setLoading(false);
        }
	};

	const openItem = (item) => {
		setSelected(item);
		setModalVisible(true);
	};

    const openEdit = () => {
        if (!selected) return;
        // Deep copy items for editing
        setEditItems(selected.items.map(it => ({ ...it })));
        setEditModalVisible(true);
    };

    const saveEdit = async () => {
        if (!selected) return;
        setEditingSaving(true);
        try {
            // Compute deltas and update product stock/sold counts accordingly
            const updates = editItems.map(async (edited) => {
                const orig = (selected.items || []).find(i => i.id === edited.id) || { qty: 0 };
                const deltaQty = (parseInt(edited.qty) || 0) - (parseInt(orig.qty) || 0);
                if (deltaQty !== 0) {
                    const prodRef = doc(db, 'products', edited.id);
                    const prodSnap = await getDoc(prodRef);
                    if (prodSnap.exists()) {
                        const data = prodSnap.data();
                        const newStock = (data.stock || 0) - deltaQty;
                        const newSold = (data.sold || 0) + deltaQty;
                        await updateDoc(prodRef, { stock: newStock >= 0 ? newStock : 0, sold: newSold >= 0 ? newSold : 0 });
                    }
                }
            });

            await Promise.all(updates);

            // Recalculate amount
            const newAmount = editItems.reduce((sum, it) => sum + ((parseFloat(it.sellPrice) || 0) * (parseInt(it.qty) || 0)), 0);

            // Save sale doc
            const saleRef = doc(db, 'sales_history', selected.id);
            await updateDoc(saleRef, { items: editItems, amount: newAmount });

            // Update local state
            const updatedHistory = history.map(h => h.id === selected.id ? { ...h, items: editItems, amount: newAmount } : h);
            setHistory(updatedHistory);
            setSelected({ ...selected, items: editItems, amount: newAmount });
            await AsyncStorage.setItem('sales_history', JSON.stringify(updatedHistory));
            setEditModalVisible(false);
            Alert.alert('Success', 'Sale updated and inventory adjusted.');
        } catch (e) {
            console.error('Failed to save edited sale', e);
            Alert.alert('Error', 'Failed to save changes.');
        } finally {
            setEditingSaving(false);
        }
    };

    const openAddExpense = () => {
        setExpenseAmount('');
        setExpenseDesc('');
        setExpenseModalVisible(true);
    };

    const saveExpense = async () => {
        if (!selected) return Alert.alert('Error', 'No sale selected');
        if (!expenseAmount || isNaN(expenseAmount)) return Alert.alert('Error', 'Enter valid amount');
        setExpenseSaving(true);
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) return Alert.alert('Error', 'Login required');
            const expenseObj = { amount: parseFloat(expenseAmount), description: expenseDesc || '', date: new Date().toLocaleDateString(), userId: user.uid, id: Date.now().toString() };
            const saleRef = doc(db, 'sales_history', selected.id);
            await updateDoc(saleRef, { expenses: arrayUnion(expenseObj) });
            // Update local state
            const updatedHistory = history.map(h => h.id === selected.id ? { ...h, expenses: [...(h.expenses || []), expenseObj] } : h);
            setHistory(updatedHistory);
            setSelected({ ...selected, expenses: [...(selected.expenses || []), expenseObj] });
            await AsyncStorage.setItem('sales_history', JSON.stringify(updatedHistory));
            setExpenseModalVisible(false);
            Alert.alert('Success', 'Expense added to sale');
        } catch (e) {
            console.error('Failed to add expense', e);
            Alert.alert('Error', 'Failed to add expense.');
        } finally {
            setExpenseSaving(false);
        }
    };

    const removeExpenseFromSale = async (expenseId) => {
        if (!selected) return;
        try {
            const existing = selected.expenses || [];
            const updated = existing.filter(ex => ex.id !== expenseId);
            const saleRef = doc(db, 'sales_history', selected.id);
            await updateDoc(saleRef, { expenses: updated });
            const updatedHistory = history.map(h => h.id === selected.id ? { ...h, expenses: updated } : h);
            setHistory(updatedHistory);
            setSelected({ ...selected, expenses: updated });
            await AsyncStorage.setItem('sales_history', JSON.stringify(updatedHistory));
        } catch (e) {
            console.error('Failed to remove expense', e);
            Alert.alert('Error', 'Failed to remove expense');
        }
    };

    // --- DELETE LOGIC ---
    const confirmDelete = (id) => {
        // Find the sale record we are about to delete
        const saleRecord = history.find(item => item.id === id);
        setSelected(saleRecord);
        setItemToDeleteId(id);
        setDeleteModalVisible(true);
    };

    const performDelete = async () => {
        if (!itemToDeleteId || !selected) return;
        const record = selected;

        try {
            // 1. Restore Inventory Stock in the Cloud
            const restorePromises = record.items.map(async (saleItem) => {
                // Fetch the product document by its ID
                const productRef = doc(db, "products", saleItem.id);
                const productSnap = await getDoc(productRef);

                if (productSnap.exists()) {
                    const currentData = productSnap.data();
                    
                    // CRITICAL: Add sold quantity back to stock, subtract from sold count
                    const newStock = currentData.stock + saleItem.qty;
                    const newSold = (currentData.sold || 0) - saleItem.qty;

                    // Update the product document in Firebase
                    await updateDoc(productRef, {
                        stock: newStock,
                        sold: newSold > 0 ? newSold : 0 // Ensure sold count doesn't go negative
                    });
                }
            });

            // Wait for all stock restorations to finish
            await Promise.all(restorePromises);
            
            // 2. Delete the Sale History Document from Firebase
            await deleteDoc(doc(db, 'sales_history', itemToDeleteId));
            
            // 3. Update local state
            const updatedList = history.filter(item => item.id !== itemToDeleteId);
            setHistory(updatedList);
            await AsyncStorage.setItem('sales_history', JSON.stringify(updatedList)); // Update local backup

            Alert.alert("Success", "Sale deleted and stock restored!");

            // 4. Close Modals
            setDeleteModalVisible(false);
            setModalVisible(false); 
            setItemToDeleteId(null);
            setSelected(null);

        } catch (e) {
            console.error("Failed to perform stock restore/delete:", e);
            Alert.alert("Error", "Failed to delete record and restore stock. Check network/permissions.");
        }
    };


	const renderRow = ({ item }) => (
		<View style={styles.rowContainer}>
            {/* Left Side: Detail View (Main Clickable Area) */}
            <TouchableOpacity style={styles.detailArea} onPress={() => openItem(item)}>
                <View style={styles.textContainer}>
                    <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.meta}>{item.date} • {item.time}</Text>
                    {item.note && <Text style={styles.noteText}>📝 {item.note}</Text>}
                </View>
                <View style={styles.amountContainer}>
                    <Text style={styles.amount}>₦{item.amount.toLocaleString()}</Text>
                    <Text style={styles.meta}>{item.items.length} items</Text>
                </View>
            </TouchableOpacity>

            {/* Right Side: DELETE Button (Separate Clickable Area) */}
            <TouchableOpacity style={styles.deleteButton} onPress={() => confirmDelete(item.id)}>
                <FontAwesome name="trash" size={18} color="white" />
            </TouchableOpacity>
        </View>
	);

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2b6cb0" />
                <Text style={{marginTop: 10, color:'gray'}}>Loading Sales History from Cloud...</Text>
            </View>
        );
    }


	return (
		<View style={styles.container}>
			<Text style={styles.title}>Sales History</Text>
			<FlatList
				data={history}
				keyExtractor={i => i.id}
				renderItem={renderRow}
				contentContainerStyle={{paddingBottom: 120}}
				initialNumToRender={10} 
				maxToRenderPerBatch={5}
				updateCellsBatchingPeriod={50}
				ListEmptyComponent={<Text style={{padding:20, color:'gray'}}>No sales yet.</Text>} 
			/>

			{/* SALE RECEIPT MODAL (Detail View) */}
			<Modal visible={modalVisible} animationType="slide" transparent>
				<View style={styles.modalOverlay}>
					<View style={styles.modalCard}>
						<TouchableOpacity onPress={() => setModalVisible(false)} style={{alignSelf:'flex-end', padding:8}}>
							<FontAwesome name="times" size={22} color="#333" />
						</TouchableOpacity>
						<ScrollView>
							{selected ? (
								<>
									<Text style={styles.modalTitle}>Receipt • {selected.date}</Text>
                                    <View style={styles.divider} />
                                    {/* Expenses Section */}
                                    {(selected.expenses || []).length > 0 && (
                                        <>
                                            <Text style={{fontWeight:'600', marginBottom: 6}}>Expenses</Text>
                                            {selected.expenses.map((ex) => (
                                                <View key={ex.id} style={{flexDirection:'row', justifyContent:'space-between', marginBottom:6}}>
                                                    <Text style={{flex:1}} numberOfLines={1}>{ex.description || 'Expense'}</Text>
                                                    <Text style={{fontWeight:'700'}}>₦{ex.amount.toLocaleString()}</Text>
                                                    <TouchableOpacity style={{marginLeft:8}} onPress={() => removeExpenseFromSale(ex.id)}>
                                                        <FontAwesome name="trash" size={16} color="#e53e3e" />
                                                    </TouchableOpacity>
                                                </View>
                                            ))}
                                            <View style={{height:8}} />
                                        </>
                                    )}

                                    <View style={{flexDirection:'row', justifyContent:'space-between', marginTop: 10}}>
                                        <TouchableOpacity style={styles.smallBtn} onPress={openEdit}>
                                            <Text style={{color:'#fff', fontWeight:'700'}}>Edit Sale</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#4a5568'}]} onPress={openAddExpense}>
                                            <Text style={{color:'#fff', fontWeight:'700'}}>Add Expense</Text>
                                        </TouchableOpacity>
                                    </View>
                                    
                                    {/* Scrollable list of items bought */}
                                    <View style={styles.detailList}>
                                    {selected.items.map((it, idx) => (
										<View key={idx} style={styles.modalRow}>
											<Text style={{flex:1}} numberOfLines={1}>{it.name} x{it.qty}</Text>

                {/* EDIT SALE MODAL */}
                <Modal visible={editModalVisible} animationType="slide" transparent>
                    <View style={styles.modalOverlay}>
                        <View style={[styles.modalCard, {maxHeight: '85%'}]}>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)} style={{alignSelf:'flex-end', padding:8}}>
                                <FontAwesome name="times" size={22} color="#333" />
                            </TouchableOpacity>
                            <ScrollView>
                                <Text style={styles.modalTitle}>Edit Sale Items</Text>
                                {editItems.map((it, idx) => (
                                    <View key={it.id || idx} style={{marginBottom:12}}>
                                        <Text style={{fontWeight:'600'}} numberOfLines={1}>{it.name}</Text>
                                        <View style={{flexDirection:'row', marginTop:6, alignItems:'center'}}>
                                            <TextInput style={styles.smallInput} value={String(it.qty)} keyboardType="number-pad" onChangeText={(v) => {
                                                const copy = [...editItems]; copy[idx] = { ...copy[idx], qty: v }; setEditItems(copy);
                                            }} />
                                            <Text style={{marginHorizontal:8}}>x</Text>
                                            <TextInput style={styles.smallInput} value={String(it.sellPrice)} keyboardType="numeric" onChangeText={(v) => {
                                                const copy = [...editItems]; copy[idx] = { ...copy[idx], sellPrice: v }; setEditItems(copy);
                                            }} />
                                        </View>
                                    </View>
                                ))}
                                <View style={{height:10}} />
                                <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                                    <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#94a3b8'}]} onPress={() => setEditModalVisible(false)}>
                                        <Text style={{color:'#fff'}}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.smallBtn} onPress={saveEdit} disabled={editingSaving}>
                                        {editingSaving ? <ActivityIndicator color="#fff" /> : <Text style={{color:'#fff'}}>Save Changes</Text>}
                                    </TouchableOpacity>
                                </View>
                            </ScrollView>
                        </View>
                    </View>
                </Modal>

                {/* ADD EXPENSE MODAL */}
                <Modal visible={expenseModalVisible} animationType="slide" transparent>
                    <View style={styles.modalOverlay}>
                        <View style={[styles.modalCard, {maxHeight: '50%'}]}>
                            <TouchableOpacity onPress={() => setExpenseModalVisible(false)} style={{alignSelf:'flex-end', padding:8}}>
                                <FontAwesome name="times" size={22} color="#333" />
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>Add Expense to Sale</Text>
                            <TextInput placeholder="Amount" keyboardType="numeric" value={expenseAmount} onChangeText={setExpenseAmount} style={styles.input} />
                            <TextInput placeholder="Description (optional)" value={expenseDesc} onChangeText={setExpenseDesc} style={styles.input} />
                            <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                                <TouchableOpacity style={[styles.smallBtn, {backgroundColor:'#94a3b8'}]} onPress={() => setExpenseModalVisible(false)}>
                                    <Text style={{color:'#fff'}}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.smallBtn} onPress={saveExpense} disabled={expenseSaving}>
                                    {expenseSaving ? <ActivityIndicator color="#fff" /> : <Text style={{color:'#fff'}}>Save Expense</Text>}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
											<Text style={{fontWeight:'bold'}}>₦{(it.sellPrice * it.qty).toLocaleString()}</Text>
										</View>
									))}
                                    </View>
									
									<View style={styles.divider} />
									<View style={styles.modalRow}>
										<Text style={{fontWeight:'bold'}}>Total</Text>
										<Text style={styles.amount}>₦{selected.amount.toLocaleString()}</Text>
									</View>
                                    {selected.note && (
                                        <Text style={{marginTop: 15, fontStyle: 'italic', color:'gray'}}>Note: {selected.note}</Text>
                                    )}
								</>
							) : null}
						</ScrollView>
					</View>
				</View>
			</Modal>

            {/* DELETE CONFIRMATION MODAL */}
            <Modal visible={deleteModalVisible} transparent animationType="fade">
                <View style={styles.deleteModalOverlay}>
                    <View style={styles.deleteModalCard}>
                        <Text style={styles.deleteModalTitle}>Confirm Deletion</Text>
                        <Text style={styles.deleteModalText}>
                            Are you sure you want to permanently delete this sale record?
                        </Text>
                        <View style={styles.deleteModalButtons}>
                            <TouchableOpacity style={[styles.cancelBtn, {backgroundColor: '#e2e8f0'}]} onPress={() => setDeleteModalVisible(false)}>
                                <Text style={{fontWeight: 'bold', color: '#333'}}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.confirmDeleteBtn} onPress={performDelete}>
                                <Text style={{fontWeight: 'bold', color: 'white'}}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex:1, padding:15, backgroundColor:'#f8f9fa' },
	title: { fontSize:22, fontWeight:'bold', marginBottom: 10, color:'#333' },
    // Container for the row (holds the detail area and the delete button)
    rowContainer: { 
        flexDirection:'row', 
        backgroundColor:'white', 
        marginBottom:10, 
        borderRadius:10, 
        alignItems:'center', // Vertically align content
        elevation:2,
        height: 60, // Fixed height helps prevent jerking
    },
    // The main clickable area for DETAILS (must fill most space)
    detailArea: { 
        flex:1, 
        flexDirection:'row', 
        padding:12, 
        alignItems:'center',
        justifyContent: 'space-between',
        height: '100%', // Take full height of container
    },
    // Text container for name/meta
    textContainer: {
        flex: 1, 
        marginRight: 10,
        justifyContent: 'center',
    },
    amountContainer: {
        alignItems:'flex-end', 
        marginLeft: 10, 
    },
	deleteButton: {
        backgroundColor: '#e53e3e',
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderTopRightRadius: 10,
        borderBottomRightRadius: 10,
        height: '100%',
        justifyContent: 'center',
    },
	name: { fontWeight:'600', color:'#333', flexShrink: 1, marginRight: 10 }, // Truncate long names
	meta: { color:'gray', fontSize:12 },
    noteText: { color: '#d69e2e', fontSize: 12, fontStyle: 'italic', marginTop: 4 },
	amount: { fontWeight:'700', color:'#48bb78', fontSize: 16 },
    // Modal Styles
	modalOverlay: { flex:1, backgroundColor:'rgba(0,0,0,0.5)', justifyContent:'center', alignItems:'center' },
	modalCard: { width:'90%', maxHeight:'80%', backgroundColor:'white', borderRadius:12, padding:15 },
	modalTitle: { fontSize:18, fontWeight:'bold', marginBottom:10, color:'#333' },
	modalRow: { flexDirection:'row', justifyContent:'space-between', marginBottom:8 },
	divider: { height:1, backgroundColor:'#e0e0e0', marginVertical:10 },
    detailList: {
        backgroundColor: '#f7fafc',
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
    },
    // Delete Modal
    deleteModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.4)' },
    deleteModalCard: { width: 300, padding: 20, backgroundColor: 'white', borderRadius: 15, alignItems: 'center' },
    deleteModalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color:'#e53e3e' },
    deleteModalText: { textAlign: 'center', color: '#666', marginBottom: 20 },
    deleteModalButtons: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
    cancelBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center', marginRight: 10 },
    confirmDeleteBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center', backgroundColor: '#e53e3e' },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});