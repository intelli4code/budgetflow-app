
'use server';
import { storage } from '@/lib/firebase/config';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from '@/lib/constants'; // Import from constants

// const MAX_FILE_SIZE_MB = 10; // Moved to constants.ts
// export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024; // Moved to constants.ts

export async function uploadReceiptImage(userId: string, file: File): Promise<string> {
  if (!userId) throw new Error('User ID is required for upload.');
  if (!file) throw new Error('File is required for upload.');
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File size exceeds the limit of ${MAX_FILE_SIZE_MB}MB.`);
  }

  const fileExtension = file.name.split('.').pop();
  const fileName = `${uuidv4()}.${fileExtension}`;
  const storageRef = ref(storage, `users/${userId}/receipts/${fileName}`);

  try {
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading image: ', error);
    throw new Error('Failed to upload image.');
  }
}

export async function deleteReceiptImage(photoUrl: string): Promise<void> {
  if (!photoUrl) {
    console.warn('No photo URL provided, skipping deletion from storage.');
    return;
  }
  try {
    const storageRef = ref(storage, photoUrl);
    await deleteObject(storageRef);
  } catch (error) {
    // If the file doesn't exist, Firebase throws an error. We can often ignore this.
    if ((error as any).code === 'storage/object-not-found') {
      console.warn('File not found in storage, skipping deletion:', photoUrl);
    } else {
      console.error('Error deleting image from storage: ', error);
      // Optionally re-throw if you want to handle it more strictly
      // throw new Error('Failed to delete old image from storage.');
    }
  }
}
