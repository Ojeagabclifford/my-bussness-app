import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FormWrapper from '../src/components/FormWrapper';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import businessProfileService from '../src/services/businessProfile';
import { useSubscription } from '../src/context/SubscriptionContext';
import exportService from '../src/services/exportService';
import cloudBackupService from '../src/services/cloudBackupService';

export default function SettingsScreen() {
  const router = useRouter();
  const { isPremium } = useSubscription();
  const [isDark, setIsDark] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [autoBackup, setAutoBackup] = useState(true);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  const loadSettings = async () => {
    const saved = await AsyncStorage.getItem('appTheme');
    const notif = await AsyncStorage.getItem('notifications');
    const lowStock = await AsyncStorage.getItem('lowStockAlerts');
    const backup = await AsyncStorage.getItem('autoBackup');
    
    setIsDark(saved === 'true');
    setNotifications(notif !== 'false');
    setLowStockAlerts(lowStock !== 'false');
    setAutoBackup(backup !== 'false');
  };

  const toggleSwitch = async (setting, value) => {
    const newValue = !value;
    switch (setting) {
      case 'theme':
        setIsDark(newValue);
        await AsyncStorage.setItem('appTheme', newValue.toString());
        break;
      case 'notifications':
        setNotifications(newValue);
        await AsyncStorage.setItem('notifications', newValue.toString());
        break;
      case 'lowStock':
        setLowStockAlerts(newValue);
        await AsyncStorage.setItem('lowStockAlerts', newValue.toString());
        break;
      case 'backup':
        setAutoBackup(newValue);
        await AsyncStorage.setItem('autoBackup', newValue.toString());
        break;
    }
  };

  const handleChangePassword = async () => {
    // Validation
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      Alert.alert('Error', 'All password fields are required');
      return;
    }

    if (passwords.new.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters');
      return;
    }

    if (passwords.new !== passwords.confirm) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setPasswordLoading(true);
    try {
      // Call Firebase to update password
      await businessProfileService.updateUserPassword(passwords.new);
      Alert.alert('Success', 'Password updated successfully');
      setPasswordModalVisible(false);
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      // Clear user-specific local caches to avoid leaking previous user data
      try {
        await AsyncStorage.multiRemove([
          'inventory',
          'sales_history',
          'custom_categories',
          'notes',
          'debtors',
          'creditors',
          'expense_categories',
          'business_profile'
        ]);
      } catch (e) {
        // non-fatal
        console.warn('Failed to clear local user data on logout', e);
      }

      router.replace('/');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const exportData = async () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'PDF and Excel export is a premium feature. Upgrade to export your data.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/subscription') }
        ]
      );
      return;
    }

    Alert.alert(
      'Export Data',
      'Choose export format:',
      [
        {
          text: 'PDF Report',
          onPress: async () => {
            try {
              const products = await AsyncStorage.getItem('inventory');
              const sales = await AsyncStorage.getItem('sales_history');
              const productData = products ? JSON.parse(products) : [];
              const salesData = sales ? JSON.parse(sales) : [];

              await exportService.exportToPDF(productData, 'products');
              Alert.alert('Success', 'PDF exported successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to export PDF');
            }
          }
        },
        {
          text: 'Sales PDF',
          onPress: async () => {
            try {
              const sales = await AsyncStorage.getItem('sales_history');
              const salesData = sales ? JSON.parse(sales) : [];

              await exportService.exportToPDF(salesData, 'sales');
              Alert.alert('Success', 'Sales PDF exported successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to export sales PDF');
            }
          }
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  };

  const backupToCloud = async () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Cloud backup is a premium feature. Upgrade to backup your data to the cloud.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/subscription') }
        ]
      );
      return;
    }

    try {
      const result = await cloudBackupService.backupData();
      if (result.success) {
        Alert.alert('Success', result.message);
      } else {
        Alert.alert('Backup Failed', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to backup data');
    }
  };

  const restoreFromCloud = async () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Cloud restore is a premium feature.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/subscription') }
        ]
      );
      return;
    }

    Alert.alert(
      'Restore from Cloud',
      'This will replace your local data with cloud data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await cloudBackupService.restoreData();
              if (result.success) {
                Alert.alert('Success', result.message + ' Please restart the app.');
              } else {
                Alert.alert('Restore Failed', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to restore data');
            }
          }
        }
      ]
    );
  };

  const factoryReset = () => {
    Alert.alert(
      'Factory Reset ⚠️',
      'This will delete ALL local data. This action cannot be undone.',
      [
        { text: 'Cancel' },
        {
          text: 'DELETE ALL',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            Alert.alert('Reset Complete', 'App will restart. Please re-login.');
            router.replace('/');
          }
        }
      ]
    );
  };

  const themeContainer = isDark ? '#1a202c' : '#f8f9fa';
  const themeCard = isDark ? '#2d3748' : 'white';
  const themeText = isDark ? 'white' : '#333';
  const secondaryText = isDark ? '#cbd5e0' : '#666';

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: themeContainer }]}>
      <Text style={[styles.title, { color: themeText }]}>Settings ⚙️</Text>

      {/* APPEARANCE SECTION */}
      <Text style={[styles.sectionHeader, { color: themeText }]}>APPEARANCE</Text>
      <View style={[styles.card, { backgroundColor: themeCard }]}>
        <View style={styles.row}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name={isDark ? "moon-o" : "sun-o"} size={24} color={isDark ? "yellow" : "orange"} style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Dark Mode</Text>
          </View>
          <Switch
            trackColor={{ false: "#767577", true: "#81b0ff" }}
            thumbColor={isDark ? "#f5dd4b" : "#f4f3f4"}
            onValueChange={() => toggleSwitch('theme', isDark)}
            value={isDark}
          />
        </View>
      </View>

      {/* NOTIFICATIONS SECTION */}
      <Text style={[styles.sectionHeader, { color: themeText }]}>NOTIFICATIONS</Text>
      <View style={[styles.card, { backgroundColor: themeCard }]}>
        <View style={styles.row}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="bell" size={24} color="#3182ce" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Push Notifications</Text>
          </View>
          <Switch
            trackColor={{ false: "#767577", true: "#81b0ff" }}
            thumbColor={notifications ? "#f5dd4b" : "#f4f3f4"}
            onValueChange={() => toggleSwitch('notifications', notifications)}
            value={notifications}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

        <View style={styles.row}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="exclamation-triangle" size={24} color="#ed8936" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Low Stock Alerts</Text>
          </View>
          <Switch
            trackColor={{ false: "#767577", true: "#81b0ff" }}
            thumbColor={lowStockAlerts ? "#f5dd4b" : "#f4f3f4"}
            onValueChange={() => toggleSwitch('lowStock', lowStockAlerts)}
            value={lowStockAlerts}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

        <View style={styles.row}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="cloud-upload" size={24} color="#48bb78" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Auto Backup</Text>
          </View>
          <Switch
            trackColor={{ false: "#767577", true: "#81b0ff" }}
            thumbColor={autoBackup ? "#f5dd4b" : "#f4f3f4"}
            onValueChange={() => toggleSwitch('backup', autoBackup)}
            value={autoBackup}
          />
        </View>
      </View>

      {/* ACCOUNT SECTION */}
      <Text style={[styles.sectionHeader, { color: themeText }]}>ACCOUNT</Text>
      <View style={[styles.card, { backgroundColor: themeCard }]}>
        <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/(tabs)/dashboard')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="user-circle" size={24} color="#9f7aea" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Edit Profile</Text>
          </View>
          <FontAwesome name="chevron-right" size={20} color={secondaryText} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

        <TouchableOpacity style={styles.settingRow} onPress={() => setPasswordModalVisible(true)}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="lock" size={24} color="#e53e3e" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Change Password</Text>
          </View>
          <FontAwesome name="chevron-right" size={20} color={secondaryText} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

        <TouchableOpacity style={styles.settingRow} onPress={() => Alert.alert('Account', `Email: ${auth.currentUser?.email || 'Not set'}`)}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="envelope" size={24} color="#3182ce" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Account Email</Text>
          </View>
          <FontAwesome name="chevron-right" size={20} color={secondaryText} />
        </TouchableOpacity>
      </View>

      {/* DATA SECTION */}
      <Text style={[styles.sectionHeader, { color: themeText }]}>DATA</Text>
      <View style={[styles.card, { backgroundColor: themeCard }]}>
        <TouchableOpacity style={styles.settingRow} onPress={exportData}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="download" size={24} color="#48bb78" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Export Data {isPremium ? '(PDF/Excel)' : '(Premium)'}</Text>
          </View>
          <FontAwesome name="chevron-right" size={20} color={secondaryText} />
        </TouchableOpacity>

        {isPremium && (
          <>
            <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

            <TouchableOpacity style={styles.settingRow} onPress={backupToCloud}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <FontAwesome name="cloud-upload" size={24} color="#3182ce" style={{ marginRight: 15 }} />
                <Text style={[styles.label, { color: themeText }]}>Backup to Cloud</Text>
              </View>
              <FontAwesome name="chevron-right" size={20} color={secondaryText} />
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

            <TouchableOpacity style={styles.settingRow} onPress={restoreFromCloud}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <FontAwesome name="cloud-download" size={24} color="#9f7aea" style={{ marginRight: 15 }} />
                <Text style={[styles.label, { color: themeText }]}>Restore from Cloud</Text>
              </View>
              <FontAwesome name="chevron-right" size={20} color={secondaryText} />
            </TouchableOpacity>
          </>
        )}

        <View style={[styles.divider, { backgroundColor: isDark ? '#4a5568' : '#e0e0e0' }]} />

        <TouchableOpacity style={styles.settingRow} onPress={factoryReset}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="refresh" size={24} color="#ed8936" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Factory Reset</Text>
          </View>
          <FontAwesome name="chevron-right" size={20} color={secondaryText} />
        </TouchableOpacity>
      </View>

      {/* PREMIUM SECTION */}
      <Text style={[styles.sectionHeader, { color: themeText }]}>PREMIUM</Text>
      <View style={[styles.card, { backgroundColor: themeCard }]}>
        <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/subscription')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome name="star" size={24} color="#FFD700" style={{ marginRight: 15 }} />
            <Text style={[styles.label, { color: themeText }]}>Premium Features</Text>
          </View>
          <FontAwesome name="chevron-right" size={20} color={secondaryText} />
        </TouchableOpacity>
      </View>

      {/* SECURITY SECTION */}
      <Text style={[styles.sectionHeader, { color: themeText }]}>SECURITY</Text>
      <View style={[styles.card, { backgroundColor: themeCard }]}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <FontAwesome name="sign-out" size={20} color="white" style={{ marginRight: 10 }} />
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* INFO SECTION */}
      <View style={{ marginTop: 30, marginBottom: 30, alignItems: 'center' }}>
        <FontAwesome name="briefcase" size={40} color={isDark ? '#cbd5e0' : '#999'} />
        <Text style={[styles.appName, { color: themeText, marginTop: 10 }]}>Business Manager Pro</Text>
        <Text style={{ color: secondaryText }}>Version 2.1.0</Text>
        <Text style={{ color: secondaryText, fontSize: 11, marginTop: 8 }}>© 2025 Your Company</Text>
      </View>

      {/* CHANGE PASSWORD MODAL */}
      <Modal animationType="slide" transparent={true} visible={passwordModalVisible} onRequestClose={() => setPasswordModalVisible(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: isDark ? '#1a202c' : '#f8f9fa' }]}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <FontAwesome name="times" size={28} color={themeText} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: themeText }]}>Change Password</Text>
              <View style={{ width: 28 }} />
            </View>

            <View style={[styles.passwordInputBox, { backgroundColor: themeCard }]}>
              <Text style={[styles.passwordLabel, { color: themeText, marginBottom: 10 }]}>Current Password</Text>
              <View style={styles.passwordInput}>
                <TextInput
                  secureTextEntry={!showPasswords.current}
                  placeholder="Enter current password"
                  placeholderTextColor={secondaryText}
                  value={passwords.current}
                  onChangeText={(text) => setPasswords({ ...passwords, current: text })}
                  style={[styles.input, { color: themeText, flex: 1 }]}
                />
                <TouchableOpacity onPress={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}>
                  <FontAwesome name={showPasswords.current ? "eye-slash" : "eye"} size={20} color={secondaryText} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.passwordLabel, { color: themeText, marginTop: 15, marginBottom: 10 }]}>New Password</Text>
              <View style={styles.passwordInput}>
                <TextInput
                  secureTextEntry={!showPasswords.new}
                  placeholder="Enter new password (min 6 chars)"
                  placeholderTextColor={secondaryText}
                  value={passwords.new}
                  onChangeText={(text) => setPasswords({ ...passwords, new: text })}
                  style={[styles.input, { color: themeText, flex: 1 }]}
                />
                <TouchableOpacity onPress={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}>
                  <FontAwesome name={showPasswords.new ? "eye-slash" : "eye"} size={20} color={secondaryText} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.passwordLabel, { color: themeText, marginTop: 15, marginBottom: 10 }]}>Confirm Password</Text>
              <View style={styles.passwordInput}>
                <TextInput
                  secureTextEntry={!showPasswords.confirm}
                  placeholder="Confirm new password"
                  placeholderTextColor={secondaryText}
                  value={passwords.confirm}
                  onChangeText={(text) => setPasswords({ ...passwords, confirm: text })}
                  style={[styles.input, { color: themeText, flex: 1 }]}
                />
                <TouchableOpacity onPress={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}>
                  <FontAwesome name={showPasswords.confirm ? "eye-slash" : "eye"} size={20} color={secondaryText} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity 
              style={[styles.savePasswordBtn, { opacity: passwordLoading ? 0.6 : 1 }]} 
              onPress={handleChangePassword}
              disabled={passwordLoading}
            >
              {passwordLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <FontAwesome name="check" size={20} color="white" style={{ marginRight: 10 }} />
                  <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Update Password</Text>
                </>
              )}
            </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 15 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 25, textAlign: 'center' },
  sectionHeader: { fontSize: 12, fontWeight: 'bold', marginTop: 20, marginLeft: 5, marginBottom: 10, textTransform: 'uppercase', color: '#999' },
  card: { borderRadius: 15, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, overflow: 'hidden', marginBottom: 15 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15 },
  label: { fontSize: 16, fontWeight: '500' },
  divider: { height: 1, marginHorizontal: 15 },
  logoutBtn: { flexDirection: 'row', backgroundColor: '#4a5568', padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center', margin: 15 },
  appName: { fontSize: 20, fontWeight: 'bold' },
  modalOverlay: { flex: 1, paddingTop: 40 },
  modalContent: { paddingBottom: 30 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  modalTitle: { fontSize: 22, fontWeight: 'bold' },
  passwordInputBox: { margin: 15, padding: 20, borderRadius: 12, elevation: 2 },
  passwordLabel: { fontSize: 14, fontWeight: '600', marginTop: 10 },
  passwordInput: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingRight: 12 },
  input: { padding: 12, fontSize: 14 },
  savePasswordBtn: { backgroundColor: '#2b6cb0', marginHorizontal: 15, marginTop: 25, marginBottom: 20, padding: 15, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }
});
