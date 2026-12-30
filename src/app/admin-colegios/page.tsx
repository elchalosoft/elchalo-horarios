'use client';

import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { db } from '@/lib/firebase';
import { useAuth, PerfilUsuario, RolUsuario } from '@/context/AuthContext';
import {
  Building2,
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  ArrowRightLeft,
  KeyRound,
} from 'lucide-react';

interface ColegioItem {
  id: string;
  nombre: string;
  academicYear: number;
  activo?: boolean;
}

export default function AdminColegiosPage() {
  const { perfil } = useAuth();
  const [colegios, setColegios] = useState<ColegioItem[]>([]);
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([]);

  // Formulario nuevo colegio
  const [nuevoColegioId, setNuevoColegioId] = useState('');
  const [nuevoColegioNombre, setNuevoColegioNombre] = useState('');
  const [nuevoColegioAnio, setNuevoColegioAnio] = useState(2027);

  // Formulario nueva cuenta de usuario
  const [userNombre, setUserNombre] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRol, setUserRol] = useState<RolUsuario>('admin');
  const [userColegioId, setUserColegioId] = useState('');
  const [creandoUsuario, setCreandoUsuario] = useState(false);

  useEffect(() => {
    const unsubCol = onSnapshot(collection(db, 'colegios'), (snap) => {
      const lista = snap.docs.map((d) => ({
        id: d.id,
        nombre: d.data().nombre || d.id,
        academicYear: d.data().academicYear || 2027,
        activo: d.data().activo !== false,
      }));
      setColegios(lista);
      if (lista.length > 0 && !userColegioId) {
        setUserColegioId(lista[0].id);
      }
    });

    const qUsers = query(collection(db, 'usuarios'), orderBy('email', 'asc'));
    const unsubUsers = onSnapshot(qUsers, (snap) => {
      setUsuarios(snap.docs.map((d) => d.data() as PerfilUsuario));
    });

    return () => {
      unsubCol();
      unsubUsers();
    };
  }, [userColegioId]);

  // Limpia el ID del colegio (ej: "Liceo Marítimo" -> "liceo_maritimo")
  const formatearSlug = (texto: string) =>
    texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

  const crearColegio = async (e: React.FormEvent) => {
    e.preventDefault();
    const idLimpio = formatearSlug(nuevoColegioId || nuevoColegioNombre);
    if (!idLimpio || !nuevoColegioNombre.trim()) return;

    await setDoc(
      doc(db, 'colegios', idLimpio),
      {
        nombre: nuevoColegioNombre.trim(),
        academicYear: Number(nuevoColegioAnio),
        activo: true,
        diasFuncionamiento: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
      },
      { merge: true }
    );

    setUserColegioId(idLimpio);
    setNuevoColegioId('');
    setNuevoColegioNombre('');
    alert(`Establecimiento "${nuevoColegioNombre}" creado con ID: ${idLimpio}`);
  };

  // Crea cuenta en Firebase Auth usando una app secundaria para NO cerrar tu sesión
  const crearCuentaUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userColegioId || !userEmail || userPassword.length < 6) {
      alert('Completa todos los campos (la contraseña debe tener al menos 6 caracteres).');
      return;
    }

    setCreandoUsuario(true);
    const appSecundariaNombre = `secundaria_${Date.now()}`;
    try {
      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      };

      const appSecundaria =
        getApps().find((a) => a.name === appSecundariaNombre) ||
        initializeApp(firebaseConfig, appSecundariaNombre);

      const authSecundario = getAuth(appSecundaria);
      const credencial = await createUserWithEmailAndPassword(
        authSecundario,
        userEmail.trim(),
        userPassword
      );

      const nuevoPerfil: PerfilUsuario = {
        uid: credencial.user.uid,
        email: userEmail.trim(),
        nombre: userNombre.trim() || userEmail.split('@')[0],
        rol: userRol,
        colegioId: userColegioId,
      };

      await setDoc(doc(db, 'usuarios', credencial.user.uid), nuevoPerfil);
      await deleteApp(appSecundaria);

      setUserNombre('');
      setUserEmail('');
      setUserPassword('');
      alert(`Cuenta creada con éxito para ${nuevoPerfil.email} en ${userColegioId}.`);
    } catch (error: unknown) {
      console.error(error);
      const msg = error instanceof Error ? error.message : 'Error al crear la cuenta.';
      alert(`No se pudo crear el usuario: ${msg}`);
    } finally {
      setCreandoUsuario(false);
    }
  };

  // Permite que tú (Super Admin) cambies tu colegio activo con un clic para administrarlo
  const cambiarMiColegioActivo = async (colegioIdDestino: string) => {
    if (!perfil?.uid) return;
    await updateDoc(doc(db, 'usuarios', perfil.uid), {
      colegioId: colegioIdDestino,
    });
    window.location.href = '/dashboard';
  };

  if (perfil?.rol !== 'superadmin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1120] p-6 text-slate-400">
        Acceso exclusivo para el Super Administrador de elChalo Horarios.
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <ShieldCheck className="h-4 w-4" /> Super Administrador • elChalo Horarios
          </span>
          <h1 className="text-2xl font-bold text-white">Gestión Multi-Colegio y Accesos</h1>
          <p className="text-sm text-slate-400">
            Crea nuevos establecimientos, genera credenciales para Jefes de UTP y cambia de colegio
            para dar soporte.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Tarjeta 1: Crear Nuevo Colegio */}
          <form
            onSubmit={crearColegio}
            className="space-y-4 rounded-xl border border-[#1F2937] bg-[#111827] p-5"
          >
            <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3">
              <Building2 className="h-5 w-5 text-blue-400" />
              <h2 className="text-base font-bold text-white">1. Registrar Nuevo Colegio</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Nombre Oficial del Establecimiento *
              </label>
              <input
                required
                value={nuevoColegioNombre}
                onChange={(e) => {
                  setNuevoColegioNombre(e.target.value);
                  setNuevoColegioId(formatearSlug(e.target.value));
                }}
                placeholder="Ej. Liceo Marítimo de Chonchi"
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">
                  ID Único en Base de Datos (sin espacios)
                </label>
                <input
                  required
                  value={nuevoColegioId}
                  onChange={(e) => setNuevoColegioId(formatearSlug(e.target.value))}
                  placeholder="liceo_maritimo_chonchi"
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 font-mono text-xs text-blue-300 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Año Escolar</label>
                <input
                  type="number"
                  value={nuevoColegioAnio}
                  onChange={(e) => setNuevoColegioAnio(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#3B82F6] py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
            >
              <Building2 className="h-4 w-4" /> Crear Establecimiento
            </button>
          </form>

          {/* Tarjeta 2: Crear Cuenta UTP / Docente */}
          <form
            onSubmit={crearCuentaUsuario}
            className="space-y-4 rounded-xl border border-[#1F2937] bg-[#111827] p-5"
          >
            <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3">
              <UserPlus className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">
                2. Crear Cuenta UTP o Docente
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Colegio Asignado *</label>
                <select
                  required
                  value={userColegioId}
                  onChange={(e) => setUserColegioId(e.target.value)}
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-xs text-white"
                >
                  {colegios.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">Permisos / Rol *</label>
                <select
                  value={userRol}
                  onChange={(e) => setUserRol(e.target.value as RolUsuario)}
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-xs text-white"
                >
                  <option value="admin">Administrador Colegio (UTP)</option>
                  <option value="docente">Consulta Docente (Solo lectura)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Nombre *</label>
                <input
                  required
                  value={userNombre}
                  onChange={(e) => setUserNombre(e.target.value)}
                  placeholder="Ej. Jefe UTP"
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Correo Acceso *</label>
                <input
                  type="email"
                  required
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder="utp@liceo.cl"
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Contraseña (mín 6) *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Clave2027"
                  className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creandoUsuario}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {creandoUsuario ? 'Generando credenciales...' : 'Crear Usuario y Asignar Colegio'}
            </button>
          </form>
        </div>

        {/* Tabla de Colegios Activos con Cambio Rápido */}
        <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
          <h2 className="mb-4 text-base font-bold text-white">
            Establecimientos Registrados ({colegios.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {colegios.map((col) => {
              const esActual = perfil?.colegioId === col.id;
              return (
                <div
                  key={col.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    esActual
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-[#1F2937] bg-[#0B1120]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-slate-400">{col.id}</span>
                      {esActual && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Activo ahora
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-bold text-white">{col.nombre}</p>
                    <p className="text-xs text-slate-400">
                      Usuarios asignados: {usuarios.filter((u) => u.colegioId === col.id).length}
                    </p>
                  </div>

                  {!esActual && (
                    <button
                      type="button"
                      onClick={() => cambiarMiColegioActivo(col.id)}
                      className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#111827] py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 hover:text-blue-400"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" /> Administrar este colegio
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
