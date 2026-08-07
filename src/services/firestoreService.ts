// src/services/firestoreService.ts
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

export interface DocumentMetadata {
  createdBy: string;
  createdByName: string;
  createdAt: any;
  updatedAt: any;
}

export const getAuthUser = () => {
  return auth().currentUser;
};

export const getMetaData = (): DocumentMetadata => {
  const user = getAuthUser();
  const now = firestore.FieldValue.serverTimestamp();
  const rawName = user?.displayName || (user?.email ? user.email.split('@')[0] : 'User');
  const createdByName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  return {
    createdBy: user?.uid || 'default_user',
    createdByName,
    createdAt: now,
    updatedAt: now,
  };
};

export const getUpdateMetaData = () => {
  return {
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };
};

export const addDocument = async (collectionName: string, data: Record<string, any>): Promise<string> => {
  const meta = getMetaData();
  const docRef = await firestore().collection(collectionName).add({
    ...data,
    ...meta,
  });
  return docRef.id;
};

export const updateDocument = async (collectionName: string, docId: string, data: Record<string, any>): Promise<void> => {
  const meta = getUpdateMetaData();
  await firestore().collection(collectionName).doc(docId).update({
    ...data,
    ...meta,
  });
};

export const deleteDocument = async (collectionName: string, docId: string): Promise<void> => {
  await firestore().collection(collectionName).doc(docId).delete();
};

export const subscribeToUserCollection = (
  collectionName: string,
  onData: (documents: any[]) => void,
  onError?: (error: Error) => void
) => {
  const user = getAuthUser();

  const handleSnapshot = (snapshot: any) => {
    if (!snapshot) {
      onData([]);
      return;
    }
    const list: any[] = [];
    snapshot.forEach((doc: any) => {
      list.push({ id: doc.id, ...doc.data() });
    });
    onData(list);
  };

  if (user?.uid) {
    return firestore()
      .collection(collectionName)
      .where('createdBy', '==', user.uid)
      .onSnapshot(
        handleSnapshot,
        (err) => {
          console.warn(`Fallback query for ${collectionName}:`, err.message);
          return firestore()
            .collection(collectionName)
            .onSnapshot(handleSnapshot, (fallbackErr) => {
              if (onError) onError(fallbackErr);
            });
        }
      );
  }

  return firestore()
    .collection(collectionName)
    .onSnapshot(handleSnapshot, (err) => {
      if (onError) onError(err);
    });
};
