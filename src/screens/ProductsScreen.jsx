import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, Image, Modal, ActivityIndicator, Alert, ScrollView, Share, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
// import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore'; // Added deleteDoc and doc for future Firebase delete if needed
import { db } from '../../firebaseConfig';
// import { auth } from '../../firebaseConfig';
export default function ProductsScreen() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [isDark, setIsDark] = useState(false);
  
  // --- NEW SEARCH STATES ---
  const [searchText, setSearchText] = useState('');
  const [filteredProducts, setFilteredProducts] = useState([]);
  
  const STORE_LINK = "https://cliffordshop.netlify.app"; 
  const OWNER_UID = "Ns76CVSMhxV14fg7fLqHNekBbo63"; // Placeholder UID for link generation

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [])
  );

  const loadProducts = async () => {
    setLoading(true);
    try {
      const savedTheme = await AsyncStorage.getItem('appTheme');
      setIsDark(savedTheme === 'true');

      // LOAD FROM FIREBASE FIRESTORE
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        const firebaseProducts = [];
        querySnapshot.forEach((doc) => {
          firebaseProducts.push({
            id: doc.id,
            ...doc.data(),
          });
        });
        
        if (firebaseProducts.length > 0) {
          setProducts(firebaseProducts);
          setFilteredProducts(firebaseProducts); // Initialize filtered list
        } else {
          // Fallback to AsyncStorage if Firebase is empty
          const savedInv = await AsyncStorage.getItem('inventory'); 
          const list = savedInv ? JSON.parse(savedInv) : [];
          setProducts(list);
          setFilteredProducts(list);
        }
      } catch (fbError) {
        console.warn("Firebase error, falling back to AsyncStorage:", fbError);
        const savedInv = await AsyncStorage.getItem('inventory'); 
        const list = savedInv ? JSON.parse(savedInv) : [];
        setProducts(list);
        setFilteredProducts(list);
      }
    } catch (e) { 
      console.error('Error fetching products:', e); 
    } finally {
      setLoading(false);
    }
  };

  // --- NEW: SEARCH HANDLER ---
  const handleSearch = (text) => {
    setSearchText(text);
    const lowerText = text.toLowerCase();
    
    if (lowerText === '') {
      setFilteredProducts(products);
    } else {
      const result = products.filter(p =>
        p.name.toLowerCase().includes(lowerText) ||
        p.category.toLowerCase().includes(lowerText) ||
        (p.barcode && p.barcode.includes(text)) // Allow searching by barcode number
      );
      setFilteredProducts(result);
    }
  };


  const deleteProduct = (productId) => {
    setSelectedProduct(products.find(p => p.id === productId));
    setDeleteModalVisible(true);
  };

  const performDelete = async () => {
    if (!selectedProduct) return;
    const productId = selectedProduct.id;

    try {
      await deleteDoc(doc(db, 'products', productId));
      
      // Update local state and filtered list
      const updatedList = products.filter(p => p.id !== productId);
      setProducts(updatedList);
      setFilteredProducts(updatedList); // Update search results too
      
      setDetailModalVisible(false);
      setDeleteModalVisible(false);
      setSelectedProduct(null);
      Alert.alert('Success', 'Product deleted from cloud!');
      await AsyncStorage.setItem('inventory', JSON.stringify(updatedList));

    } catch (e) {
      Alert.alert('Error', 'Failed to delete product from cloud.');
    }
  };

  const handleEdit = (product) => {
    if (!product) return;

    setDetailModalVisible(false); 
    router.push({
      pathname: '/inventory',
      params: { editId: product.id } 
    });
  };
  
  const handleBack = () => {
    setDetailModalVisible(false);
  };

  const handleShareProduct = async (product) => {
    let message = `🛍️ Product: *${product.name}*\n`;
    message += `💰 Price: ₦${product.sellPrice.toLocaleString()}\n`;
    message += `📦 In Stock: ${product.stock}\n`;
    message += `\n--- Store Link ---\n`;
    message += `${STORE_LINK}/product_detail.html?pid=${product.id}`;

    try {
      await Share.share({
        message: message,
        title: product.name,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share product.');
    }
  };


  const renderProductItem = ({ item }) => {
    const isLocalImage = item.image && item.image.startsWith('file:///');
    const imageSource = isLocalImage ? { uri: item.image } : (item.image ? { uri: item.image } : null);

    return (
      <TouchableOpacity
        style={[styles.productCard, {backgroundColor: isDark ? '#2d3748' : 'white'}]}
        onPress={() => {
          setSelectedProduct(item);
          setDetailModalVisible(true);
        }}
      >
       

        {imageSource ? (
          <Image source={imageSource} style={styles.productImage} resizeMode="cover" />
        ) : (
          <View style={[styles.productImage, {backgroundColor: isLocalImage ? '#f7fafc' : '#eee', justifyContent: 'center', alignItems: 'center'}]}>
            <FontAwesome name="mobile" size={40} color="gray" />
          </View>
        )}
        
        {/* --- EDIT BUTTON OVERLAY --- */}
        <View style={styles.editButtonOverlay}>
            <TouchableOpacity 
              style={styles.editIconBtn}
              onPress={(e) => {
                  e.stopPropagation(); // Prevents opening the modal when editing
                  handleEdit(item); 
              }}
            >
              <FontAwesome name="pencil" size={16} color="white" />
            </TouchableOpacity>
        </View>

        <View style={styles.productInfo}>
          
          <Text style={[styles.productName, {color: isDark ? 'white' : '#333'}]} numberOfLines={2}>{item.name}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.sellPrice}>₦{item.sellPrice?.toLocaleString() || 0}</Text>
          </View>
          <Text style={[styles.stock, { color: isDark ? '#cbd5e0' : '#999' }]}>Stock: {item.stock || 0} | Sold: {item.sold || 0}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2b6cb0" />
      </View>
    );
  }

  const bgColor = isDark ? '#1a202c' : '#f8f9fa';
  const textColor = isDark ? 'white' : '#333';
  const modalBg = isDark ? '#2d3748' : 'white';
  const secondaryText = isDark ? '#cbd5e0' : '#666';

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={[styles.header, { backgroundColor: modalBg, borderColor: isDark ? '#4a5568' : '#eee' }]}>
        <Text style={[styles.title, { color: textColor }]}>Inventory</Text>
        <Text style={[styles.count, { color: secondaryText }]}>{products.length} items</Text>
      </View>

      {/* --- SEARCH BAR --- */}
      <View style={[styles.searchContainer, {backgroundColor: modalBg, borderColor: isDark ? '#4a5568' : '#ddd'}]}>
        <FontAwesome name="search" size={18} color={secondaryText} />
        <TextInput 
          style={[styles.searchInput, { color: textColor }]} 
          placeholder="Search name, category, or barcode..." 
          placeholderTextColor={secondaryText}
          value={searchText}
          onChangeText={handleSearch}
        />
        {searchText.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
                <FontAwesome name="times-circle" size={18} color={secondaryText} />
            </TouchableOpacity>
        )}
      </View>
      {/* -------------------- */}


      {filteredProducts.length === 0 && products.length > 0 && !searchText ? (
        <View style={styles.emptyContainer}>
          <FontAwesome name="inbox" size={48} color="#ddd" />
          <Text style={[styles.emptyText, { color: secondaryText }]}>No products found in filter.</Text>
        </View>
      ) : filteredProducts.length === 0 && products.length === 0 ? (
        <View style={styles.emptyContainer}>
            <FontAwesome name="box" size={48} color="#ddd" />
            <Text style={[styles.emptyText, { color: secondaryText }]}>No products yet. Add stock!</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts} // Render filtered products
          keyExtractor={(item) => item.id}
          renderItem={renderProductItem}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* DETAIL MODAL */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={detailModalVisible}
        onRequestClose={handleBack} 
      >
        <View style={[styles.modalHeader, { backgroundColor: modalBg }]}>
          <TouchableOpacity onPress={handleBack}>
            <FontAwesome name="chevron-left" size={24} color="#2b6cb0" />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: textColor }]}>Product Details</Text>
          <TouchableOpacity onPress={() => deleteProduct(selectedProduct?.id)}>
            <FontAwesome name="trash" size={20} color="#e53e3e" />
          </TouchableOpacity>
        </View>

        {selectedProduct && (
          <ScrollView style={[styles.modalContent, { backgroundColor: bgColor }]} contentContainerStyle={{ paddingBottom: 30 }}>
            {/* IMAGE */}
            {selectedProduct.image && (
              <Image
                source={{ uri: selectedProduct.image.startsWith('http') ? selectedProduct.image : (selectedProduct.image.startsWith('data:') ? selectedProduct.image : `data:image/jpeg;base64,${selectedProduct.image}`) }}
                style={styles.detailImage}
                resizeMode="cover"
              />
            )}

            <View style={styles.detailSection}>
              
              {/* --- 1. NAME & EDIT BUTTON ROW --- */}
              <View style={styles.titleActionRow}>
                  <Text style={[styles.detailName, { color: textColor }]}>{selectedProduct.name}</Text>
                  
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.editButton, { width: 90, height: 40, padding: 0 }]}
                    onPress={() => handleEdit(selectedProduct)} 
                  >
                    <FontAwesome name="pencil" size={16} color="white" />
                    <Text style={styles.actionButtonText}>Edit</Text>
                  </TouchableOpacity>
              </View>
              {/* --- END EDIT & NAME ROW --- */}


              <Text style={styles.detailCategory}>{selectedProduct.category}</Text>

              {/* ACTION BUTTONS (Share button) */}
              <View style={[styles.actionButtonRow, { marginTop: 5 }]}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.shareButton, { width: '100%' }]}
                  onPress={() => handleShareProduct(selectedProduct)} 
                >
                  <FontAwesome name="share-alt" size={16} color="white" />
                  <Text style={styles.actionButtonText}>Share This Product</Text>
                </TouchableOpacity>
              </View>

              {/* DETAILS BOXES */}
              <View style={[styles.infoBox, { backgroundColor: modalBg, borderColor: isDark ? '#4a5568' : '#ddd' }]}>
                {/* Sell Price */}
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: secondaryText }]}>Sell Price:</Text>
                  <Text style={[styles.infoValue, { color: '#48bb78' }]}>₦{selectedProduct.sellPrice?.toLocaleString() || 0}</Text>
                </View>
                {/* Buy Price */}
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: secondaryText }]}>Buy Price (COGS):</Text>
                  <Text style={[styles.infoValue, { color: textColor }]}>₦{selectedProduct.buyPrice?.toLocaleString() || 0}</Text>
                </View>
                {/* Stock Left */}
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: secondaryText }]}>Stock Left:</Text>
                  <Text style={[styles.infoValue, { color: selectedProduct.stock < 5 ? '#e53e3e' : textColor }]}>{selectedProduct.stock || 0}</Text>
                </View>
                {/* Stock Sold */}
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: secondaryText }]}>Total Sold:</Text>
                  <Text style={[styles.infoValue, { color: '#9f7aea' }]}>{selectedProduct.sold || 0}</Text>
                </View>
                {/* Profit Margin */}
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: secondaryText }]}>Profit Margin:</Text>
                  <Text style={[styles.infoValue, { color: '#ed8936' }]}>
                    {selectedProduct.buyPrice > 0
                      ? ((((selectedProduct.sellPrice - selectedProduct.buyPrice) / selectedProduct.buyPrice) * 100).toFixed(1))
                      : 0}%
                  </Text>
                </View>
              </View>

              {/* DESCRIPTION */}
              {selectedProduct.description && (
                <View style={[styles.descriptionBox, { backgroundColor: modalBg, borderColor: isDark ? '#4a5568' : '#ddd' }]}>
                  <Text style={[styles.descriptionLabel, { color: secondaryText }]}>Description</Text>
                  <Text style={[styles.descriptionText, { color: textColor }]}>{selectedProduct.description}</Text>
                </View>
              )}
            </View>
          </ScrollView>
        )}
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={deleteModalVisible}
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.deleteModalContent, {backgroundColor: modalBg}]}>
            <Text style={[styles.deleteModalTitle, {color: textColor}]}>Confirm Deletion</Text>
            <Text style={[styles.deleteModalText, {color: secondaryText}]}>
              Are you sure you want to permanently delete &quot;{selectedProduct?.name}&quot;? This cannot be undone.
            </Text>
            <View style={styles.deleteModalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setDeleteModalVisible(false)}>
                <Text style={{fontWeight:'bold', color: '#333'}}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmDeleteBtn} onPress={performDelete}>
                <Text style={{color:'white', fontWeight:'bold'}}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // FIX: Increased paddingTop to push controls down for notch visibility
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#eee', paddingTop: 50 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  count: { fontSize: 12, color: '#999', marginTop: 4 },
  listContent: { padding: 8 },
  row: { justifyContent: 'space-between' },
  productCard: { flex: 1, margin: 8, backgroundColor: 'white', borderRadius: 10, overflow: 'hidden', elevation: 2, position: 'relative' }, // Added position: relative
  productImage: { width: '100%', height: 150, backgroundColor: '#f0f0f0' },
  productInfo: { padding: 10 },
  productName: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  sellPrice: { fontSize: 14, fontWeight: 'bold', color: '#2b6cb0' },
  lowStockBadge: { backgroundColor: '#ffe6e6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  lowStockText: { fontSize: 10, color: '#e53e3e',  fontWeight: '600' },
  stock: { fontSize: 11, color: '#999' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#999', marginTop: 10, fontSize: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalContent: { flex: 1, padding: 16 },
  detailImage: { width: '100%', height: 250, borderRadius: 10, marginBottom: 16, backgroundColor: '#f0f0f0' },
  detailSection: { marginBottom: 16 },
  detailName: { fontSize: 22, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
  detailCategory: { fontSize: 14, color: '#2b6cb0', marginBottom: 12 },
  // Detail Box Styles
  infoBox: { 
    borderRadius: 10, 
    padding: 15, 
    marginBottom: 15, 
    borderWidth: 1,
    borderColor: '#eee', 
  },
  infoRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    paddingVertical: 8, 
    borderBottomWidth: 1, 
    borderBottomColor: '#f0f0f0'
  },
  infoLabel: { fontSize: 12, fontWeight: '600' },
  infoValue: { fontSize: 14, fontWeight: 'bold' },
  descriptionBox: { 
    borderRadius: 10, 
    padding: 15, 
    marginBottom: 15, 
    borderWidth: 1, 
    borderColor: '#eee', 
  },
  descriptionLabel: { fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 8 },
  descriptionText: { fontSize: 14, lineHeight: 20 },
  warningBox: { flexDirection: 'row', backgroundColor: '#fff5e6', borderRadius: 8, padding: 10, alignItems: 'center' },
  warningText: { marginLeft: 8, color: '#d69e2e', fontWeight: '600', flex: 1 },
  // Action Button Styles
  actionButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginBottom: 20,
    marginTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    width: '48%',
  },
  actionButtonText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 10,
  },
  editButton: {
    backgroundColor: 'orange',
  },
  shareButton: {
    backgroundColor: '#25d366', // WhatsApp Green
  },
  // Delete Modal Styles
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  deleteModalContent: { width: '80%', padding: 20, borderRadius: 12, alignItems: 'center' },
  deleteModalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, color: '#e53e3e' },
  deleteModalText: { textAlign: 'center', color: '#666', marginBottom: 20 },
  deleteModalButtons: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
  cancelBtn: { padding: 12, borderRadius: 8, alignItems: 'center', backgroundColor: '#e2e8f0', width: '48%' },
  confirmDeleteBtn: { padding: 12, borderRadius: 8, alignItems: 'center', backgroundColor: '#e53e3e', width: '48%' },
  // New Styles
  titleActionRow: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      marginBottom: 5 
  },
  // NEW: Style for the edit button on the card item itself
  editButtonOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 50,
    padding: 8,
  },
  editIconBtn: {
    padding: 5,
  },
  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    margin: 15, 
    paddingHorizontal: 15, 
    paddingVertical: 10, 
    borderRadius: 10, 
    elevation: 2 
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16 }
});