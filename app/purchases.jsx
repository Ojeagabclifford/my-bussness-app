import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, ActivityIndicator, ScrollView } from 'react-native';
import { addDoc, collection, getDocs, writeBatch, doc, increment } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { getAuth } from 'firebase/auth';
import * as ImagePicker from 'expo-image-picker';
import { uploadFileUri } from '../src/utils/storageUpload';
import { showToast } from './components/ToastService';
import FormWrapper from '../src/components/FormWrapper';

export default function PurchasesScreen() {
  const [supplier, setSupplier] = useState('');
  const [invoiceUri, setInvoiceUri] = useState(null);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [itemQty, setItemQty] = useState('1');
  const [itemCost, setItemCost] = useState('');
  const [lineItems, setLineItems] = useState([]);
  const [total, setTotal] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);

  useEffect(() => { loadProducts(); }, []);

  const pickInvoice = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false });
    if (!res.canceled) setInvoiceUri(res.assets[0].uri);
  };

  const loadProducts = async () => {
    setLoadingProducts(true);
    try {
      const snap = await getDocs(collection(db, 'products'));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setProducts(list);
    } catch (e) { console.error('Failed to load products:', e); }
    finally { setLoadingProducts(false); }
  };

  const addLineItem = () => {
    if (!selectedProduct) return Alert.alert('Choose product');
    const qty = parseInt(itemQty) || 0;
    if (qty <= 0) return Alert.alert('Enter valid qty');
    const prod = products.find(p=>p.id===selectedProduct);
    if (!prod) return Alert.alert('Invalid product');
    const cost = parseFloat(itemCost) || prod.buyPrice || 0;
    const existing = lineItems.find(li => li.productId === selectedProduct);
    let updated;
    if (existing) {
      updated = lineItems.map(li => li.productId === selectedProduct ? { ...li, qty: li.qty + qty, costPrice: cost } : li);
    } else {
      updated = [...lineItems, { productId: selectedProduct, name: prod.name, qty, costPrice: cost }];
    }
    setLineItems(updated);
    setItemQty('1'); setItemCost(''); setSelectedProduct(null);
    recalcTotal(updated);
  };

  const removeLineItem = (productId) => {
    const updated = lineItems.filter(li => li.productId !== productId);
    setLineItems(updated);
    recalcTotal(updated);
  };

  const recalcTotal = (itemsList) => {
    const s = itemsList.reduce((acc, it) => acc + (it.qty * (it.costPrice || 0)), 0);
    setTotal(String(s.toFixed(2)));
  };

  const save = async () => {
    if (!supplier || !lineItems || lineItems.length === 0 || !total) return Alert.alert('Error','Please fill supplier, total and add at least one item');
    const auth = getAuth(); if (!auth.currentUser) return Alert.alert('Error','Login required');
    setSaving(true);
    let invoiceUrl = null;
    if (invoiceUri) {
      try { invoiceUrl = await uploadFileUri(invoiceUri, 'invoices'); } catch (e) { console.error('Invoice upload failed', e); }
    }

    const payload = { supplier, items: lineItems, total: parseFloat(total), date: new Date().toLocaleDateString(), userId: auth.currentUser.uid, invoiceUrl };

    try {
      const batch = writeBatch(db);
      const purchaseRef = doc(collection(db, 'purchases'));
      batch.set(purchaseRef, payload);

      lineItems.forEach(li => {
        const prodRef = doc(db, 'products', li.productId);
        batch.update(prodRef, { stock: increment(li.qty), buyPrice: li.costPrice || undefined });
      });

      await batch.commit();
      showToast('Purchase recorded and inventory updated');
      setSupplier(''); setTotal(''); setInvoiceUri(null); setLineItems([]);
      loadProducts();
    } catch (e) { console.error(e); Alert.alert('Error','Failed to save purchase'); }
    finally { setSaving(false); }
  };

  return (
    <FormWrapper style={styles.container} contentStyle={{ padding: 20 }}>
      <Text style={styles.title}>Record Purchase</Text>

      <TouchableOpacity style={[styles.input, { justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 10 }]} onPress={pickInvoice}>
        {invoiceUri && <Image source={{ uri: invoiceUri }} style={{ width: 40, height: 40, borderRadius: 4 }} />}
        <Text style={{ color: invoiceUri ? '#111' : '#888' }}>{invoiceUri ? 'Invoice Attached' : 'Attach Invoice (Optional)'}</Text>
      </TouchableOpacity>

      <Text style={{ marginTop: 12, fontWeight: '600' }}>Add Items to Purchase</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Product</Text>
          <View style={{ borderWidth: 1, borderColor: '#eee', borderRadius: 8, backgroundColor: '#fff', maxHeight: 160 }}>
            {loadingProducts ? <ActivityIndicator style={{ padding: 12 }} /> : (
              products.length === 0 ? <Text style={{ padding: 10, color: '#aaa' }}>No products</Text> : (
                products.slice(0,10).map(p => (
                  <TouchableOpacity key={p.id} onPress={() => setSelectedProduct(p.id)} style={{ padding: 10, borderBottomColor: '#f0f0f0', borderBottomWidth: 1, backgroundColor: selectedProduct===p.id ? '#e6f7ff' : 'transparent' }}>
                    <Text>{p.name} ({p.stock})</Text>
                  </TouchableOpacity>
                ))
              )
            )}
          </View>
        </View>

        <View style={{ width: 80 }}>
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Qty</Text>
          <TextInput style={[styles.input, { padding: 8 }]} keyboardType='numeric' value={itemQty} onChangeText={setItemQty} />
        </View>

        <View style={{ width: 110 }}>
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Cost</Text>
          <TextInput style={[styles.input, { padding: 8 }]} keyboardType='numeric' value={itemCost} onChangeText={setItemCost} placeholder="0.00" />
        </View>
      </View>

      <TouchableOpacity onPress={addLineItem} style={{ backgroundColor: '#48bb78', padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 8 }}>
        <Text style={{ color: 'white', fontWeight: 'bold' }}>+ Add Item</Text>
      </TouchableOpacity>

      {lineItems.length > 0 && (
        <View style={{ marginTop: 12 }}>
          {lineItems.map(li => (
            <View key={li.productId} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 8, backgroundColor: '#fff', borderRadius: 8, marginBottom: 8 }}>
              <View>
                <Text style={{ fontWeight: '600' }}>{li.name}</Text>
                <Text style={{ color: '#666' }}>Qty: {li.qty} • Cost: ₦{li.costPrice}</Text>
              </View>
              <TouchableOpacity onPress={() => removeLineItem(li.productId)}>
                <Text style={{ color: 'red' }}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <TextInput style={styles.input} placeholder="Total Cost" keyboardType="numeric" value={total} onChangeText={setTotal} />
      <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}><Text style={styles.btnText}>{saving ? 'Saving...' : 'Save Purchase'}</Text></TouchableOpacity>
    </FormWrapper>
  );
}

const styles = StyleSheet.create({ container:{flex:1,backgroundColor:'#f8f9fa'}, title:{fontSize:20,fontWeight:'bold',marginBottom:15}, input:{backgroundColor:'#fff',padding:12,borderRadius:8,marginBottom:10,borderWidth:1,borderColor:'#eee'}, btn:{backgroundColor:'#2b6cb0',padding:12,alignItems:'center',borderRadius:8,marginTop:10}, btnText:{color:'white',fontWeight:'bold'} });
