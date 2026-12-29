import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAwm-Nl6A2Yt_vUwBkVMvxl8WhXl2WwSqM",
  authDomain: "elchalo-horarios.firebaseapp.com",
  projectId: "elchalo-horarios",
  storageBucket: "elchalo-horarios.firebasestorage.app",
  messagingSenderId: "424496686496",
  appId: "1:424496686496:web:376032418a9c0a703c70c5"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);

