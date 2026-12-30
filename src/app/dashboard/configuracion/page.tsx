'use client';

import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { BloqueJornada, BloqueInstitucional, ConfiguracionColegio, TipoBloque } from '@/types/colegio';
import { DIAS_SEMANA } from '@/types/profesor';
import { Plus, Trash2, Save, Clock, Coffee, Utensils, BookOpen } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';




const BLOQUES_POR_DEFECTO: BloqueJornada[] = [
  { id: 'b1', numero: 1, etiqueta: 'Bloque 1', inicio: '08:00', fin: '08:45', tipo: 'clase' },
  { id: 'b2', numero: 2, etiqueta: 'Bloque 2', inicio: '08:45', fin: '09:30', tipo: 'clase' },
  { id: 'r1', etiqueta: 'Recreo Mañana', inicio: '09:30', fin: '09:45', tipo: 'recreo' },
  { id: 'b3', numero: 3, etiqueta: 'Bloque 3', inicio: '09:45', fin: '10:30', tipo: 'clase' },
  { id: 'b4', numero: 4, etiqueta: 'Bloque 4', inicio: '10:30', fin: '11:15', tipo: 'clase' },
  { id: 'r2', etiqueta: 'Recreo', inicio: '11:15', fin: '11:30', tipo: 'recreo' },
  { id: 'b5', numero: 5, etiqueta: 'Bloque 5', inicio: '11:30', fin: '12:15', tipo: 'clase' },
  { id: 'b6', numero: 6, etiqueta: 'Bloque 6', inicio: '12:15', fin: '13:00', tipo: 'clase' },
  { id: 'c1', etiqueta: 'Colación', inicio: '13:00', fin: '13:45', tipo: 'colacion' },
  { id: 'b7', numero: 7, etiqueta: 'Bloque 7', inicio: '13:45', fin: '14:30', tipo: 'clase' },
  { id: 'b8', numero: 8, etiqueta: 'Bloque 8', inicio: '14:30', fin: '15:15', tipo: 'clase' },
];

export default function ConfiguracionPage() {
  const [nombre, setNombre] = useState('Colegio Demo');
  const [academicYear, setAcademicYear] = useState(2027);
  const [institucionales, setInstitucionales] = useState<BloqueInstitucional[]>([]);
const [instNombre, setInstNombre] = useState('Orientación / Consejo de Curso');
const [instDay, setInstDay] = useState('MONDAY');
const [instStart, setInstStart] = useState(5);
const [instDuration, setInstDuration] = useState(2);
  const [dias, setDias] = useState<string[]>([
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
  ]);
  const [bloques, setBloques] = useState<BloqueJornada[]>(BLOQUES_POR_DEFECTO);
  const [guardando, setGuardando] = useState(false);
const { perfil } = useAuth();
const colegioId = perfil?.colegioId || 'colegio_demo';


  useEffect(() => {
    const cargar = async () => {
      const snap = await getDoc(doc(db, 'colegios', colegioId));
      if (snap.exists()) {
        const data = snap.data() as ConfiguracionColegio;
        setNombre(data.nombre || 'Colegio Demo');
        setAcademicYear(data.academicYear || 2027);
        if (data.diasFuncionamiento) setDias(data.diasFuncionamiento);
        if (data.bloques?.length) setBloques(data.bloques);
        if (data.bloquesInstitucionales) setInstitucionales(data.bloquesInstitucionales); // <--- ADENTRO DE ESTA LLAVE
      }
    };
    cargar();
  }, [colegioId]);



  const toggleDia = (key: string) => {
    setDias((prev) => (prev.includes(key) ? prev.filter((d) => d !== key) : [...prev, key]));
  };

  const renumerarBloques = (lista: BloqueJornada[]) => {
    let contador = 1;
    return lista.map((b) => {
      if (b.tipo === 'clase') {
        const num = contador++;
        return { ...b, numero: num, etiqueta: `Bloque ${num}` };
      }
      const { numero, ...resto } = b;
      return resto;
    });
  };

  const agregarFila = (tipo: TipoBloque) => {
    const ultimo = bloques[bloques.length - 1];
    const inicioSugerido = ultimo ? ultimo.fin : '08:00';
    const nuevaFila: BloqueJornada = {
      id: `item_${Date.now()}`,
      etiqueta: tipo === 'clase' ? 'Bloque' : tipo === 'recreo' ? 'Recreo' : 'Colación',
      inicio: inicioSugerido,
      fin: inicioSugerido,
      tipo,
    };
    setBloques(renumerarBloques([...bloques, nuevaFila]));
  };

  const actualizarFila = (id: string, campo: keyof BloqueJornada, valor: string) => {
    const actualizada = bloques.map((b) => (b.id === id ? { ...b, [campo]: valor } : b));
    setBloques(campo === 'tipo' ? renumerarBloques(actualizada) : actualizada);
  };

  const eliminarFila = (id: string) => {
    setBloques(renumerarBloques(bloques.filter((b) => b.id !== id)));
  };
  const agregarBloqueInstitucional = () => {
    if (!instNombre.trim()) return;
    const nuevo: BloqueInstitucional = {
      id: `inst_${Date.now()}`,
      nombre: instNombre.trim(),
      day: instDay,
      startPeriod: Number(instStart),
      duration: Number(instDuration),
      color: '#84CC16',
    };
    setInstitucionales([...institucionales, nuevo]);
  };

  const eliminarBloqueInstitucional = (id: string) => {
    setInstitucionales(institucionales.filter((item) => item.id !== id));
  };

  const guardarConfiguracion = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const payload: ConfiguracionColegio = {
        nombre: nombre.trim(),
        academicYear: Number(academicYear),
        diasFuncionamiento: dias,
        bloques,
        bloquesInstitucionales: institucionales
      };
      await setDoc(doc(db, 'colegios', colegioId), payload, { merge: true });
      alert('Configuración del establecimiento guardada correctamente.');
    } catch (error) {
      console.error(error);
      alert('Error al guardar la configuración.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100">
      <form onSubmit={guardarConfiguracion} className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              elChalo Horarios
            </span>
            <h1 className="text-2xl font-bold text-white">Configuración del Colegio</h1>
            <p className="text-sm text-slate-400">
              Define la estructura horaria a medida: bloques pedagógicos, recreos y colación.
            </p>
          </div>
          <button
            type="submit"
            disabled={guardando}
            className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {guardando ? 'Guardando...' : 'Guardar Configuración'}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-6 rounded-xl border border-[#1F2937] bg-[#111827] p-5 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Nombre del Establecimiento
              </label>
              <input
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Año Académico
              </label>
              <input
                type="number"
                value={academicYear}
                onChange={(e) => setAcademicYear(Number(e.target.value))}
                className="w-36 rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-400">
              Días de Funcionamiento
            </label>
            <div className="flex flex-wrap gap-2">
              {DIAS_SEMANA.map((d) => {
                const activo = dias.includes(d.key);
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => toggleDia(d.key)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                      activo
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                        : 'border-[#1F2937] bg-[#0B1120] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-400" />
              <h2 className="text-base font-semibold text-white">
                Estructura Diaria ({bloques.filter((b) => b.tipo === 'clase').length} bloques
                pedagógicos)
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => agregarFila('clase')}
                className="flex items-center gap-1.5 rounded-lg bg-blue-500/15 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/25"
              >
                <Plus className="h-3.5 w-3.5" /> Bloque Clase
              </button>
              <button
                type="button"
                onClick={() => agregarFila('recreo')}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/25"
              >
                <Coffee className="h-3.5 w-3.5" /> Recreo
              </button>
              <button
                type="button"
                onClick={() => agregarFila('colacion')}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
              >
                <Utensils className="h-3.5 w-3.5" /> Colación
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {bloques.map((b) => (
              <div
                key={b.id}
                className={`flex flex-wrap items-center gap-3 rounded-lg border p-2.5 ${
                  b.tipo === 'clase'
                    ? 'border-[#1F2937] bg-[#0B1120]'
                    : b.tipo === 'recreo'
                    ? 'border-amber-500/30 bg-amber-500/5'
                    : 'border-emerald-500/30 bg-emerald-500/5'
                }`}
              >
                <span className="flex w-8 justify-center text-slate-400">
                  {b.tipo === 'clase' && <BookOpen className="h-4 w-4 text-blue-400" />}
                  {b.tipo === 'recreo' && <Coffee className="h-4 w-4 text-amber-400" />}
                  {b.tipo === 'colacion' && <Utensils className="h-4 w-4 text-emerald-400" />}
                </span>

                <input
                  value={b.etiqueta}
                  onChange={(e) => actualizarFila(b.id, 'etiqueta', e.target.value)}
                  className="min-w-[140px] flex-1 rounded-md border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                />

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <input
                    type="time"
                    value={b.inicio}
                    onChange={(e) => actualizarFila(b.id, 'inicio', e.target.value)}
                    className="rounded-md border border-[#1F2937] bg-[#111827] px-2 py-1 text-white"
                  />
                  <span>a</span>
                  <input
                    type="time"
                    value={b.fin}
                    onChange={(e) => actualizarFila(b.id, 'fin', e.target.value)}
                    className="rounded-md border border-[#1F2937] bg-[#111827] px-2 py-1 text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => eliminarFila(b.id)}
                  className="rounded-md p-1.5 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
                {/* Bloques Institucionales Globales (Todos los cursos) */}
        <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-5">
          <h2 className="text-base font-semibold text-white">
            Bloques Institucionales Globales (Aplican a todos los cursos)
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            Reserva horarios fijos para actividades simultáneas (ej. Consejo de Curso, Talleres JEC,
            Pastoral) para que el generador no ubique clases ahí.
          </p>

          <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-[#1F2937] bg-[#0B1120] p-3.5 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-[11px] text-slate-400">Actividad</label>
              <input
                value={instNombre}
                onChange={(e) => setInstNombre(e.target.value)}
                placeholder="Ej. Orientación / Consejo de Curso"
                className="w-full rounded-md border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] text-slate-400">Día</label>
              <select
                value={instDay}
                onChange={(e) => setInstDay(e.target.value)}
                className="w-full rounded-md border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs text-white"
              >
                {DIAS_SEMANA.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] text-slate-400">Desde Bloque</label>
              <input
                type="number"
                min={1}
                max={12}
                value={instStart}
                onChange={(e) => setInstStart(Number(e.target.value))}
                className="w-full rounded-md border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] text-slate-400">Duración (hrs)</label>
              <input
                type="number"
                min={1}
                max={4}
                value={instDuration}
                onChange={(e) => setInstDuration(Number(e.target.value))}
                className="w-full rounded-md border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div className="flex items-end sm:col-span-1">
              <button
                type="button"
                onClick={agregarBloqueInstitucional}
                className="flex h-8 w-full items-center justify-center rounded-md bg-emerald-600 text-white hover:bg-emerald-500"
                title="Agregar bloqueo"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {institucionales.map((inst) => {
              const diaLabel = DIAS_SEMANA.find((d) => d.key === inst.day)?.label || inst.day;
              return (
                <div
                  key={inst.id}
                  className="flex items-center justify-between rounded-lg border border-lime-500/30 bg-lime-500/10 px-3.5 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-lime-300">{inst.nombre}</span>
                    <span className="ml-2 text-slate-300">
                      • {diaLabel} (Bloques {inst.startPeriod} al{' '}
                      {inst.startPeriod + inst.duration - 1})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => eliminarBloqueInstitucional(inst.id)}
                    className="rounded p-1 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </div>
  );
}
