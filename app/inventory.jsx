import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert, ScrollView } from 'react-native';
import FormWrapper from '../src/components/FormWrapper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker'; 
import { collection, addDoc, doc, getDoc, updateDoc } from 'firebase/firestore'; 
import { db, auth } from '../firebaseConfig';
import BarcodeScanner from '../src/components/BarcodeScanner'; 
import { optimizeImage, imageUriToBase64, validateImageSize } from '../src/utils/imageUpload';

export default function InventoryScreen() {
  const router = useRouter();
  const { editId } = useLocalSearchParams(); 
  
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stockInput, setStockInput] = useState(''); 
  const [currentStock, setCurrentStock] = useState(0); 
  const [currentSold, setCurrentSold] = useState(0); 
  const [description, setDescription] = useState('');
  const [stockWarning, setStockWarning] = useState('5');
  const [sku, setSku] = useState('');
  
  const [selectedCategory, setSelectedCategory] = useState("General"); 
  const [imageUri, setImageUri] = useState(null);
  const [editingId, setEditingId] = useState(null); 
  
  const [categoriesList, setCategoriesList] = useState([]);
  const [statusMsg, setStatusMsg] = useState({ text: "", color: "" });
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [stockDate, setStockDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadCats(); 
      if (editId) {
        loadProductFromCloud(editId);
      } else {
        resetForm();
      }
    }, [editId])
  );

  const resetForm = () => {
    setName(''); setBarcode(''); setBuyPrice(''); setSellPrice(''); 
    setStockInput(''); setCurrentStock(0); setCurrentSold(0);
    setDescription(''); setStockWarning('5'); setSku('');
    setImageUri(null); setEditingId(null);
    setStockDate(new Date());
    if (categoriesList.length > 0) setSelectedCategory(categoriesList[0]);
  };

  const loadCats = async () => {
    try {
      const savedCats = await AsyncStorage.getItem('custom_categories');
      if (savedCats) {
        const cats = JSON.parse(savedCats);
        setCategoriesList(cats);
        if (!editingId && cats.length > 0) setSelectedCategory(cats[0]);
      } else {
        setCategoriesList(["General", "Chargers", "Cables"]); 
        if (!editingId) setSelectedCategory("General");
      }
    } catch (e) { console.error(e); }
  };

  const loadProductFromCloud = async (id) => {
    setLoading(true);
    try {
      const docRef = doc(db, "products", id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const item = docSnap.data();
        setName(item.name);
        setBarcode(item.barcode || '');
        setBuyPrice(String(item.buyPrice));
        setSellPrice(String(item.sellPrice));
        setCurrentStock(item.stock || 0); 
        setCurrentSold(item.sold || 0); 
        setDescription(item.description || '');
        setStockWarning(String(item.stockWarning || 5));
        setSku(item.sku || '');
        setStockInput(''); 
        setSelectedCategory(item.category || "General");
        setImageUri(item.image);
        setEditingId(id);
      }
    } catch (e) { console.error("Error loading:", e); }
    finally { setLoading(false); }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setUploadingImage(true);
      try {
        const optimized = await optimizeImage(result.assets[0].uri, 800, 800, 0.7);
        // Store a data URI so downstream code treats it as base64 data
        setImageUri(`data:image/jpeg;base64,${optimized.base64}`);
        setStatusMsg({ text: `Image optimized: ${optimized.sizeInMB.toFixed(2)}MB ✓`, color: 'blue' });
        setTimeout(() => setStatusMsg({ text: "", color: "" }), 2000);
      } catch (error) {
        setStatusMsg({ text: `Image error: ${error.message}`, color: "red" });
      } finally {
        setUploadingImage(false);
      }
    }
  };

  const handleBarcodeScanned = (scannedBarcode) => {
    setBarcode(scannedBarcode);
    setScannerVisible(false);
  };

  const saveProduct = async () => {
    setStatusMsg({ text: "", color: "" });
    
    // --- 1. CHECK LOGIN ---
    const currentUser = auth.currentUser;
    if (!currentUser) {
        setStatusMsg({ text: "Error: You are not logged in!", color: "red" });
        return;
    }

    if (!name || !buyPrice || !sellPrice) {
      setStatusMsg({ text: "Please fill Name and Prices ⚠️", color: "red" });
      return;
    }

    const addedStock = parseInt(stockInput) || 0;
    const finalStock = editingId ? (currentStock + addedStock) : addedStock;

    setLoading(true);
    try {
      let imageUrl = imageUri;

      // Normalize image input to a data URI (base64) or leave as http URL
      if (imageUri) {
        // If it's already an http URL, leave it
        if (imageUri.startsWith('http')) {
          imageUrl = imageUri;
        } else if (imageUri.startsWith('data:')) {
          imageUrl = imageUri; // data URI already
        } else if (/^[A-Za-z0-9+/=\s]+$/.test(imageUri) && imageUri.length > 100) {
          // raw base64 string (no data: prefix)
          imageUrl = `data:image/jpeg;base64,${imageUri}`;
        } else {
          // assume it's a local file URI; convert to base64
          setStatusMsg({ text: 'Processing image...', color: 'blue' });
          const base64 = await imageUriToBase64(imageUri);
          imageUrl = base64;
        }
      }

      // --- 2. ADD OWNER ID AND IMAGE URL ---
      const productData = {
        ownerId: currentUser.uid,
        ownerEmail: currentUser.email,
        name: name,
        barcode: barcode,
        sku: sku,
        category: selectedCategory, 
        description: description,
        stockWarning: parseInt(stockWarning) || 5,
        image: imageUrl,
        buyPrice: parseFloat(buyPrice),
        sellPrice: parseFloat(sellPrice),
        stock: finalStock,
        sold: editingId ? currentSold : 0,
        lastUpdated: stockDate.toLocaleDateString(),
        createdAt: new Date().toISOString()
      };

      if (editingId) {
        const docRef = doc(db, "products", editingId);
        await updateDoc(docRef, productData);
        setStatusMsg({ text: "Updated in Cloud! ☁️", color: "green" });
        setTimeout(() => { router.push('/products'); }, 1000);
      } else {
        await addDoc(collection(db, "products"), productData);
        setStatusMsg({ text: "Added to Cloud! ☁️", color: "green" });
        resetForm();
        setTimeout(() => setStatusMsg({ text: "", color: "" }), 3000);
      }
    } catch (e) { 
      console.error('Save error:', e);
      console.error('Error code:', e.code);
      console.error('Error message:', e.message);
      setStatusMsg({ text: `Error: ${e.message || 'Failed to save'}`, color: "red" });
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) setStockDate(selectedDate);
  };

  return (
    <FormWrapper style={styles.container} contentStyle={{ paddingBottom: 50 }}>
      <Text style={styles.title}>{editingId ? "Edit (Cloud) ☁️" : "Add (Cloud) ☁️"}</Text>

      <TouchableOpacity onPress={pickImage} style={styles.imagePicker}>
        {uploadingImage && <ActivityIndicator color="blue" size="large" />}
        {!uploadingImage && imageUri ? (
          <Image 
            source={{ uri: imageUri.startsWith('http') ? imageUri : (imageUri.startsWith('data:') ? imageUri : `data:image/jpeg;base64,${imageUri}`) }} 
            style={{ width: '100%', height: '100%', borderRadius: 10 }} 
          />
        ) : (
          !uploadingImage && (
            <View style={{alignItems: 'center'}}>
              <FontAwesome name="camera" size={24} color="gray" />
              <Text style={{color: 'gray'}}>Add Photo</Text>
            </View>
          )
        )}
      </TouchableOpacity>

      <Text style={styles.label}>Product Name:</Text>
      <TextInput style={styles.input} placeholder="e.g. iPhone Charger" value={name} onChangeText={setName} />

      <Text style={styles.label}>Category:</Text>
      {categoriesList.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 10}}>
          {categoriesList.map((cat) => (
            <TouchableOpacity 
              key={cat} 
              style={[styles.catButton, selectedCategory === cat ? styles.catButtonActive : null]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.catText, selectedCategory === cat ? styles.catTextActive : null]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
         <Text style={{color:'gray', fontStyle:'italic'}}>No categories found.</Text>
      )}

      <Text style={styles.label}>Barcode:</Text>
      <View style={styles.barcodeRow}>
        <TextInput 
          style={[styles.input, {flex: 1, marginRight: 10}]} 
          placeholder="Scan or type..." 
          value={barcode} 
          onChangeText={setBarcode} 
        />
        <TouchableOpacity 
          style={styles.scanButton}
          onPress={() => setScannerVisible(true)}
        >
          <FontAwesome name="barcode" size={20} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.row}>
        <View style={{flex: 1, marginRight: 5}}>
          <Text style={styles.label}>SKU:</Text>
          <TextInput style={styles.input} placeholder="SKU" value={sku} onChangeText={setSku} />
        </View>
        <View style={{flex: 1, marginLeft: 5}}>
          <Text style={styles.label}>Quick View:</Text>
          <TextInput style={styles.input} placeholder="Category" value={selectedCategory} editable={false} />
        </View>
      </View>

      <Text style={styles.label}>Description:</Text>
      <TextInput 
        style={[styles.input, {minHeight: 80, textAlignVertical: 'top'}]} 
        placeholder="Add product details, features, etc." 
        value={description} 
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
      />

      <View style={styles.row}>
        <View style={{flex: 1, marginRight: 5}}>
          <Text style={styles.label}>Buy Price:</Text>
          <TextInput style={styles.input} placeholder="0" keyboardType="numeric" value={buyPrice} onChangeText={setBuyPrice} />
        </View>
        <View style={{flex: 1, marginLeft: 5}}>
            <Text style={styles.label}>Sell Price:</Text>
            <TextInput style={styles.input} placeholder="0" keyboardType="numeric" value={sellPrice} onChangeText={setSellPrice} />
        </View>
      </View>

      <View style={{marginTop: 15, padding: 15, backgroundColor: 'white', borderRadius: 10, borderWidth: 1, borderColor: '#bbeebe'}}>
        {editingId && (
          <View style={{flexDirection:'row', justifyContent:'space-between', marginBottom: 10}}>
             <Text style={{fontSize: 16, color: 'gray'}}>Cloud Stock:</Text>
             <Text style={{fontSize: 18, fontWeight: 'bold', color: '#333'}}>{currentStock}</Text>
          </View>
        )}
        <Text style={[styles.label, {marginTop:0}]}>{editingId ? "Add More Stock (+):" : "Initial Stock Quantity:"}</Text>
        <TextInput 
          style={[styles.input, {borderColor: 'green', borderWidth: 1}]} 
          placeholder="0" 
          keyboardType="numeric" 
          value={stockInput} 
          onChangeText={setStockInput} 
        />
        
        <Text style={[styles.label, {marginTop: 10}]}>Stock Warning Level:</Text>
        <TextInput 
          style={[styles.input, {borderColor: 'orange', borderWidth: 1}]} 
          placeholder="5" 
          keyboardType="numeric" 
          value={stockWarning} 
          onChangeText={setStockWarning} 
        />
        <Text style={{fontSize: 11, color: 'gray', marginTop: 5}}>Alert when stock falls below this number</Text>

        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={{marginTop: 10, flexDirection:'row', alignItems:'center'}}>
           <FontAwesome name="calendar" size={16} color="gray" />
           <Text style={{marginLeft: 5, color:'gray'}}>Date: {stockDate.toLocaleDateString()}</Text>
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker value={stockDate} mode="date" display="default" onChange={onDateChange} />
      )}

      {statusMsg.text !== "" && (
        <View style={{padding: 10, marginTop: 10, alignItems: 'center', backgroundColor: statusMsg.color === 'red' ? '#fff5f5' : '#f0fff4', borderRadius: 8}}>
          <Text style={{color: statusMsg.color, fontWeight: 'bold'}}>{statusMsg.text}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: editingId ? 'orange' : '#2b6cb0', opacity: loading ? 0.7 : 1 }]}
        onPress={saveProduct}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.btnText}>{editingId ? "Save Changes" : "Add to Cloud"}</Text>
        )}
      </TouchableOpacity>

      <BarcodeScanner
        visible={scannerVisible}
        onBarcodeScanned={handleBarcodeScanned}
        onClose={() => setScannerVisible(false)}
      />
    </FormWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#333' },
  label: { fontWeight: '600', marginBottom: 5, marginTop: 5 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 8, backgroundColor: '#fff' },
  barcodeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  scanButton: { backgroundColor: '#007bff', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  imagePicker: { width: 100, height: 100, backgroundColor: '#e2e8f0', borderRadius: 10, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 10 },
  catButton: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, backgroundColor: '#e2e8f0', marginRight: 10 },
  catButtonActive: { backgroundColor: '#2b6cb0' },
  catText: { color: '#333' },
  catTextActive: { color: 'white', fontWeight: 'bold' },
  addButton: { padding: 15, borderRadius: 8, marginTop: 15, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold' },
});