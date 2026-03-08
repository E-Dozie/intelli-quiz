import { db, auth } from './firebase';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';

export interface Note {
  id?: string;
  title: string;
  content: string;
  userId: string;
}

const notesCollection = collection(db, 'notes');

export const getNotes = async (): Promise<Note[]> => {
  const user = auth.currentUser;

  if (!user) {
    return [];
  }

  const q = query(notesCollection, where('userId', '==', user.uid));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Note));
};

export const addNote = async (note: Omit<Note, 'id' | 'userId'>): Promise<Note> => {
  const user = auth.currentUser;

  if (!user) {
    throw new Error('User not authenticated');
  }

  const newNote = { ...note, userId: user.uid };
  const docRef = await addDoc(notesCollection, newNote);
  return { id: docRef.id, ...newNote };
};

export const updateNote = async (id: string, note: Partial<Note>): Promise<void> => {
  const noteDoc = doc(db, 'notes', id);
  await updateDoc(noteDoc, note);
};

export const deleteNote = async (id: string): Promise<void> => {
  const noteDoc = doc(db, 'notes', id);
  await deleteDoc(noteDoc);
};
