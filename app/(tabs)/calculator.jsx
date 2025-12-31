import React, { useState, useCallback } from 'react';
import { Text, View, TouchableOpacity, StyleSheet, ScrollView, Image, FlatList, Modal, Share, TextInput, Platform, ActivityIndicator } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import DateTimePicker from '@react-native-community/datetimepicker';
import BarcodeScanner from '../../src/components/BarcodeScanner';
// --- FIREBASE IMPORTS ---
import { collection, getDocs, doc, updateDoc, addDoc } from 'firebase/firestore'; 
import { db } from '../../firebaseConfig'; 
import { getAuth } from 'firebase/auth'; 


export default function PointOfSaleScreen() {
  const [inventory, setInventory] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]); 
  const [statusMsg, setStatusMsg] = useState({ text: "", color: "" });
  const [saleNote, setSaleNote] = useState("");
  const [saleDate, setSaleDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [lastSale, setLastSale] = React.useState(null);
  const [scannerVisible, setScannerVisible] = useState(false);
  
  // --- NEW SEARCH STATES ---
  const [searchText, setSearchText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false); 

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      
      // Load products from Firebase or fallback to AsyncStorage
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        const firebaseProducts = [];
        querySnapshot.forEach((doc) => {
          firebaseProducts.push({ id: doc.id, ...doc.data() });
        });
        
        if (firebaseProducts.length > 0) {
          setInventory(firebaseProducts);
          setFilteredProducts(firebaseProducts);
          await AsyncStorage.setItem('inventory', JSON.stringify(firebaseProducts));
        } else {
          const savedInv = await AsyncStorage.getItem('inventory');
          const invList = savedInv ? JSON.parse(savedInv) : [];
          setInventory(invList);
          setFilteredProducts(invList);
        }
      } catch (fbError) {
        console.log('Firebase error, using AsyncStorage:', fbError);
        const savedInv = await AsyncStorage.getItem('inventory');
        const invList = savedInv ? JSON.parse(savedInv) : [];
        setInventory(invList);
        setFilteredProducts(invList);
      }

      // Load categories
      const savedCats = await AsyncStorage.getItem('custom_categories');
      const catsList = savedCats ? JSON.parse(savedCats) : ["General"];
      setCategories(["All", ...catsList]);
    } catch (e) { console.error(e); }
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setSaleDate(selectedDate);
    }
  };

  const showStatus = (text, color) => {
    setStatusMsg({ text, color });
    setTimeout(() => setStatusMsg({ text: "", color: "" }), 2000);
  };

  const filterByCategory = (cat) => {
    setSelectedCategory(cat);
    
    let list = inventory;

    // Apply category filter
    if (cat !== "All") {
        list = inventory.filter(item => item.category === cat);
    }

    // Preserve search filter if active
    if (searchText) {
        const lowerText = searchText.toLowerCase();
        list = list.filter(p =>
            p.name.toLowerCase().includes(lowerText) ||
            p.category.toLowerCase().includes(lowerText) ||
            (p.barcode && p.barcode.includes(searchText))
        );
    }
    
    setFilteredProducts(list);
  };

  // --- NEW: SEARCH HANDLER ---
  const handleSearch = (text) => {
    setSearchText(text);
    const lowerText = text.toLowerCase();
    
    let list = inventory;
    
    // 1. Apply category filter first
    if (selectedCategory !== "All") {
        list = inventory.filter(item => item.category === selectedCategory);
    }

    // 2. Apply search filter
    if (lowerText !== '') {
        list = list.filter(p =>
            p.name.toLowerCase().includes(lowerText) ||
            p.category.toLowerCase().includes(lowerText) ||
            (p.barcode && p.barcode.includes(text))
        );
    }

    setFilteredProducts(list);
  };
  // ---------------------------


  const handleBarcodeScanned = (scannedBarcode) => {
    const product = inventory.find(item => item.barcode === scannedBarcode);
    if (product) {
      addToCart(product);
      showStatus(`Added ${product.name} to cart! ✅`, "green");
    } else {
      showStatus(`Product not found: ${scannedBarcode}`, "red");
    }
    setScannerVisible(false);
  };

  const addToCart = (product) => {
    if (product.stock <= 0) {
      showStatus("Out of Stock! ⚠️", "red");
      return;
    }
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      if (existingItem.qty >= product.stock) {
        showStatus(`Only ${product.stock} left!`, "red");
        return;
      }
      setCart(cart.map(item => item.id === product.id ? {...item, qty: item.qty + 1} : item));
    } else {
      setCart([...cart, {...product, qty: 1}]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const decreaseFromCart = (product) => {
    const item = cart.find(c => c.id === product.id);
    if (item.qty === 1) {
      removeFromCart(product.id);
    } else {
      setCart(cart.map(i => i.id === product.id ? {...i, qty: i.qty - 1} : i));
    }
  };

  const totalAmount = cart.reduce((acc, item) => acc + (item.sellPrice * item.qty), 0);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showStatus("Add items to cart!", "red");
      return;
    }
    
    setIsProcessing(true);

    const now = new Date();
    
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) {
          showStatus("Login required to process sale.", "red");
          setIsProcessing(false);
          return;
      }

      // 1. BUILD SALE RECORD
      const newSale = {
        items: cart,
        name: cart.map(i => `${i.name} (x${i.qty})`).join(', '), 
        date: saleDate.toLocaleDateString(),
        time: now.toLocaleTimeString(),
        amount: totalAmount,
        profit: cart.reduce((acc, i) => acc + ((i.sellPrice - i.buyPrice) * i.qty), 0),
        note: saleNote,
        userId: user.uid, 
        timestamp: now.toISOString() 
      };

      // 2. Save Sale History to the Cloud (Execute First)
      const saleDocRef = await addDoc(collection(db, 'sales_history'), newSale); 
      
      // 3. Prepare Cloud Updates (Stock Deduction)
      const updatePromises = cart.map(async (cartItem) => {
          const invItem = inventory.find(i => i.id === cartItem.id);
          if (invItem) {
              const docRef = doc(db, "products", invItem.id);
              const oldSold = invItem.sold || 0;
              const newStock = invItem.stock - cartItem.qty; 

              // Send update to Firebase 
              await updateDoc(docRef, {
                  stock: newStock,
                  sold: oldSold + cartItem.qty,
                  lastUpdated: new Date().toLocaleDateString(), 
              });
          }
      });

      // 4. Wait for all stock cloud updates to finish
      await Promise.all(updatePromises); 
      
      // 5. Success Feedback and Reset
      showStatus("Sale Complete! ✅", "green");
      setLastSale(newSale);
      setReceiptVisible(true);
      setCart([]); 
      setSaleNote("");
      
      // 6. Force data reload to pull the *new* stock numbers from Firebase
      loadData(); 

    } catch (e) { 
      // This catches the Firebase error if the stock update fails
      console.error("Checkout Error (Cloud Update Failed):", e);
      // Log the error to status bar to confirm the reason for failure
      showStatus(`Sale Failed. Check Internet/Permissions. Error: ${e.code || e.message}`, "red");
    } finally {
      setIsProcessing(false);
    }
  };

  const renderProductItem = ({ item }) => {
    const cartItem = cart.find(c => c.id === item.id);
    const isLocalImage = item.image && item.image.startsWith('file:///');

    return (
      <TouchableOpacity 
        style={[styles.productCard, item.stock === 0 ? {opacity: 0.5} : null]} 
        onPress={() => addToCart(item)}
        disabled={item.stock === 0}
      >
        {item.image ? (
          <Image 
            source={{ uri: item.image.startsWith('http') ? item.image : (item.image.startsWith('data:') ? item.image : `data:image/jpeg;base64,${item.image}`) }} 
            style={styles.prodImage} 
          />
        ) : (
          <View style={[styles.prodImage, {backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center'}]}>
            <FontAwesome name="image" size={30} color="gray" />
          </View>
        )}
        <View style={{padding: 10}}>
          <Text numberOfLines={1} style={styles.prodName}>{item.name}</Text>
          <Text style={{color: item.stock > 0 ? 'gray' : 'red', fontSize: 12}}>
              {item.stock > 0 ? `${item.stock} left` : "Out of Stock"}
          </Text>
          {cartItem ? (
            <View style={styles.counterRow}>
                <TouchableOpacity style={styles.counterBtnMinus} onPress={() => decreaseFromCart(item)}>
                   <FontAwesome name="minus" size={12} color="white" />
                </TouchableOpacity>
                <Text style={styles.counterValue}>{cartItem.qty}</Text>
                <TouchableOpacity style={styles.counterBtnPlus} onPress={() => addToCart(item)}>
                   <FontAwesome name="plus" size={12} color="white" />
                </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.price}>₦{item.sellPrice.toLocaleString()}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const shareReceipt = () => {
    if (!lastSale) return;
    let message = `🧾 *SALES RECEIPT*\n`;
    message += `Date: ${lastSale.date} • ${lastSale.time}\n`;
    message += `--------------------------------\n`;
    lastSale.items.forEach(item => {
      message += `${item.name} (x${item.qty}) - ₦${(item.sellPrice * item.qty).toLocaleString()}\n`;
    });
    message += `--------------------------------\n`;
    message += `*TOTAL PAID: ₦${lastSale.amount.toLocaleString()}*\n`;
    if (lastSale.note) message += `Note: ${lastSale.note}\n`;
    message += `--------------------------------\n`;
    message += `Thank thank you for your patronage! 🙏`;
    try { Share.share({ message: message }); } catch (error) { alert(error.message); }
  };

  return (
    <View style={styles.container}>
      <View style={styles.cartHeader}>
        <View>
          <Text style={{color:'white', fontSize: 12}}>Total Due:</Text>
          <Text style={styles.totalText}>₦{totalAmount.toLocaleString()}</Text>
        </View>
        
        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.datePickerBtn}>
           <FontAwesome name="calendar" size={16} color="white" style={{marginRight: 5}} />
           <Text style={{color:'white', fontSize: 12}}>
           {saleDate.toDateString() === new Date().toDateString() ? "Today" : saleDate.toLocaleDateString()}
           </Text>
           <FontAwesome name="caret-down" size={12} color="white" style={{marginLeft: 5}} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.scanBtn}
          onPress={() => setScannerVisible(true)}
        >
          <FontAwesome name="barcode" size={16} color="white" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.payBtn, { opacity: cart.length > 0 && !isProcessing ? 1 : 0.5 }]} 
          onPress={handleCheckout}
          disabled={cart.length === 0 || isProcessing}
        >
          {isProcessing ? <ActivityIndicator color="white" /> : <Text style={styles.payText}>PAY</Text>}
        </TouchableOpacity>
      </View>

      {/* --- SEARCH BAR --- */}
      <View style={styles.searchContainer}>
        <FontAwesome name="search" size={16} color="#999" />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search products..." 
          placeholderTextColor="#ccc"
          value={searchText}
          onChangeText={handleSearch}
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <FontAwesome name="times-circle" size={18} color="#999" />
          </TouchableOpacity>
        )}
      </View>
      {/* -------------------- */}


      {showDatePicker && (
        <DateTimePicker
          value={saleDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      {statusMsg.text !== "" && (
        <View style={[styles.statusBar, { backgroundColor: statusMsg.color === 'red' ? '#c53030' : '#2f855a' }]}>
          <Text style={{color: 'white', fontWeight: 'bold'}}>{statusMsg.text}</Text>
        </View>
      )}

      <View style={{height: 50}}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {categories.map((cat) => (
            <TouchableOpacity 
              key={cat} 
              style={[styles.catBtn, selectedCategory === cat ? styles.catBtnActive : null]}
              onPress={() => filterByCategory(cat)}
            >
              <Text style={[styles.catText, selectedCategory === cat ? styles.catTextActive : null]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredProducts}
        numColumns={2} 
        keyExtractor={item => item.id}
        contentContainerStyle={{paddingBottom: 150}}
        renderItem={renderProductItem}
      />

      {cart.length > 0 && (
        <View style={styles.cartFooter}>
          <View style={styles.noteContainer}>
             <FontAwesome name="pencil" size={16} color="gray" style={{marginRight: 10}} />
             <TextInput 
               style={{flex: 1}} 
               placeholder="Add note..." 
               value={saleNote}
               onChangeText={setSaleNote}
             />
          </View>
          <Text style={{fontWeight:'bold', marginBottom: 5}}>Cart Items:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {cart.map((item) => (
              <TouchableOpacity key={item.id} onPress={() => removeFromCart(item.id)} style={styles.cartChip}>
                <FontAwesome name="times" size={14} color="white" style={{marginRight: 8}} />
                <Text style={{color:'white', fontWeight:'bold'}}>{item.name} x{item.qty}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <Modal animationType="slide" transparent={true} visible={receiptVisible} onRequestClose={() => setReceiptVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.receiptCard}>
            <View style={{alignItems:'center', marginBottom: 20}}>
                <View style={{backgroundColor: 'green', borderRadius: 50, padding: 10, marginBottom: 10}}>
                    <FontAwesome name="check" size={30} color="white" />
                </View>
                <Text style={{fontSize: 22, fontWeight: 'bold'}}>Sale Successful!</Text>
                <Text style={{color: 'gray'}}>Date: {saleDate.toLocaleDateString()}</Text>
            </View>
            <ScrollView style={{maxHeight: 200, width: '100%'}}>
                {lastSale?.items.map((item, index) => (
                    <View key={index} style={{flexDirection:'row', justifyContent:'space-between', marginBottom: 10}}>
                        <Text style={{fontSize: 16}}>{item.name} <Text style={{color:'gray'}}>x{item.qty}</Text></Text>
                        <Text style={{fontWeight:'bold'}}>₦{(item.sellPrice * item.qty).toLocaleString()}</Text>
                    </View>
                ))}
            </ScrollView>
            <View style={styles.divider} />
            <View style={{flexDirection:'row', justifyContent:'space-between', width: '100%', marginBottom: 20}}>
                <Text style={{fontSize: 18, fontWeight: 'bold'}}>TOTAL PAID</Text>
                <Text style={{fontSize: 20, fontWeight: 'bold', color: 'green'}}>₦{lastSale?.amount.toLocaleString()}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={shareReceipt}>
                <FontAwesome name="whatsapp" size={20} color="white" style={{marginRight: 10}} />
                <Text style={{color:'white', fontWeight:'bold', fontSize: 16}}>Share Receipt</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setReceiptVisible(false)}>
                <Text style={{color:'#2d3748', fontWeight:'bold', fontSize: 16}}>Close & New Sale</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <BarcodeScanner
        visible={scannerVisible}
        onBarcodeScanned={handleBarcodeScanned}
        onClose={() => setScannerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  cartHeader: { backgroundColor: '#2d3748', padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 5 },
  totalText: { fontSize: 20, fontWeight: 'bold', color: '#48bb78' },
  datePickerBtn: { backgroundColor: 'rgba(255,255,255,0.2)', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  scanBtn: { backgroundColor: '#007bff', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  payBtn: { backgroundColor: '#48bb78', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 25 },
  payText: { color: 'white', fontWeight: 'bold' },
  statusBar: { width: '100%', padding: 10, alignItems: 'center', justifyContent: 'center' },
  // NEW SEARCH STYLES
  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: 'white', 
    margin: 15, 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    borderRadius: 25, 
    elevation: 2 
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16 },
  // END NEW SEARCH STYLES
  catScroll: { paddingHorizontal: 10, marginTop: 10 },
  catBtn: { paddingHorizontal: 20, paddingVertical: 8, marginRight: 10, backgroundColor: 'white', borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0' },
  catBtnActive: { backgroundColor: '#3182ce', borderColor: '#3182ce' },
  catText: { color: '#4a5568' },
  catTextActive: { color: 'white', fontWeight: 'bold' },
  productCard: { flex: 1, margin: 10, backgroundColor: 'white', borderRadius: 15, elevation: 2, overflow: 'hidden' },
  prodImage: { width: '100%', height: 120 },
  prodName: { fontWeight: 'bold', fontSize: 16, color: '#2d3748' },
  price: { color: '#3182ce', fontWeight: 'bold', fontSize: 16, marginTop: 5 },
  counterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5, backgroundColor: '#f7fafc', borderRadius: 8, padding: 2 },
  counterBtnMinus: { backgroundColor: '#fc8181', width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  counterBtnPlus: { backgroundColor: '#68d391', width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  counterValue: { fontSize: 16, fontWeight: 'bold', color: '#2d3748' },
  qtyBadge: { position: 'absolute', top: 10, right: 10, backgroundColor: 'red', width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  cartFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#2d3748', padding: 15, maxHeight: 120 },
  cartChip: { flexDirection: 'row', backgroundColor: '#718096', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginRight: 10, alignItems: 'center' },
  noteContainer: { flexDirection: 'row', backgroundColor: 'white', borderRadius: 8, paddingHorizontal: 10, marginBottom: 10, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  receiptCard: { width: '85%', backgroundColor: 'white', borderRadius: 20, padding: 25, alignItems: 'center', elevation: 10 },
  divider: { height: 1, backgroundColor: '#e2e8f0', width: '100%', marginVertical: 15 },
  shareBtn: { flexDirection:'row', backgroundColor: '#25D366', width: '100%', paddingVertical: 15, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  closeBtn: { paddingVertical: 12, paddingHorizontal: 30 }
});