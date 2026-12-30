'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useRouter, usePathname } from 'next/navigation';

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
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setPerfil(null);
        setCargando(false);
        if (pathname.startsWith('/dashboard')) {
          router.push('/login');
        }
        return;
      }

      setUser(firebaseUser);
      const refPerfil = doc(db, 'usuarios', firebaseUser.uid);
      const snap = await getDoc(refPerfil);

      let datosPerfil: PerfilUsuario;
      if (snap.exists()) {
        datosPerfil = snap.data() as PerfilUsuario;
      } else {
        // Primer inicio de sesión: crea perfil administrador por defecto
const esMiCorreo = firebaseUser.email === 'elchalocorp@gmail.com'; // <-- Pon aquí tu correo real
datosPerfil = {
  uid: firebaseUser.uid,
  email: firebaseUser.email || '',
  nombre: firebaseUser.email?.split('@')[0] || 'Usuario',
  rol: esMiCorreo ? 'superadmin' : 'admin',
  colegioId: 'colegio_demo',
};

        await setDoc(refPerfil, datosPerfil);
      }

      setPerfil(datosPerfil);
      setCargando(false);

      // Restringir rutas de edición si el rol es 'docente' (solo lectura)
      const rutasSoloAdmin = [
        '/dashboard/configuracion',
        '/dashboard/profesores',
        '/dashboard/cursos-malla',
        '/dashboard/editor-horario',
      ];
      if (datosPerfil.rol === 'docente' && rutasSoloAdmin.some((r) => pathname.startsWith(r))) {
        router.push('/dashboard/reportes');
      }
    });

    return () => unsub();
  }, [pathname, router]);

  const cerrarSesion = async () => {
    await signOut(auth);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, perfil, cargando, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
