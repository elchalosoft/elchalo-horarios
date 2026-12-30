'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  Users,
  BookOpen,
  CalendarRange,
  Settings,
  ArrowRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';





export default function DashboardHomePage() {
  const [totalProfesores, setTotalProfesores] = useState(0);
  const [horasLectivasTotales, setHorasLectivasTotales] = useState(0);
  const [totalCursos, setTotalCursos] = useState(0);
  const [horasMallaTotales, setHorasMallaTotales] = useState(0);
const { perfil } = useAuth();
const colegioId = perfil?.colegioId || 'colegio_demo';

  useEffect(() => {
    const unsubProf = onSnapshot(
      collection(db, 'colegios', colegioId, 'profesores'),
      (snap) => {
        setTotalProfesores(snap.size);
        let horas = 0;
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data.active) horas += Number(data.maxWeeklyTeachingHours || 0);
        });
        setHorasLectivasTotales(horas);
      }
    );

    const unsubCursos = onSnapshot(
      collection(db, 'colegios', colegioId, 'cursos'),
      (snap) => {
        setTotalCursos(snap.size);
        let horasMalla = 0;
        snap.docs.forEach((d) => {
          const malla = d.data().malla || [];
          malla.forEach((m: { horasSemanales?: number }) => {
            horasMalla += Number(m.horasSemanales || 0);
          });
        });
        setHorasMallaTotales(horasMalla);
      }
    );

    return () => {
      unsubProf();
      unsubCursos();
    };
}, [colegioId]);


  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Bienvenida */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              elChalo Horarios • Panel Central
            </span>
            <h1 className="text-2xl font-bold text-white">Resumen Académico</h1>
            <p className="text-sm text-slate-400">
              Estado actual de recursos docentes, cursos y disponibilidad antes de generar horarios.
            </p>
          </div>
          <Link
            href="/dashboard/editor-horario"
            className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
          >
            <CalendarRange className="h-4 w-4" />
            Ir al Editor de Horario
          </Link>
        </div>

        {/* Tarjetas de Métricas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Docentes Activos</span>
              <Users className="h-4 w-4 text-blue-400" />
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{totalProfesores}</p>
            <p className="mt-1 text-xs text-slate-400">
              Capacidad: {horasLectivasTotales} hrs lectivas
            </p>
          </div>

          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Cursos Configurados</span>
              <BookOpen className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{totalCursos}</p>
            <p className="mt-1 text-xs text-slate-400">
              Demanda: {horasMallaTotales} bloques/sem
            </p>
          </div>

          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Balance Horario</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-3xl font-bold text-white">
              {horasLectivasTotales - horasMallaTotales >= 0
                ? `+${horasLectivasTotales - horasMallaTotales}h`
                : `${horasLectivasTotales - horasMallaTotales}h`}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {horasLectivasTotales >= horasMallaTotales
                ? 'Horas docentes suficientes'
                : 'Faltan horas docentes por cubrir'}
            </p>
          </div>

          <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Estado Sistema</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-xl font-bold text-emerald-400">Conectado</p>
            <p className="mt-1 text-xs text-slate-400">Sincronizado con Firebase</p>
          </div>
        </div>
        {/* Flujo de Trabajo Paso a Paso */}
        <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-6">
          <h2 className="mb-4 text-base font-bold text-white">Flujo de Trabajo Recomendado</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Link
              href="/dashboard/configuracion"
              className="group rounded-xl border border-[#1F2937] bg-[#0B1120] p-4 transition hover:border-blue-500/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-bold text-blue-400">
                  Paso 1
                </span>
                <Settings className="h-4 w-4 text-slate-400 group-hover:text-blue-400" />
              </div>
              <h3 className="font-semibold text-white">Configurar Jornadas</h3>
              <p className="mt-1 text-xs text-slate-400">
                Ajusta los bloques de 45 min, recreos y horarios de colación del colegio.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-400">
                Configurar <ArrowRight className="h-3 w-3" />
              </span>
            </Link>

            <Link
              href="/dashboard/profesores"
              className="group rounded-xl border border-[#1F2937] bg-[#0B1120] p-4 transition hover:border-blue-500/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-bold text-blue-400">
                  Paso 2
                </span>
                <Users className="h-4 w-4 text-slate-400 group-hover:text-blue-400" />
              </div>
              <h3 className="font-semibold text-white">Cargar Docentes</h3>
              <p className="mt-1 text-xs text-slate-400">
                Registra profesores, horas lectivas y pinta sus bloques disponibles.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-400">
                Ir a Profesores <ArrowRight className="h-3 w-3" />
              </span>
            </Link>

            <Link
              href="/dashboard/cursos-malla"
              className="group rounded-xl border border-[#1F2937] bg-[#0B1120] p-4 transition hover:border-blue-500/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-bold text-blue-400">
                  Paso 3
                </span>
                <BookOpen className="h-4 w-4 text-slate-400 group-hover:text-blue-400" />
              </div>
              <h3 className="font-semibold text-white">Definir Cursos y Mallas</h3>
              <p className="mt-1 text-xs text-slate-400">
                Crea los cursos y asigna las horas y bloques dobles de cada asignatura.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-400">
                Ir a Mallas <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
