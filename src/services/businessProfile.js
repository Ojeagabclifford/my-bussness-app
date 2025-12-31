import { db, auth } from '../../firebaseConfig';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';

/**
 * Get or create business profile for current user
 */
export const getBusinessProfile = async () => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('User not logged in');

    const profileRef = doc(db, 'businessProfiles', currentUser.uid);
    const profileSnap = await getDoc(profileRef);

    if (profileSnap.exists()) {
      return profileSnap.data();
    }

    // Return default profile if doesn't exist
    return getDefaultProfile();
  } catch (error) {
    console.error('Error getting profile:', error);
    throw error;
  }
};

/**
 * Create or update business profile
 */
export const updateBusinessProfile = async (profileData) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('User not logged in');

    const profileRef = doc(db, 'businessProfiles', currentUser.uid);
    
    const dataToSave = {
      ...profileData,
      userId: currentUser.uid,
      userEmail: currentUser.email,
      updatedAt: new Date().toISOString(),
    };

    await setDoc(profileRef, dataToSave, { merge: true });
    return dataToSave;
  } catch (error) {
    console.error('Error updating profile:', error);
    throw error;
  }
};

/**
 * Update password
 */
export const updateUserPassword = async (newPassword) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('User not logged in');

    // Firebase updatePassword
    const { updatePassword } = await import('firebase/auth');
    await updatePassword(currentUser, newPassword);
    
    return { success: true, message: 'Password updated successfully' };
  } catch (error) {
    console.error('Error updating password:', error);
    throw error;
  }
};

/**
 * Get default/empty profile
 */
const getDefaultProfile = () => {
  return {
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    address: '',
    businessType: 'Retail', // General, Electronics, Clothing, etc.
    logo: null,
    website: '',
    taxId: '',
    registrationNumber: '',
    description: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

export default {
  getBusinessProfile,
  updateBusinessProfile,
  updateUserPassword,
  getDefaultProfile,
};
