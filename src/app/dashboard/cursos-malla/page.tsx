'use client';

import React, { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AsignaturaMalla, Curso } from '@/types/colegio';
import { Plus, Trash2, BookOpen, FlaskConical } from 'lucide-react';
import { PLANTILLAS_MINEDUC } from '@/lib/mallasMineduc';
import { Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';


const { perfil } = useAuth();
const colegioId = perfil?.colegioId || 'colegio_demo';


const COLORES_SUGERIDOS = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#EF4444',
  '#84CC16',
];

export default function CursosMallaPage() {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoSeleccionado, setCursoSeleccionado] = useState<Curso | null>(null);

  const [nombreCurso, setNombreCurso] = useState('');
  const [nivelCurso, setNivelCurso] = useState('Enseñanza Media');
  const [salaCurso, setSalaCurso] = useState('');

  const [asigNombre, setAsigNombre] = useState('');
  const [asigColor, setAsigColor] = useState(COLORES_SUGERIDOS[0]);
  const [asigHoras, setAsigHoras] = useState(6);
  const [asigPatron, setAsigPatron] = useState('2, 2, 2');
  const [asigLab, setAsigLab] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'colegios', colegioId, 'cursos'), orderBy('nombre', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      const lista = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Curso, 'id'>),
      }));
      setCursos(lista);
      if (cursoSeleccionado) {
        const actualizado = lista.find((c) => c.id === cursoSeleccionado.id) || null;
        setCursoSeleccionado(actualizado);
      } else if (lista.length > 0) {
        setCursoSeleccionado(lista[0]);
      }
    });
    return () => unsub();
}, [colegioId, cursoSeleccionado?.id]);

  const crearCurso = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreCurso.trim()) return;
    const nuevo: Omit<Curso, 'id'> = {
      nombre: nombreCurso.trim(),
      nivel: nivelCurso,
      jornada: 'completa',
      sala: salaCurso.trim() || `Sala ${nombreCurso.trim()}`,
      malla: [],
    };
    const ref = await addDoc(collection(db, 'colegios', colegioId, 'cursos'), nuevo);
    setCursoSeleccionado({ id: ref.id, ...nuevo });
    setNombreCurso('');
    setSalaCurso('');
  };

  const eliminarCurso = async (id: string) => {
    if (!confirm('¿Eliminar este curso y toda su malla curricular?')) return;
    await deleteDoc(doc(db, 'colegios', colegioId, 'cursos', id));
    if (cursoSeleccionado?.id === id) setCursoSeleccionado(null);
  };

  const agregarAsignatura = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cursoSeleccionado?.id || !asigNombre.trim()) return;

    const patronArray = asigPatron
      .split(',')
      .map((n) => Number(n.trim()))
      .filter((n) => n > 0);

    const nuevaAsig: AsignaturaMalla = {
      id: `asig_${Date.now()}`,
      nombre: asigNombre.trim(),
      color: asigColor,
      horasSemanales: Number(asigHoras),
      blockPattern: patronArray.length ? patronArray : [Number(asigHoras)],
      requiereLaboratorio: asigLab,
    };

    const mallaActualizada = [...(cursoSeleccionado.malla || []), nuevaAsig];
    await updateDoc(doc(db, 'colegios', colegioId, 'cursos', cursoSeleccionado.id), {
      malla: mallaActualizada,
    });

    setAsigNombre('');
    setAsigLab(false);
  };

  const eliminarAsignatura = async (asigId: string) => {
    if (!cursoSeleccionado?.id) return;
    const mallaActualizada = cursoSeleccionado.malla.filter((a) => a.id !== asigId);
    await updateDoc(doc(db, 'colegios', colegioId, 'cursos', cursoSeleccionado.id), {
      malla: mallaActualizada,
    });
  };

  const importarPlantillaMineduc = async (plantillaId: string) => {
  if (!cursoSeleccionado?.id || !plantillaId) return;
  const plantilla = PLANTILLAS_MINEDUC.find((p) => p.id === plantillaId);
  if (!plantilla) return;

  if (
    cursoSeleccionado.malla?.length > 0 &&
    !confirm('Esto reemplazará la malla actual de este curso por la plantilla MINEDUC. ¿Continuar?')
  ) {
    return;
  }

  const nuevasAsignaturas: AsignaturaMalla[] = plantilla.asignaturas.map((a, idx) => ({
    ...a,
    id: `mineduc_${Date.now()}_${idx}`,
  }));

  await updateDoc(doc(db, 'colegios', colegioId, 'cursos', cursoSeleccionado.id), {
    malla: nuevasAsignaturas,
  });
};


  const totalHorasMalla =
    cursoSeleccionado?.malla.reduce((acc, item) => acc + item.horasSemanales, 0) || 0;

  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
            elChalo Horarios
          </span>
          <h1 className="text-2xl font-bold text-white">Cursos y Malla Curricular</h1>
          <p className="text-sm text-slate-400">
            Define los cursos, salas base y distribución de bloques semanales por asignatura.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Columna Izquierda: Lista y Creación de Cursos */}
          <div className="space-y-4 lg:col-span-4">
            <form
              onSubmit={crearCurso}
              className="space-y-3 rounded-xl border border-[#1F2937] bg-[#111827] p-4"
            >
              <h2 className="text-sm font-semibold text-white">Agregar Nuevo Curso</h2>
              <input
                required
                value={nombreCurso}
                onChange={(e) => setNombreCurso(e.target.value)}
                placeholder="Ej. 1° Medio A o 7° Básico B"
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={nivelCurso}
                  onChange={(e) => setNivelCurso(e.target.value)}
                  className="rounded-lg border border-[#1F2937] bg-[#0B1120] px-2.5 py-2 text-xs text-white"
                >
                  <option value="Enseñanza Básica">Enseñanza Básica</option>
                  <option value="Enseñanza Media">Enseñanza Media</option>
                </select>
                <input
                  value={salaCurso}
                  onChange={(e) => setSalaCurso(e.target.value)}
                  placeholder="Sala (Ej. Sala 104)"
                  className="rounded-lg border border-[#1F2937] bg-[#0B1120] px-2.5 py-2 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#3B82F6] py-2 text-xs font-semibold text-white hover:bg-blue-600"
              >
                <Plus className="h-4 w-4" /> Crear Curso
              </button>
            </form>

            {/* Listado de Cursos */}
            <div className="space-y-2">
              {cursos.map((curso) => {
                const activo = cursoSeleccionado?.id === curso.id;
                const horas = curso.malla?.reduce((a, b) => a + b.horasSemanales, 0) || 0;
                return (
                  <div
                    key={curso.id}
                    onClick={() => setCursoSeleccionado(curso)}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition ${
                      activo
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-[#1F2937] bg-[#111827] hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-white">{curso.nombre}</p>
                      <p className="text-xs text-slate-400">
                        {curso.sala} • {horas} hrs asignadas
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (curso.id) eliminarCurso(curso.id);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Columna Derecha: Malla del Curso Seleccionado */}
          <div className="lg:col-span-8">
            {cursoSeleccionado ? (
              <div className="space-y-5 rounded-xl border border-[#1F2937] bg-[#111827] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2937] pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Malla Curricular: {cursoSeleccionado.nombre}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Sala base: {cursoSeleccionado.sala} • Nivel: {cursoSeleccionado.nivel}
                    </p>
                  </div>
                  <div className="rounded-lg bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-300">
                    Total Malla: {totalHorasMalla} bloques/sem
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
  <div className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1">
    <Sparkles className="h-3.5 w-3.5 text-blue-400" />
    <select
      defaultValue=""
      onChange={(e) => {
        importarPlantillaMineduc(e.target.value);
        e.target.value = '';
      }}
      className="bg-transparent text-xs font-medium text-blue-300 focus:outline-none"
    >
      <option value="" disabled className="bg-[#111827] text-slate-400">
        Importar Malla MINEDUC...
      </option>
      {PLANTILLAS_MINEDUC.map((p) => (
        <option key={p.id} value={p.id} className="bg-[#111827] text-white">
          {p.titulo}
        </option>
      ))}
    </select>
  </div>

  <div className="rounded-lg bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-300">
    Total Malla: {totalHorasMalla} bloques/sem
  </div>
</div>

                </div>

                {/* Formulario Agregar Asignatura */}
                <form
                  onSubmit={agregarAsignatura}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-[#1F2937] bg-[#0B1120] p-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] text-slate-400">Asignatura *</label>
                    <input
                      required
                      value={asigNombre}
                      onChange={(e) => setAsigNombre(e.target.value)}
                      placeholder="Ej. Matemática"
                      className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] text-slate-400">Hrs/Sem</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={asigHoras}
                      onChange={(e) => setAsigHoras(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Patrón Bloques
                    </label>
                    <input
                      value={asigPatron}
                      onChange={(e) => setAsigPatron(e.target.value)}
                      placeholder="Ej. 2, 2, 2"
                      className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] text-slate-400">Color Tarjeta</label>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {COLORES_SUGERIDOS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAsigColor(c)}
                          style={{ backgroundColor: c }}
                          className={`h-5 w-5 rounded-full transition ${
                            asigColor === c
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0B1120]'
                              : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 sm:col-span-12">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={asigLab}
                        onChange={(e) => setAsigLab(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-800 text-blue-500"
                      />
                      Requiere sala especial / laboratorio
                    </label>

                    <button
                      type="submit"
                      className="flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
                    >
                      <Plus className="h-3.5 w-3.5" /> Añadir a Malla
                    </button>
                  </div>
                </form>

                {/* Lista de Asignaturas del Curso */}
                <div className="space-y-2">
                  {cursoSeleccionado.malla?.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-[#1F2937] bg-[#0B1120] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-8 w-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{item.nombre}</span>
                            {item.requiereLaboratorio && (
                              <span className="inline-flex items-center gap-1 rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                                <FlaskConical className="h-3 w-3" /> Lab/Especial
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">
                            Distribución: {item.blockPattern.map((p) => `${p}h`).join(' + ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200">
                          {item.horasSemanales} hrs
                        </span>
                        <button
                          type="button"
                          onClick={() => eliminarAsignatura(item.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {(!cursoSeleccionado.malla || cursoSeleccionado.malla.length === 0) && (
                    <div className="rounded-xl border border-dashed border-[#1F2937] py-10 text-center text-xs text-slate-500">
                      Este curso aún no tiene asignaturas. Añade la primera arriba.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-[#1F2937] bg-[#111827]/50 p-8 text-center text-slate-500">
                <BookOpen className="mb-2 h-8 w-8 text-slate-600" />
                <p className="text-sm">
                  Selecciona o crea un curso a la izquierda para editar su malla
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
