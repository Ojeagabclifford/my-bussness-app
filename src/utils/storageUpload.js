import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebaseConfig';

// Upload a local file URI (expo image picker result.uri) to Firebase Storage and return download URL
export async function uploadFileUri(uri, path = 'uploads') {
  try {
    // Fetch the file as a blob
    const response = await fetch(uri);
    const blob = await response.blob();

    const filename = `${path}/${Date.now()}_${Math.random().toString(36).slice(2,9)}`;
    const storageRef = ref(storage, filename);

    await uploadBytes(storageRef, blob);
    const url = await getDownloadURL(storageRef);
    return url;
  } catch (e) {
    console.error('Storage upload failed', e);
    throw e;
  }
}
