
'use server';
import { storage } from '@/lib/firebase/config';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
// Removed MAX_FILE_SIZE_BYTES, MAX_PROFILE_PIC_SIZE_BYTES and related imports

// uploadReceiptImage and deleteReceiptImage functions removed as they are no longer needed.

// uploadProfilePicture and deleteProfilePicture functions removed as they are no longer needed.
