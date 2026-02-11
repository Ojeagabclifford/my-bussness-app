import { getFirestore, doc, setDoc, getDoc, collection, addDoc, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { app } from '../../firebaseConfig';

const db = getFirestore(app);
const auth = getAuth(app);

class CloudBackupService {
  async backupData() {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('User not authenticated');
      }

      const userId = user.uid;

      // Get all local data
      const inventory = await AsyncStorage.getItem('inventory');
      const salesHistory = await AsyncStorage.getItem('sales_history');
      const categories = await AsyncStorage.getItem('custom_categories');
      const expenses = await AsyncStorage.getItem('expenses_history');
      const debtors = await AsyncStorage.getItem('debtors');
      const creditors = await AsyncStorage.getItem('creditors');
      const businessProfile = await AsyncStorage.getItem('business_profile');

      const backupData = {
        inventory: inventory ? JSON.parse(inventory) : [],
        salesHistory: salesHistory ? JSON.parse(salesHistory) : [],
        categories: categories ? JSON.parse(categories) : [],
        expenses: expenses ? JSON.parse(expenses) : [],
        debtors: debtors ? JSON.parse(debtors) : [],
        creditors: creditors ? JSON.parse(creditors) : [],
        businessProfile: businessProfile ? JSON.parse(businessProfile) : null,
        lastBackup: new Date().toISOString(),
        version: '2.1.0'
      };

      // Save to Firestore
      await setDoc(doc(db, 'backups', userId), backupData);

      // Update last backup timestamp locally
      await AsyncStorage.setItem('lastBackup', new Date().toISOString());

      return { success: true, message: 'Data backed up successfully' };
    } catch (error) {
      console.error('Backup failed:', error);
      return { success: false, error: error.message };
    }
  }

  async restoreData() {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('User not authenticated');
      }

      const userId = user.uid;
      const docRef = doc(db, 'backups', userId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        throw new Error('No backup found');
      }

      const backupData = docSnap.data();

      // Restore all data to local storage
      if (backupData.inventory) {
        await AsyncStorage.setItem('inventory', JSON.stringify(backupData.inventory));
      }
      if (backupData.salesHistory) {
        await AsyncStorage.setItem('sales_history', JSON.stringify(backupData.salesHistory));
      }
      if (backupData.categories) {
        await AsyncStorage.setItem('custom_categories', JSON.stringify(backupData.categories));
      }
      if (backupData.expenses) {
        await AsyncStorage.setItem('expenses_history', JSON.stringify(backupData.expenses));
      }
      if (backupData.debtors) {
        await AsyncStorage.setItem('debtors', JSON.stringify(backupData.debtors));
      }
      if (backupData.creditors) {
        await AsyncStorage.setItem('creditors', JSON.stringify(backupData.creditors));
      }
      if (backupData.businessProfile) {
        await AsyncStorage.setItem('business_profile', JSON.stringify(backupData.businessProfile));
      }

      return { success: true, message: 'Data restored successfully' };
    } catch (error) {
      console.error('Restore failed:', error);
      return { success: false, error: error.message };
    }
  }

  async getLastBackupTime() {
    try {
      const lastBackup = await AsyncStorage.getItem('lastBackup');
      return lastBackup ? new Date(lastBackup) : null;
    } catch (error) {
      console.error('Error getting last backup time:', error);
      return null;
    }
  }

  async syncData() {
    try {
      const user = auth.currentUser;
      if (!user) return { success: false, error: 'Not authenticated' };

      // Get cloud data
      const docRef = doc(db, 'backups', user.uid);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        // No cloud data, upload local data
        return await this.backupData();
      }

      const cloudData = docSnap.data();
      const lastBackup = cloudData.lastBackup;

      // Get local last modified times (simplified - using AsyncStorage keys)
      const localLastBackup = await this.getLastBackupTime();

      if (!localLastBackup || new Date(lastBackup) > localLastBackup) {
        // Cloud data is newer, ask user what to do
        return {
          success: true,
          needsDecision: true,
          message: 'Cloud data is newer than local data. Choose how to sync.',
          options: ['Keep Cloud Data', 'Keep Local Data', 'Merge Data']
        };
      } else {
        // Local data is newer, backup to cloud
        return await this.backupData();
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async mergeData(cloudData, localData) {
    // Simple merge strategy - combine arrays and prefer newer entries
    const merged = { ...cloudData };

    // For arrays, combine and remove duplicates based on ID or name
    if (localData.inventory && cloudData.inventory) {
      const combined = [...cloudData.inventory, ...localData.inventory];
      merged.inventory = combined.filter((item, index, self) =>
        index === self.findIndex(i => i.id === item.id || i.name === item.name)
      );
    }

    if (localData.salesHistory && cloudData.salesHistory) {
      const combined = [...cloudData.salesHistory, ...localData.salesHistory];
      merged.salesHistory = combined.filter((item, index, self) =>
        index === self.findIndex(i => i.id === item.id)
      );
    }

    return merged;
  }
}

export default new CloudBackupService();