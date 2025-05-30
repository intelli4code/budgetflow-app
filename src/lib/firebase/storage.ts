
'use server';
import { storage } from '@/lib/firebase/config';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB, MAX_PROFILE_PIC_SIZE_BYTES } from '@/lib/constants'; // Import MAX_PROFILE_PIC_SIZE_BYTES


export async function uploadReceiptImage(userId: string, file: File): Promise<string> {
  if (!userId) throw new Error('User ID is required for receipt upload.');
  if (!file) throw new Error('File is required for receipt upload.');
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Receipt file size exceeds the limit of ${MAX_FILE_SIZE_MB}MB.`);
  }

  const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'bin'; // Default to 'bin' if no extension, ensure lowercase
  const fileName = `${uuidv4()}.${fileExtension}`;
  const storageRef = ref(storage, `users/${userId}/receipts/${fileName}`);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error: any) {
    console.error('Error uploading receipt image: ', error);
    throw new Error(`Failed to upload receipt image: ${error.message || 'Unknown error'}`);
  }
}

export async function deleteReceiptImage(photoUrl: string): Promise<void> {
  if (!photoUrl) {
    console.warn('No receipt photo URL provided, skipping deletion from storage.');
    return;
  }
  try {
    if (!photoUrl.startsWith('gs://') && !photoUrl.includes('firebasestorage.googleapis.com')) {
        console.warn('Provided URL is not a Firebase Storage URL, skipping deletion:', photoUrl);
        return;
    }
    const storageRef = ref(storage, photoUrl);
    await deleteObject(storageRef);
  } catch (error: any) {
    if (error.code === 'storage/object-not-found') {
      console.warn('Receipt file not found in storage, skipping deletion:', photoUrl);
    } else {
      console.error('Error deleting receipt image from storage: ', error);
    }
  }
}


export async function uploadProfilePicture(userId: string, file: File): Promise<string> {
  if (!userId) throw new Error('User ID is required for profile picture upload.');
  if (!file) throw new Error('File is required for profile picture upload.');
  if (file.size > MAX_PROFILE_PIC_SIZE_BYTES) { // Use imported constant
    throw new Error(`Profile picture file size exceeds the limit of ${MAX_PROFILE_PIC_SIZE_BYTES / (1024*1024)}MB.`);
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Invalid file type. Only images are allowed for profile pictures.');
  }

  const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'png';
  const fileName = `profile.${fileExtension}`; 
  const storageRef = ref(storage, `users/${userId}/profilePictures/${fileName}`);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error: any) {
    console.error('Error uploading profile picture: ', error);
    throw new Error(`Failed to upload profile picture: ${error.message || 'Unknown error'}`);
  }
}

export async function deleteProfilePicture(userId: string, photoUrl?: string | null): Promise<void> {
  if (!userId) {
    console.warn('User ID is required to delete profile picture.');
    return;
  }
  if (!photoUrl) {
    console.warn('No profile picture URL provided to delete.');
    return;
  }

  try {
     if (!photoUrl.startsWith('gs://') && !photoUrl.includes('firebasestorage.googleapis.com')) {
        console.warn('Provided URL is not a Firebase Storage URL, skipping deletion:', photoUrl);
        return;
    }
    const storageRef = ref(storage, photoUrl);
    await deleteObject(storageRef);
    console.log('Successfully deleted profile picture from storage:', photoUrl);
  } catch (error: any) {
    if (error.code === 'storage/object-not-found') {
      console.warn('Profile picture not found in storage, skipping deletion:', photoUrl);
    } else {
      console.error('Error deleting profile picture from storage: ', error);
    }
  }
}
