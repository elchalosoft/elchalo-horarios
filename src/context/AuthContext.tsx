'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export type RolUsuario = 'superadmin' | 'admin' | 'docente';

export interface PerfilUsuario {
  uid: string;
  email: string;
  nombre: string;
  rol: RolUsuario;
  colegioId: string;
}

interface AuthContextType {
  user: User | null;
  perfil: PerfilUsuario | null;
  cargando: boolean;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  perfil: null,
  cargando: true,
  cerrarSesion: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setPerfil(null);
        setCargando(false);
        return;
      }

      setUser(firebaseUser);

      let datosPerfil: PerfilUsuario = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        nombre: firebaseUser.email?.split('@')[0] || 'Administrador',
        rol: 'superadmin',
        colegioId: 'colegio_demo',
      };

      try {
        const refPerfil = doc(db, 'usuarios', firebaseUser.uid);
        const snap = await getDoc(refPerfil);

        if (snap.exists()) {
          datosPerfil = snap.data() as PerfilUsuario;
        } else {
          await setDoc(refPerfil, datosPerfil);
        }
      } catch (error) {
        console.warn('Usando perfil local por aviso en Firestore:', error);
      }

      setPerfil(datosPerfil);
      setCargando(false);
    });

    return () => unsub();
  }, []);

  const cerrarSesion = async () => {
    await signOut(auth);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, perfil, cargando, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
