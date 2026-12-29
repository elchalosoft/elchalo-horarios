'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { generarHorarioAutomatico } from '@/lib/generadorAutomatico';
import { Wand2 } from 'lucide-react';
import { db } from '@/lib/firebase';
import { ConfiguracionColegio, Curso, AsignaturaMalla } from '@/types/colegio';
import { Profesor, DIAS_SEMANA } from '@/types/profesor';
import { BloqueAsignado, validarAsignacionBloque } from '@/types/horario';
import {
  Lock,
  Unlock,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  GripVertical,
  Coffee,
  Utensils,
} from 'lucide-react';

const COLEGIO_ID = 'colegio_demo';

export default function EditorHorarioPage() {
  const [config, setConfig] = useState<ConfiguracionColegio | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [bloquesAsignados, setBloquesAsignados] = useState<BloqueAsignado[]>([]);

  const [cursoIdActivo, setCursoIdActivo] = useState<string>('');
  const [profesorSeleccionadoId, setProfesorSeleccionadoId] = useState<string>('');
  const [duracionArrastre, setDuracionArrastre] = useState<number>(1);
  const [asignaturaArrastrada, setAsignaturaArrastrada] = useState<AsignaturaMalla | null>(null);
  const [celdaHover, setCeldaHover] = useState<{ day: string; period: number } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tipo: 'valido' | 'advertencia' | 'conflicto';
    texto: string;
  } | null>(null);

  useEffect(() => {
    getDoc(doc(db, 'colegios', COLEGIO_ID)).then((snap) => {
      if (snap.exists()) setConfig(snap.data() as ConfiguracionColegio);
    });

    const unsubCursos = onSnapshot(collection(db, 'colegios', COLEGIO_ID, 'cursos'), (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Curso, 'id'>) }));
      setCursos(lista);
      if (lista.length > 0 && !cursoIdActivo) setCursoIdActivo(lista[0].id || '');
    });

    const unsubProf = onSnapshot(collection(db, 'colegios', COLEGIO_ID, 'profesores'), (snap) => {
      const lista = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Profesor, 'id'>) }))
        .filter((p) => p.active);
      setProfesores(lista);
      if (lista.length > 0 && !profesorSeleccionadoId) {
        setProfesorSeleccionadoId(lista[0].id || '');
      }
    });

    const unsubHorarios = onSnapshot(
      collection(db, 'colegios', COLEGIO_ID, 'horarios'),
      (snap) => {
        const lista = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BloqueAsignado, 'id'>),
        }));
        setBloquesAsignados(lista);
      }
    );

    return () => {
      unsubCursos();
      unsubProf();
      unsubHorarios();
    };
  }, [cursoIdActivo, profesorSeleccionadoId]);

  const cursoActivo = useMemo(
    () => cursos.find((c) => c.id === cursoIdActivo) || null,
    [cursos, cursoIdActivo]
  );

  const profesorActivo = useMemo(
    () => profesores.find((p) => p.id === profesorSeleccionadoId) || null,
    [profesores, profesorSeleccionadoId]
  );

  const diasActivos = useMemo(() => {
    const keys = config?.diasFuncionamiento || [
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
    ];
    return DIAS_SEMANA.filter((d) => keys.includes(d.key));
  }, [config]);

  const filasJornada = useMemo(() => {
    if (config?.bloques?.length) return config.bloques;
    return Array.from({ length: 8 }, (_, i) => ({
      id: `b${i + 1}`,
      numero: i + 1,
      etiqueta: `Bloque ${i + 1}`,
      inicio: '',
      fin: '',
      tipo: 'clase' as const,
    }));
  }, [config]);

  const numerosBloquesClase = useMemo(
    () => filasJornada.filter((b) => b.tipo === 'clase' && b.numero).map((b) => b.numero!),
    [filasJornada]
  );

  const bloquesDelCurso = useMemo(
    () => bloquesAsignados.filter((b) => b.courseId === cursoIdActivo),
    [bloquesAsignados, cursoIdActivo]
  );

  const handleDropEnCelda = async (day: string, period: number) => {
    setCeldaHover(null);
    if (!asignaturaArrastrada || !cursoActivo?.id || !profesorActivo?.id) return;

    const resultado = validarAsignacionBloque({
      day,
      startPeriod: period,
      duration: duracionArrastre,
      courseId: cursoActivo.id,
      teacher: profesorActivo,
      room: cursoActivo.sala,
      todosLosBloques: bloquesAsignados,
      bloquesClaseDisponibles: numerosBloquesClase,
    });

    setFeedbackBanner({ tipo: resultado.estado, texto: resultado.mensaje });
    if (resultado.estado === 'conflicto') return;

    const nuevoBloque: Omit<BloqueAsignado, 'id'> = {
      courseId: cursoActivo.id,
      courseName: cursoActivo.nombre,
      subjectId: asignaturaArrastrada.id,
      subjectName: asignaturaArrastrada.nombre,
      color: asignaturaArrastrada.color,
      teacherId: profesorActivo.id,
      teacherName: profesorActivo.name,
      room: cursoActivo.sala,
      day,
      startPeriod: period,
      duration: duracionArrastre,
      locked: false,
    };

    await addDoc(collection(db, 'colegios', COLEGIO_ID, 'horarios'), nuevoBloque);
    setAsignaturaArrastrada(null);
  };

  const toggleCandado = async (bloque: BloqueAsignado) => {
    if (!bloque.id) return;
    await updateDoc(doc(db, 'colegios', COLEGIO_ID, 'horarios', bloque.id), {
      locked: !bloque.locked,
    });
  };

  const eliminarBloque = async (bloque: BloqueAsignado) => {
    if (!bloque.id || bloque.locked) return;
    await deleteDoc(doc(db, 'colegios', COLEGIO_ID, 'horarios', bloque.id));
  };
    const [generandoAuto, setGenerandoAuto] = useState(false);

  const ejecutarGeneradorAutomatico = async () => {
    if (
      !confirm(
        'Se generará el horario automático para todos los cursos respetando los bloques con candado. ¿Continuar?'
      )
    ) {
      return;
    }

    setGenerandoAuto(true);
    try {
      const bloquesConCandado = bloquesAsignados.filter((b) => b.locked);
      const bloquesSinCandado = bloquesAsignados.filter((b) => !b.locked);

      const { generados, sinAsignar } = generarHorarioAutomatico({
        cursos,
        profesores,
        bloquesFijos: bloquesConCandado,
        diasActivos: diasActivos.map((d) => d.key),
        bloquesClase: numerosBloquesClase,
      });

      const batch = writeBatch(db);

      // Eliminar los bloques anteriores que no tenían candado
      bloquesSinCandado.forEach((b) => {
        if (b.id) batch.delete(doc(db, 'colegios', COLEGIO_ID, 'horarios', b.id));
      });

      // Guardar los nuevos bloques generados
      generados.forEach((nuevo) => {
        const ref = doc(collection(db, 'colegios', COLEGIO_ID, 'horarios'));
        batch.set(ref, nuevo);
      });

      await batch.commit();

      if (sinAsignar.length > 0) {
        setFeedbackBanner({
          tipo: 'advertencia',
          texto: `Se asignaron ${generados.length} bloques. Quedaron ${sinAsignar.length} pendientes (${sinAsignar[0]}).`,
        });
      } else {
        setFeedbackBanner({
          tipo: 'valido',
          texto: `¡Horario generado con éxito! Se ubicaron ${generados.length} bloques sin ningún tope.`,
        });
      }
    } catch (error) {
      console.error(error);
      setFeedbackBanner({
        tipo: 'conflicto',
        texto: 'Ocurrió un error al guardar el horario automático en Firebase.',
      });
    } finally {
      setGenerandoAuto(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Encabezado y Selectores Principales */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              elChalo Horarios • Constructor Visual
            </span>
            <h1 className="text-2xl font-bold text-white">Editor de Horario Semanal</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Curso Activo</label>
              <select
                value={cursoIdActivo}
                onChange={(e) => setCursoIdActivo(e.target.value)}
                className="rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm font-medium text-white focus:border-blue-500 focus:outline-none"
              >
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.sala})
                  </option>
                ))}
              </select>
                          <div className="pt-4">
              <button
                type="button"
                onClick={ejecutarGeneradorAutomatico}
                disabled={generandoAuto}
                className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-600 disabled:opacity-50"
              >
                <Wand2 className="h-4 w-4" />
                {generandoAuto ? 'Calculando...' : 'Generar Automático'}
              </button>
            </div>

            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Docente que se asignará
              </label>
              <select
                value={profesorSeleccionadoId}
                onChange={(e) => setProfesorSeleccionadoId(e.target.value)}
                className="rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm font-medium text-white focus:border-blue-500 focus:outline-none"
              >
                {profesores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.specialties.join(', ')})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Banner de Feedback en Tiempo Real */}
        {feedbackBanner && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
              feedbackBanner.tipo === 'valido'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : feedbackBanner.tipo === 'advertencia'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-red-500/40 bg-red-500/10 text-red-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackBanner.tipo === 'valido' && <CheckCircle2 className="h-4 w-4" />}
              {feedbackBanner.tipo === 'advertencia' && <AlertTriangle className="h-4 w-4" />}
              {feedbackBanner.tipo === 'conflicto' && <XCircle className="h-4 w-4" />}
              <span>{feedbackBanner.texto}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-slate-400 hover:text-white"
            >
              Cerrar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Panel Izquierdo: Asignaturas Arrastrables del Curso */}
          <div className="space-y-4 rounded-xl border border-[#1F2937] bg-[#111827] p-4 lg:col-span-3">
            <div>
              <h2 className="text-sm font-bold text-white">Asignaturas del Curso</h2>
              <p className="text-xs text-slate-400">
                Elige bloque simple o doble y arrastra hacia la grilla.
              </p>
            </div>

            {/* Selector de duración (1 o 2 bloques) */}
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#0B1120] p-1">
              <button
                type="button"
                onClick={() => setDuracionArrastre(1)}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  duracionArrastre === 1
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                1 Bloque (Simple)
              </button>
              <button
                type="button"
                onClick={() => setDuracionArrastre(2)}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  duracionArrastre === 2
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                2 Bloques (Doble)
              </button>
            </div>

            {/* Tarjetas Arrastrables */}
            <div className="space-y-2.5">
              {cursoActivo?.malla?.map((asig) => {
                const asignadas = bloquesDelCurso
                  .filter((b) => b.subjectId === asig.id)
                  .reduce((acc, b) => acc + b.duration, 0);
                const completa = asignadas >= asig.horasSemanales;

                return (
                  <div
                    key={asig.id}
                    draggable
                    onDragStart={() => setAsignaturaArrastrada(asig)}
                    onDragEnd={() => {
                      setAsignaturaArrastrada(null);
                      setCeldaHover(null);
                    }}
                    className="flex cursor-grab items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B1120] p-3 transition hover:border-blue-500/60 active:cursor-grabbing"
                  >
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="h-4 w-4 text-slate-500" />
                      <span
                        className="h-7 w-1.5 rounded-full"
                        style={{ backgroundColor: asig.color }}
                      />
                      <div>
                        <p className="text-xs font-semibold text-white">{asig.nombre}</p>
                        <p className="text-[11px] text-slate-400">
                          Patrón: {asig.blockPattern.join('-')}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        completa
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {asignadas}/{asig.horasSemanales}h
                    </span>
                  </div>
                );
              })}

              {(!cursoActivo?.malla || cursoActivo.malla.length === 0) && (
                <p className="py-6 text-center text-xs text-slate-500">
                  Este curso no tiene asignaturas en su malla aún.
                </p>
              )}
            </div>
          </div>
          {/* Grilla Semanal Interactiva */}
          <div className="overflow-x-auto rounded-xl border border-[#1F2937] bg-[#111827] p-4 lg:col-span-9">
            <table className="w-full min-w-[680px] border-collapse text-xs">
              <thead>
                <tr>
                  <th className="w-28 border-b border-[#1F2937] p-2.5 text-left font-semibold text-slate-400">
                    Horario / Bloque
                  </th>
                  {diasActivos.map((d) => (
                    <th
                      key={d.key}
                      className="border-b border-[#1F2937] p-2.5 text-center font-semibold text-slate-200"
                    >
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filasJornada.map((fila) => {
                  if (fila.tipo !== 'clase') {
                    return (
                      <tr key={fila.id} className="bg-slate-900/60">
                        <td
                          colSpan={diasActivos.length + 1}
                          className="border-y border-[#1F2937] py-1.5 text-center text-[11px] font-medium text-slate-400"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {fila.tipo === 'recreo' ? (
                              <Coffee className="h-3.5 w-3.5 text-amber-400" />
                            ) : (
                              <Utensils className="h-3.5 w-3.5 text-emerald-400" />
                            )}
                            {fila.etiqueta} ({fila.inicio} - {fila.fin})
                          </span>
                        </td>
                      </tr>
                    );
                  }

                  const period = fila.numero!;

                  return (
                    <tr key={fila.id} className="border-b border-[#1F2937]/70">
                      <td className="p-2 text-left">
                        <div className="font-semibold text-slate-200">{fila.etiqueta}</div>
                        {fila.inicio && (
                          <div className="text-[10px] text-slate-500">
                            {fila.inicio} - {fila.fin}
                          </div>
                        )}
                      </td>

                      {diasActivos.map((dia) => {
                        const bloqueInicio = bloquesDelCurso.find(
                          (b) => b.day === dia.key && b.startPeriod === period
                        );
                        const bloqueContinuacion = bloquesDelCurso.find(
                          (b) =>
                            b.day === dia.key &&
                            b.duration === 2 &&
                            b.startPeriod + 1 === period
                        );

                        if (bloqueContinuacion) return null;

                        let claseHover = 'border-[#1F2937] bg-[#0B1120]/70 hover:border-slate-700';
                        if (
                          asignaturaArrastrada &&
                          celdaHover?.day === dia.key &&
                          celdaHover?.period === period &&
                          cursoActivo?.id &&
                          profesorActivo
                        ) {
                          const prev = validarAsignacionBloque({
                            day: dia.key,
                            startPeriod: period,
                            duration: duracionArrastre,
                            courseId: cursoActivo.id,
                            teacher: profesorActivo,
                            room: cursoActivo.sala,
                            todosLosBloques: bloquesAsignados,
                            bloquesClaseDisponibles: numerosBloquesClase,
                          });
                          if (prev.estado === 'valido') {
                            claseHover = 'border-emerald-500 bg-emerald-500/20';
                          } else if (prev.estado === 'advertencia') {
                            claseHover = 'border-amber-500 bg-amber-500/20';
                          } else {
                            claseHover = 'border-red-500 bg-red-500/20';
                          }
                        }

                        return (
                          <td
                            key={`${dia.key}-${period}`}
                            rowSpan={bloqueInicio?.duration === 2 ? 2 : 1}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setCeldaHover({ day: dia.key, period });
                            }}
                            onDrop={() => handleDropEnCelda(dia.key, period)}
                            className="p-1 align-top"
                          >
                            {bloqueInicio ? (
                              <div
                                style={{ borderLeftColor: bloqueInicio.color }}
                                className={`flex flex-col justify-between rounded-lg border border-slate-700/80 border-l-4 bg-[#0B1120] p-2 shadow-sm ${
                                  bloqueInicio.duration === 2 ? 'min-h-[104px]' : 'min-h-[48px]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-1">
                                  <span className="font-bold text-white">
                                    {bloqueInicio.subjectName}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => toggleCandado(bloqueInicio)}
                                      title={
                                        bloqueInicio.locked
                                          ? 'Desbloquear bloque'
                                          : 'Bloquear con candado'
                                      }
                                      className="rounded p-0.5 text-slate-400 hover:text-white"
                                    >
                                      {bloqueInicio.locked ? (
                                        <Lock className="h-3.5 w-3.5 text-amber-400" />
                                      ) : (
                                        <Unlock className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                    {!bloqueInicio.locked && (
                                      <button
                                        type="button"
                                        onClick={() => eliminarBloque(bloqueInicio)}
                                        title="Quitar clase"
                                        className="rounded p-0.5 text-slate-400 hover:text-red-400"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                                  <span className="truncate">{bloqueInicio.teacherName}</span>
                                  {bloqueInicio.duration === 2 && (
                                    <span className="rounded bg-blue-500/20 px-1 text-[10px] text-blue-300">
                                      2h
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div
                                className={`flex h-12 items-center justify-center rounded-lg border border-dashed transition-colors ${claseHover}`}
                              >
                                <span className="text-[10px] text-slate-600">Soltar aquí</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
