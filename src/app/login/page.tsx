'use client';

import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { GraduationCap, Lock, Mail, AlertCircle, LogIn } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.push('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Correo o contraseña incorrectos. Verifica tus credenciales.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1120] p-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-[#1F2937] bg-[#111827] p-8 shadow-2xl">
        {/* Marca */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#3B82F6] text-white shadow-lg shadow-blue-500/25">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">elChalo Horarios</h1>
          <p className="mt-1 text-xs text-slate-400">
            Ingresa con tu cuenta institucional para gestionar o consultar horarios
          </p>
        </div>

        {/* Alerta de Error */}
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="utp@colegio.cl"
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-600 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-600 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#3B82F6] py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {cargando ? 'Verificando acceso...' : 'Iniciar Sesión'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#1F2937] pt-4 text-center text-[11px] text-slate-500">
          Acceso protegido • Administradores UTP y Consulta Docente
        </div>
      </div>
    </div>
  );
}
