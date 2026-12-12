import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../firebase';
import {
  MAX_APPLIANCE_USERS,
  MAX_USERNAME_LENGTH,
  sanitizeApplianceUsers,
} from '../utils/userHelpers';

const USERS_COLLECTION = 'users';

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

export const signOutUser = () => signOut(auth);

export const subscribeToAuthChanges = (callback) => onAuthStateChanged(auth, callback);

export const loadUserSettings = async (uid) => {
  if (!uid) return null;
  const userDocRef = doc(db, USERS_COLLECTION, uid);
  const snapshot = await getDoc(userDocRef);
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return Array.isArray(data?.applianceUsers) ? data.applianceUsers : null;
};

export const saveUserSettings = async (uid, users) => {
  if (!uid) {
    throw new Error('You must be signed in with Google to save settings.');
  }

  const sanitized = sanitizeApplianceUsers(users);
  if (sanitized.length === 0) {
    throw new Error('At least one username is required.');
  }
  if (sanitized.length > MAX_APPLIANCE_USERS) {
    throw new Error(`You can save at most ${MAX_APPLIANCE_USERS} users.`);
  }
  const hasInvalidName = sanitized.some(
    (user) => !user.name || user.name.length > MAX_USERNAME_LENGTH
  );
  if (hasInvalidName) {
    throw new Error(`Each username must be between 1 and ${MAX_USERNAME_LENGTH} characters.`);
  }

  const userDocRef = doc(db, USERS_COLLECTION, uid);
  const existingSnapshot = await getDoc(userDocRef);
  const existingCreatedAt = existingSnapshot.exists() ? existingSnapshot.data()?.createdAt : null;

  await setDoc(userDocRef, {
    uid,
    applianceUsers: sanitized,
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return sanitized;
};
