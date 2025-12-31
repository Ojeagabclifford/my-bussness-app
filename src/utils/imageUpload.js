import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Optimize image for Firebase storage and Firestore
 * @param {string} imageUri - Local image URI from ImagePicker
 * @param {number} maxWidth - Maximum width in pixels (default: 800)
 * @param {number} maxHeight - Maximum height in pixels (default: 800)
 * @param {number} quality - Quality 0-1 (default: 0.7 for balance)
 * @returns {Promise<Object>} - { uri, base64, size }
 */
export const optimizeImage = async (
  imageUri,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.7
) => {
  try {
    if (!imageUri) {
      throw new Error('No image URI provided');
    }

    // Step 1: Resize image
    const manipulatedImage = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: maxWidth, height: maxHeight } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
    );

    // Step 2: Convert to Base64 for Firestore storage (up to 1MB limit)
    const base64 = await ImageManipulator.manipulateAsync(
      manipulatedImage.uri,
      [],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );

    const imageSizeInBytes = base64.base64.length * 0.75; // Approximate bytes from base64
    const imageSizeInMB = imageSizeInBytes / (1024 * 1024);

    console.log(`Image optimized: ${(imageSizeInMB).toFixed(2)}MB`);

    return {
      uri: manipulatedImage.uri,
      base64: base64.base64,
      sizeInMB: imageSizeInMB,
      width: manipulatedImage.width,
      height: manipulatedImage.height,
    };
  } catch (error) {
    console.error('Image optimization error:', error);
    throw error;
  }
};

/**
 * Convert local image to base64 string
 * @param {string} imageUri - Local image URI
 * @returns {Promise<string>} - Base64 encoded string with data URI prefix
 */
export const imageUriToBase64 = async (imageUri) => {
  try {
    const result = await ImageManipulator.manipulateAsync(
      imageUri,
      [],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return `data:image/jpeg;base64,${result.base64}`;
  } catch (error) {
    console.error('Base64 conversion error:', error);
    throw error;
  }
};

/**
 * Check if image size is within limits
 * @param {string} imageUri - Local image URI
 * @param {number} maxSizeMB - Maximum size in MB (default: 1)
 * @returns {Promise<boolean>}
 */
export const validateImageSize = async (imageUri, maxSizeMB = 1) => {
  try {
    const optimized = await optimizeImage(imageUri, 800, 800, 0.7);
    return optimized.sizeInMB <= maxSizeMB;
  } catch (error) {
    console.error('Image validation error:', error);
    return false;
  }
};

/**
 * Generate thumbnail for product cards
 * @param {string} imageUri - Local image URI
 * @returns {Promise<Object>} - { uri, base64 }
 */
export const generateThumbnail = async (imageUri) => {
  try {
    const thumbnail = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 200, height: 200 } }],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
    );

    const base64Result = await ImageManipulator.manipulateAsync(
      thumbnail.uri,
      [],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );

    return {
      uri: thumbnail.uri,
      base64: `data:image/jpeg;base64,${base64Result.base64}`,
    };
  } catch (error) {
    console.error('Thumbnail generation error:', error);
    throw error;
  }
};

export default {
  optimizeImage,
  imageUriToBase64,
  validateImageSize,
  generateThumbnail,
};
