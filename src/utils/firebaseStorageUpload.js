import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebaseConfig';
import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Upload image to Firebase Cloud Storage
 * @param {string} imageUri - Local image URI from ImagePicker
 * @param {string} productId - Product ID for organizing storage
 * @returns {Promise<string>} - Download URL from Cloud Storage
 */
export const uploadImageToFirebaseStorage = async (imageUri, productId) => {
  try {
    if (!imageUri) {
      throw new Error('No image URI provided');
    }

    // Step 1: Optimize image
    const optimized = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 800, height: 800 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
    );

    // Step 2: Convert to blob for Firebase Storage
    const response = await fetch(optimized.uri);
    const blob = await response.blob();

    // Step 3: Create reference path (products/{productId}/main.jpg)
    const fileName = `main_${Date.now()}.jpg`;
    const storageRef = ref(storage, `products/${productId}/${fileName}`);

    // Step 4: Upload to Firebase Storage
    console.log(`Uploading image to: products/${productId}/${fileName}`);
    const snapshot = await uploadBytes(storageRef, blob);

    // Step 5: Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log('Image uploaded successfully:', downloadURL);

    return downloadURL;
  } catch (error) {
    console.error('Firebase Storage upload error:', error);
    throw error;
  }
};

/**
 * Upload image using base64 string
 * @param {string} base64String - Base64 encoded image without data URI prefix
 * @param {string} productId - Product ID for organizing storage
 * @returns {Promise<string>} - Download URL from Cloud Storage
 */
export const uploadBase64ImageToFirebaseStorage = async (base64String, productId) => {
  try {
    if (!base64String) {
      throw new Error('No base64 string provided');
    }

    // Convert base64 to blob
    const bytes = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'image/jpeg' });

    // Create reference path
    const fileName = `main_${Date.now()}.jpg`;
    const storageRef = ref(storage, `products/${productId}/${fileName}`);

    // Upload to Firebase Storage
    console.log(`Uploading base64 image to: products/${productId}/${fileName}`);
    const snapshot = await uploadBytes(storageRef, blob);

    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log('Base64 image uploaded successfully:', downloadURL);

    return downloadURL;
  } catch (error) {
    console.error('Firebase Storage base64 upload error:', error);
    throw error;
  }
};

export default {
  uploadImageToFirebaseStorage,
  uploadBase64ImageToFirebaseStorage,
};
