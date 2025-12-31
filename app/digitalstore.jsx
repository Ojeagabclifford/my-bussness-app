import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Share, ActivityIndicator, TextInput, Modal, ScrollView, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import businessProfileService from '../src/services/businessProfile';

export default function DigitalStoreScreen() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filtered, setFiltered] = useState([]);
  const [profile, setProfile] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // --- STORE LINK CONFIGURATION (Required for Sharing) ---
  // Note: This link must match the one used in the app/dashboard.jsx
  const BASE_WEBSITE_URL = "https://cliffordshop.netlify.app"; 
  const OWNER_UID = "Ns76CVSMhxV14fg7fLqHNekBbo63"; // Hardcoded for preview

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const prof = await businessProfileService.getBusinessProfile();
      setProfile(prof);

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
          setFiltered(firebaseProducts);
          await AsyncStorage.setItem('inventory', JSON.stringify(firebaseProducts));
        } else {
          const saved = await AsyncStorage.getItem('inventory');
          const list = saved ? JSON.parse(saved) : [];
          setProducts(list);
          setFiltered(list);
        }
      } catch (firebaseError) {
        console.warn("Firebase error, using AsyncStorage:", firebaseError);
        const saved = await AsyncStorage.getItem('inventory');
        const list = saved ? JSON.parse(saved) : [];
        setProducts(list);
        setFiltered(list);
      }
    } catch (e) {
      console.error('Error loading data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearchText(text);
    if (text === '') {
      setFiltered(products);
    } else {
      const result = products.filter(p =>
        p.name.toLowerCase().includes(text.toLowerCase()) ||
        p.category.toLowerCase().includes(text.toLowerCase())
      );
      setFiltered(result);
    }
  };

  // --- NEW: Visit Live Store Function ---
  const handleVisitLiveStore = () => {
    const storeLink = `${BASE_WEBSITE_URL}/?id=${OWNER_UID}`;
    Linking.openURL(storeLink).catch(err => alert('Could not open browser. Link issue.'));
  };

  // --- NEW: Share Store Link Function ---
  const handleShareLink = async () => {
    const storeLink = `${BASE_WEBSITE_URL}/?id=${OWNER_UID}`;
    try {
      await Share.share({
        message: `🏪 Check out my digital store! Order directly on WhatsApp: ${storeLink}`,
        title: `${profile?.businessName || 'My Store'} Online Shop`,
      });
    } catch (error) {
      alert('Error sharing: ' + error.message);
    }
  };


  const shareStoreOnWhatsApp = () => {
    if (!profile?.businessName) {
      alert('Please set your business name in profile');
      return;
    }

    let message = `🏪 *${profile.businessName}* Online Shop\n\n`;
    message += `📦 *Available Products:*\n`;
    message += `${filtered.length} items available\n\n`;
    
    filtered.slice(0, 5).forEach((p) => {
      message += `✓ ${p.name} - ₦${p.sellPrice.toLocaleString()}\n`;
    });

    if (filtered.length > 5) {
      message += `... and ${filtered.length - 5} more items\n\n`;
    }

    message += `📞 Contact us to order!\n`;
    if (profile?.phone) {
      message += `Phone: ${profile.phone}\n`;
    }

    try {
      Share.share({
        message: message,
        title: `${profile.businessName} - Shop Now`,
      });
    } catch (error) {
      alert('Error sharing: ' + error.message);
    }
  };

  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setDetailModalVisible(true);
  };

  const shareProductOnWhatsApp = (product) => {
    if (!profile?.businessName) {
      alert('Please set your business name in profile');
      return;
    }

    let message = `🛍️ *${profile.businessName}*\n\n`;
    message += `📦 *${product.name}*\n`;
    message += `💰 Price: ₦${product.sellPrice.toLocaleString()}\n`;
    if (product.description) {
      message += `📝 Description: ${product.description}\n`;
    }
    message += `📦 Available: ${product.stock} units\n\n`;
    message += `📞 Interested? Contact us!\n`;
    if (profile?.phone) {
      message += `WhatsApp: ${profile.phone}`;
    }

    try {
      Share.share({
        message: message,
        title: `${product.name} - ${profile.businessName}`,
      });
    } catch (error) {
      alert('Error sharing: ' + error.message);
    }
  };

  const renderProductCard = ({ item }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => openProductDetail(item)}
    >
      {item.image ? (
        <Image
          source={{ uri: item.image.startsWith('http') ? item.image : (item.image.startsWith('data:') ? item.image : `data:image/jpeg;base64,${item.image}`) }}
          style={styles.productImage}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.productImage, { backgroundColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center' }]}>
          <FontAwesome name="shopping-bag" size={40} color="gray" />
        </View>
      )}
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.productPrice}>₦{item.sellPrice.toLocaleString()}</Text>
        <View style={styles.stockBadge}>
          <Text style={{ color: item.stock > 0 ? '#48bb78' : '#e53e3e', fontWeight: '600', fontSize: 12 }}>
            {item.stock > 0 ? `${item.stock} in stock` : 'Out of stock'}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.shareBtn}
        onPress={() => shareProductOnWhatsApp(item)}
      >
        <FontAwesome name="whatsapp" size={20} color="#25d366" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2b6cb0" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.businessName}>{profile?.businessName || 'My Store'}</Text>
          <Text style={styles.subtitle}>Online Shop</Text>
        </View>
        
        {/* --- LIVE/SHARE BUTTONS --- */}
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <TouchableOpacity
                style={[styles.actionButton, {marginRight: 10, backgroundColor: '#4a5568'}]}
                onPress={handleShareLink}
            >
                <FontAwesome name="share-alt" size={16} color="white" />
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.actionButton}
                onPress={handleVisitLiveStore}
            >
                <FontAwesome name="globe" size={16} color="white" />
            </TouchableOpacity>
        </View>
        
      </View>

      {/* SEARCH */}
      <View style={styles.searchContainer}>
        <FontAwesome name="search" size={18} color="#999" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          placeholderTextColor="#ccc"
          value={searchText}
          onChangeText={handleSearch}
        />
        {searchText !== '' && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <FontAwesome name="times-circle" size={18} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {/* PRODUCTS GRID */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={renderProductCard}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 10 }}
        contentContainerStyle={{ paddingBottom: 80 }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 50 }}>
            <FontAwesome name="inbox" size={40} color="#ccc" />
            <Text style={{ color: '#999', marginTop: 10 }}>No products found</Text>
          </View>
        }
      />

      {/* PRODUCT DETAIL MODAL */}
      <Modal animationType="slide" transparent={true} visible={detailModalVisible} onRequestClose={() => setDetailModalVisible(false)}>
        <View style={styles.fullModalOverlay}>
          <View style={styles.fullModalContent}>
            <TouchableOpacity onPress={() => setDetailModalVisible(false)} style={styles.closeBtn}>
              <FontAwesome name="times" size={24} color="#333" />
            </TouchableOpacity>

            {selectedProduct && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedProduct.image && (
                  <Image
                    source={{ uri: selectedProduct.image.startsWith('http') ? selectedProduct.image : (selectedProduct.image.startsWith('data:') ? selectedProduct.image : `data:image/jpeg;base64,${selectedProduct.image}`) }}
                    style={styles.detailImage}
                    resizeMode="cover"
                  />
                )}

                <Text style={styles.detailName}>{selectedProduct.name}</Text>
                <View style={styles.categoryBadge}>
                  <Text style={{ color: 'white', fontWeight: 'bold' }}>{selectedProduct.category}</Text>
                </View>

                <View style={styles.priceContainer}>
                  <Text style={styles.priceLabel}>Price</Text>
                  <Text style={styles.priceValue}>₦{selectedProduct.sellPrice.toLocaleString()}</Text>
                </View>

                {selectedProduct.description && (
                  <View style={styles.descriptionBox}>
                    <Text style={styles.descriptionLabel}>Description</Text>
                    <Text style={styles.descriptionText}>{selectedProduct.description}</Text>
                  </View>
                )}

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>In Stock</Text>
                    <Text style={styles.statValue}>{selectedProduct.stock}</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Sold</Text>
                    <Text style={styles.statValue}>{selectedProduct.sold || 0}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.shareDetailBtn}
                  onPress={() => {
                    shareProductOnWhatsApp(selectedProduct);
                    setDetailModalVisible(false);
                  }}
                >
                  <FontAwesome name="whatsapp" size={22} color="white" />
                  <Text style={styles.shareDetailBtnText}>Share on WhatsApp</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#2b6cb0',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 3,
  },
  businessName: { fontSize: 22, fontWeight: 'bold', color: 'white' },
  subtitle: { fontSize: 12, color: '#b0d9ff' },
  actionButton: {
    flexDirection: 'row',
    backgroundColor: '#25d366',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    margin: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 25,
    elevation: 2,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14 },
  productCard: {
    width: '48%',
    marginBottom: 15,
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
  },
  productImage: { width: '100%', height: 140 },
  productInfo: { padding: 10 },
  productName: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 4 },
  productPrice: { fontSize: 14, fontWeight: 'bold', color: '#2b6cb0', marginBottom: 6 },
  stockBadge: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  shareBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'white',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  fullModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  fullModalContent: { height: '85%', backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  closeBtn: { alignSelf: 'flex-end', padding: 5, marginBottom: 10 },
  detailImage: { width: '100%', height: 250, borderRadius: 12, marginBottom: 15 },
  detailName: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  categoryBadge: { backgroundColor: '#2b6cb0', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 15 },
  priceContainer: { backgroundColor: '#f7fafc', padding: 12, borderRadius: 10, marginBottom: 15 },
  priceLabel: { color: '#666', fontSize: 12, marginBottom: 4 },
  priceValue: { fontSize: 28, fontWeight: 'bold', color: '#48bb78' },
  descriptionBox: { backgroundColor: '#f7fafc', padding: 12, borderRadius: 10, marginBottom: 15 },
  descriptionLabel: { color: '#666', fontSize: 12, marginBottom: 8, fontWeight: 'bold' },
  descriptionText: { color: '#333', lineHeight: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  statBox: { flex: 1, backgroundColor: '#f7fafc', padding: 12, borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
  statLabel: { color: '#666', fontSize: 12 },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#2b6cb0', marginTop: 4 },
  shareDetailBtn: { flexDirection: 'row', backgroundColor: '#25d366', padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  shareDetailBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },
});