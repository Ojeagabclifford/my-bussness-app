import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Modal, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../../firebaseConfig';
import businessProfileService from '../services/businessProfile';
import { optimizeImage } from '../utils/imageUpload';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import FormWrapper from '../components/FormWrapper';

const DashboardScreen = () => {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editData, setEditData] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [analytics, setAnalytics] = useState({ totalProducts: 0, totalRevenue: 0, totalOrders: 0, activeUsers: 0 });

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      loadTheme();
      loadAnalytics();
    }, [])
  );

  const loadTheme = async () => {
    const saved = await AsyncStorage.getItem('appTheme');
    setIsDark(saved === 'true');
  };

  const loadProfile = async () => {
    setProfileLoading(true);
    // Clear current profile early to avoid briefly showing a previous user's data
    setProfile(null);
    try {
      const savedProfile = await businessProfileService.getBusinessProfile();
      setProfile(savedProfile);
    } catch (error) {
      console.error('Error loading profile:', error);
      setProfile(businessProfileService.getDefaultProfile());
    } finally {
      setProfileLoading(false);
    }
  };

  const loadAnalytics = async () => {
    try {
      // Load from AsyncStorage instead of API
      const productsData = await AsyncStorage.getItem('inventory');
      const products = productsData ? JSON.parse(productsData) : [];
      
      const salesData = await AsyncStorage.getItem('sales_history');
      const sales = salesData ? JSON.parse(salesData) : [];
      
      const totalRevenue = sales.reduce((sum, sale) => sum + sale.amount, 0);
      
      setAnalytics({
        totalProducts: products.length,
        totalRevenue: totalRevenue,
        totalOrders: sales.length,
        activeUsers: 1
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const handleEditPress = () => {
    setEditData(profile);
    setEditModalVisible(true);
  };

  const pickLogo = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      try {
        const optimized = await optimizeImage(result.assets[0].uri, 400, 400, 0.7);
        setEditData({ ...editData, logo: `data:image/jpeg;base64,${optimized.base64}` });
      } catch (error) {
        Alert.alert('Error', 'Failed to optimize image');
      }
    }
  };

  const saveProfile = async () => {
    if (!editData.businessName || !editData.ownerName) {
      Alert.alert('Error', 'Business name and owner name are required');
      return;
    }

    setSaveLoading(true);
    try {
      await businessProfileService.updateBusinessProfile(editData);
      setProfile(editData);
      setEditModalVisible(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setSaveLoading(false);
    }
  };

  if (profileLoading) return <LoadingSpinner />;

  const containerBg = isDark ? '#1a202c' : '#f8f9fa';
  const cardBg = isDark ? '#2d3748' : 'white';
  const textColor = isDark ? 'white' : '#333';
  const secondaryText = isDark ? '#cbd5e0' : '#666';

  return (
    <ScrollView style={[styles.container, { backgroundColor: containerBg }]} contentContainerStyle={{ paddingBottom: 30 }}>
      {/* PROFILE CARD */}
      <TouchableOpacity 
        style={[styles.profileCard, { backgroundColor: cardBg }]} 
        onPress={handleEditPress}
      >
        <View style={styles.profileHeader}>
          {profile?.logo ? (
            <Image 
              source={{ uri: profile.logo.startsWith('data:') ? profile.logo : `data:image/jpeg;base64,${profile.logo}` }} 
              style={styles.profileLogo}
            />
          ) : (
            <View style={[styles.profileLogo, { backgroundColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center' }]}>
              <FontAwesome name="briefcase" size={40} color="gray" />
            </View>
          )}

          <View style={styles.profileInfo}>
            <Text style={[styles.businessName, { color: textColor }]}>
              {profile?.businessName || 'Add Business Name'}
            </Text>
            <Text style={{ color: secondaryText, fontSize: 12 }}>
              {profile?.ownerName || 'Owner Name'}
            </Text>
            {profile?.phone && <Text style={{ color: secondaryText, fontSize: 11, marginTop: 4 }}>📞 {profile.phone}</Text>}
          </View>

          <FontAwesome name="pencil" size={20} color="#2b6cb0" />
        </View>

        {profile?.description && (
          <Text style={{ color: secondaryText, fontSize: 12, marginTop: 10, fontStyle: 'italic' }}>
            {profile.description}
          </Text>
        )}
      </TouchableOpacity>

      {/* QUICK STATS */}
      {analytics && (
        <>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Business Stats</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: cardBg }]}>
              <FontAwesome name="cube" size={24} color="#3182ce" />
              <Text style={[styles.statValue, { color: textColor }]}>{analytics?.totalProducts || 0}</Text>
              <Text style={[styles.statLabel, { color: secondaryText }]}>Products</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: cardBg }]}>
              <FontAwesome name="money" size={24} color="#48bb78" />
              <Text style={[styles.statValue, { color: textColor }]}>₦{(analytics?.totalRevenue || 0).toLocaleString()}</Text>
              <Text style={[styles.statLabel, { color: secondaryText }]}>Revenue</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: cardBg }]}>
              <FontAwesome name="shopping-cart" size={24} color="#ed8936" />
              <Text style={[styles.statValue, { color: textColor }]}>{analytics?.totalOrders || 0}</Text>
              <Text style={[styles.statLabel, { color: secondaryText }]}>Orders</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: cardBg }]}>
              <FontAwesome name="users" size={24} color="#e53e3e" />
              <Text style={[styles.statValue, { color: textColor }]}>{analytics?.activeUsers || 0}</Text>
              <Text style={[styles.statLabel, { color: secondaryText }]}>Customers</Text>
            </View>
          </View>
        </>
      )}

      {/* QUICK ACTIONS */}
      <Text style={[styles.sectionTitle, { color: textColor }]}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/inventory')}>
          <FontAwesome name="plus-circle" size={28} color="#3182ce" />
          <Text style={[styles.actionText, { color: textColor }]}>Add Product</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/products')}>
          <FontAwesome name="th" size={28} color="#48bb78" />
          <Text style={[styles.actionText, { color: textColor }]}>View Products</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/calculator')}>
          <FontAwesome name="calculator" size={28} color="#ed8936" />
          <Text style={[styles.actionText, { color: textColor }]}>Point of Sale</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/history')}>
          <FontAwesome name="history" size={28} color="#e53e3e" />
          <Text style={[styles.actionText, { color: textColor }]}>History</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/digitalstore')}>
          <FontAwesome name="shopping-bag" size={28} color="#9f7aea" />
          <Text style={[styles.actionText, { color: textColor }]}>Digital Store</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/categories')}>
          <FontAwesome name="tags" size={28} color="#38a169" />
          <Text style={[styles.actionText, { color: textColor }]}>Categories</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionCard, { backgroundColor: cardBg }]} onPress={() => router.push('/expenses')}>
          <FontAwesome name="money" size={28} color="#d69e2e" />
          <Text style={[styles.actionText, { color: textColor }]}>Profit & Loss</Text>
        </TouchableOpacity>
      </View>

      {/* EDIT PROFILE MODAL */}
      <Modal animationType="slide" transparent={true} visible={editModalVisible} onRequestClose={() => setEditModalVisible(false)}>
        <View style={[styles.fullModalOverlay, { backgroundColor: isDark ? '#1a202c' : '#f8f9fa' }]}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.editModalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <FontAwesome name="times" size={28} color={textColor} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: textColor }]}>Edit Profile</Text>
              <View style={{ width: 28 }} />
            </View>

            {/* LOGO */}
            <TouchableOpacity onPress={pickLogo} style={[styles.logoPicker, { backgroundColor: cardBg }]}>
              {editData.logo ? (
                <Image 
                  source={{ uri: editData.logo.startsWith('data:') ? editData.logo : `data:image/jpeg;base64,${editData.logo}` }} 
                  style={{ width: '100%', height: '100%', borderRadius: 10 }}
                />
              ) : (
                <View style={{ alignItems: 'center' }}>
                  <FontAwesome name="camera" size={32} color="gray" />
                  <Text style={{ color: 'gray', marginTop: 10 }}>Add Logo</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* FORM FIELDS */}
            <View style={{ marginTop: 20 }}>
              <Text style={[styles.label, { color: textColor }]}>Business Name *</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="Business name" 
                placeholderTextColor={secondaryText}
                value={editData.businessName} 
                onChangeText={(text) => setEditData({ ...editData, businessName: text })} 
              />

              <Text style={[styles.label, { color: textColor }]}>Owner Name *</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="Your full name" 
                placeholderTextColor={secondaryText}
                value={editData.ownerName} 
                onChangeText={(text) => setEditData({ ...editData, ownerName: text })} 
              />

              <Text style={[styles.label, { color: textColor }]}>Phone</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="Phone number" 
                placeholderTextColor={secondaryText}
                value={editData.phone} 
                onChangeText={(text) => setEditData({ ...editData, phone: text })} 
              />

              <Text style={[styles.label, { color: textColor }]}>Email</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="Email" 
                placeholderTextColor={secondaryText}
                value={editData.email} 
                onChangeText={(text) => setEditData({ ...editData, email: text })} 
              />

              <Text style={[styles.label, { color: textColor }]}>Address</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor, minHeight: 60, textAlignVertical: 'top' }]} 
                placeholder="Business address" 
                placeholderTextColor={secondaryText}
                value={editData.address} 
                onChangeText={(text) => setEditData({ ...editData, address: text })}
                multiline
              />

              <Text style={[styles.label, { color: textColor }]}>Business Type</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="e.g. Retail, Electronics, Services" 
                placeholderTextColor={secondaryText}
                value={editData.businessType} 
                onChangeText={(text) => setEditData({ ...editData, businessType: text })} 
              />

              <Text style={[styles.label, { color: textColor }]}>Description</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor, minHeight: 60, textAlignVertical: 'top' }]} 
                placeholder="Business description" 
                placeholderTextColor={secondaryText}
                value={editData.description} 
                onChangeText={(text) => setEditData({ ...editData, description: text })}
                multiline
              />

              <Text style={[styles.label, { color: textColor }]}>Website</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="www.yourwebsite.com" 
                placeholderTextColor={secondaryText}
                value={editData.website} 
                onChangeText={(text) => setEditData({ ...editData, website: text })} 
              />

              <Text style={[styles.label, { color: textColor }]}>Tax ID (Optional)</Text>
              <TextInput 
                style={[styles.input, { borderColor: isDark ? '#4a5568' : '#ddd', color: textColor }]} 
                placeholder="Tax identification number" 
                placeholderTextColor={secondaryText}
                value={editData.taxId} 
                onChangeText={(text) => setEditData({ ...editData, taxId: text })} 
              />

              <TouchableOpacity 
                style={[styles.saveBtn, { opacity: saveLoading ? 0.6 : 1 }]} 
                onPress={saveProfile}
                disabled={saveLoading}
              >
                {saveLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <FontAwesome name="check" size={20} color="white" style={{ marginRight: 10 }} />
                    <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Save Profile</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileCard: {
    margin: 15,
    padding: 15,
    borderRadius: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileLogo: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 15,
  },
  profileInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 20,
    marginLeft: 15,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  statCard: {
    width: '48%',
    padding: 12,
    marginHorizontal: '1%',
    marginBottom: 10,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  actionCard: {
    width: '48%',
    paddingVertical: 15,
    marginHorizontal: '1%',
    marginBottom: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  fullModalOverlay: {
    flex: 1,
    paddingTop: 40,
  },
  editModalContent: {
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  logoPicker: {
    width: 120,
    height: 120,
    borderRadius: 10,
    alignSelf: 'center',
    marginTop: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 15,
    marginLeft: 15,
    marginBottom: 5,
  },
  input: {
    marginHorizontal: 15,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: '#2b6cb0',
    marginHorizontal: 15,
    marginTop: 25,
    marginBottom: 20,
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default DashboardScreen;
