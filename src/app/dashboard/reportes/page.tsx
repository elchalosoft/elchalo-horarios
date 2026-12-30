'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { ConfiguracionColegio, Curso } from '@/types/colegio';
import { Profesor, DIAS_SEMANA } from '@/types/profesor';
import { BloqueAsignado } from '@/types/horario';
import {
  Printer,
  Download,
  Users,
  BookOpen,
  Coffee,
  Utensils,
  FileSpreadsheet,
} from 'lucide-react';

export default function ReportesPage() {
  const { perfil } = useAuth();
  const colegioId = perfil?.colegioId || 'colegio_demo';

  const [config, setConfig] = useState<ConfiguracionColegio | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [bloquesAsignados, setBloquesAsignados] = useState<BloqueAsignado[]>([]);

  const [modoVista, setModoVista] = useState<'curso' | 'profesor'>('curso');
  const [entidadId, setEntidadId] = useState<string>('');

  useEffect(() => {
    getDoc(doc(db, 'colegios', colegioId)).then((snap) => {
      if (snap.exists()) setConfig(snap.data() as ConfiguracionColegio);
    });

    const unsubCursos = onSnapshot(collection(db, 'colegios', colegioId, 'cursos'), (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Curso, 'id'>) }));
      setCursos(lista);
      if (lista.length > 0 && !entidadId) setEntidadId(lista[0].id || '');
    });

    const unsubProf = onSnapshot(collection(db, 'colegios', colegioId, 'profesores'), (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Profesor, 'id'>) }));
      setProfesores(lista);
    });

    const unsubHorarios = onSnapshot(
      collection(db, 'colegios', colegioId, 'horarios'),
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
  }, [colegioId, entidadId]);

  const cambiarModo = (nuevoModo: 'curso' | 'profesor') => {
    setModoVista(nuevoModo);
    if (nuevoModo === 'curso' && cursos.length > 0) {
      setEntidadId(cursos[0].id || '');
    } else if (nuevoModo === 'profesor' && profesores.length > 0) {
      setEntidadId(profesores[0].id || '');
    } else {
      setEntidadId('');
    }
  };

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

  const bloquesFiltrados = useMemo(() => {
    if (!entidadId) return [];
    return modoVista === 'curso'
      ? bloquesAsignados.filter((b) => b.courseId === entidadId)
      : bloquesAsignados.filter(
          (b) => b.teacherId === entidadId || b.pieTeacherId === entidadId
        );
  }, [bloquesAsignados, modoVista, entidadId]);

  const tituloSeleccionado = useMemo(() => {
    if (modoVista === 'curso') {
      const c = cursos.find((item) => item.id === entidadId);
      return c ? `Curso: ${c.nombre} (${c.sala})` : 'Selecciona un curso';
    }
    const p = profesores.find((item) => item.id === entidadId);
    return p
      ? `Docente: ${p.name} ${p.esPIE ? '[PIE]' : ''} (${p.maxWeeklyTeachingHours}h lectivas)`
      : 'Selecciona un docente';
  }, [modoVista, entidadId, cursos, profesores]);

  const exportarCSV = () => {
    const encabezados = ['Bloque', 'Horario', ...diasActivos.map((d) => d.label)];
    const filas: string[][] = [encabezados];

    filasJornada.forEach((fila) => {
      if (fila.tipo !== 'clase') {
        filas.push([fila.etiqueta, `${fila.inicio} - ${fila.fin}`, ...diasActivos.map(() => '---')]);
        return;
      }
      const period = fila.numero!;
      const celdas = diasActivos.map((dia) => {
        const b = bloquesFiltrados.find(
          (item) =>
            item.day === dia.key &&
            (item.startPeriod === period ||
              (item.duration > 1 && period > item.startPeriod && period < item.startPeriod + item.duration))
        );
        if (!b) return 'Libre';

        const infoPie = b.pieTeacherName ? ` [PIE: ${b.pieTeacherName}]` : '';
        return modoVista === 'curso'
          ? `${b.subjectName} (${b.teacherName}${infoPie})`
          : `${b.subjectName} - ${b.courseName} (${b.room})`;
      });
      filas.push([fila.etiqueta, `${fila.inicio} - ${fila.fin}`, ...celdas]);
    });

    const contenidoCSV =
      '\uFEFF' + filas.map((f) => f.map((v) => `"${v.replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Horario_${modoVista}_${entidadId || 'export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100 print:bg-white print:p-0 print:text-black">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Controles Superiores (se ocultan al imprimir PDF) */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              elChalo Horarios • Exportación
            </span>
            <h1 className="text-2xl font-bold text-white">Reportes Horarios y PDF</h1>
            <p className="text-sm text-slate-400">
              Visualiza e imprime las mallas finales por curso, docente o educadora PIE.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={exportarCSV}
              className="flex items-center gap-2 rounded-lg border border-[#1F2937] bg-[#111827] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              Exportar Excel (CSV)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
            >
              <Printer className="h-4 w-4" />
              Imprimir / Guardar PDF
            </button>
          </div>
        </div>

        {/* Barra de Filtros */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1F2937] bg-[#111827] p-4 print:hidden">
          <div className="flex items-center gap-2 rounded-lg bg-[#0B1120] p-1">
            <button
              type="button"
              onClick={() => cambiarModo('curso')}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                modoVista === 'curso'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Vista por Curso
            </button>
            <button
              type="button"
              onClick={() => cambiarModo('profesor')}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition ${
                modoVista === 'profesor'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              Vista por Profesor / PIE
            </button>
          </div>

          <div className="min-w-[260px] flex-1 sm:max-w-xs">
            <select
              value={entidadId}
              onChange={(e) => setEntidadId(e.target.value)}
              className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              {modoVista === 'curso'
                ? cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.sala})
                    </option>
                  ))
                : profesores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.esPIE ? '(PIE)' : ''}
                    </option>
                  ))}
            </select>
          </div>
        </div>

        {/* Documento Imprimible */}
        <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-6 print:border-none print:bg-white print:p-2">
          <div className="mb-5 flex flex-wrap items-end justify-between border-b border-[#1F2937] pb-4 print:border-slate-300">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 print:text-slate-600">
                {config?.nombre || 'Establecimiento Educacional'} • Año {config?.academicYear || 2027}
              </p>
              <h2 className="mt-1 text-xl font-bold text-white print:text-black">
                {tituloSeleccionado}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 print:text-slate-600">
              <FileSpreadsheet className="h-4 w-4" />
              <span>
                Total bloques asignados:{' '}
                <strong className="text-white print:text-black">
                  {bloquesFiltrados.reduce((acc, b) => acc + b.duration, 0)} hrs
                </strong>
              </span>
            </div>
          </div>
          {/* Tabla Horaria Final */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="w-32 border border-[#1F2937] bg-slate-900/60 p-2.5 text-left font-semibold text-slate-300 print:border-slate-300 print:bg-slate-100 print:text-black">
                    Bloque / Hora
                  </th>
                  {diasActivos.map((d) => (
                    <th
                      key={d.key}
                      className="border border-[#1F2937] bg-slate-900/60 p-2.5 text-center font-semibold text-slate-200 print:border-slate-300 print:bg-slate-100 print:text-black"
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
                      <tr key={fila.id} className="bg-slate-900/40 print:bg-slate-50">
                        <td
                          colSpan={diasActivos.length + 1}
                          className="border border-[#1F2937] py-1.5 text-center text-[11px] font-medium text-slate-400 print:border-slate-300 print:text-slate-600"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {fila.tipo === 'recreo' ? (
                              <Coffee className="h-3.5 w-3.5 text-amber-400 print:text-slate-600" />
                            ) : (
                              <Utensils className="h-3.5 w-3.5 text-emerald-400 print:text-slate-600" />
                            )}
                            {fila.etiqueta} ({fila.inicio} - {fila.fin})
                          </span>
                        </td>
                      </tr>
                    );
                  }

                  const period = fila.numero!;

                  return (
                    <tr key={fila.id}>
                      <td className="border border-[#1F2937] p-2.5 text-left print:border-slate-300">
                        <div className="font-semibold text-slate-200 print:text-black">
                          {fila.etiqueta}
                        </div>
                        {fila.inicio && (
                          <div className="text-[10px] text-slate-500 print:text-slate-600">
                            {fila.inicio} - {fila.fin}
                          </div>
                        )}
                      </td>

                                            {diasActivos.map((dia) => {
                        // 1. Verificar si hay una actividad institucional global en este horario (solo en vista por curso)
                        if (modoVista === 'curso') {
                          const instInicio = config?.bloquesInstitucionales?.find(
                            (inst) => inst.day === dia.key && inst.startPeriod === period
                          );
                          const instContinuacion = config?.bloquesInstitucionales?.find(
                            (inst) =>
                              inst.day === dia.key &&
                              inst.duration > 1 &&
                              period > inst.startPeriod &&
                              period < inst.startPeriod + inst.duration
                          );

                          if (instContinuacion) return null;

                          if (instInicio) {
                            return (
                              <td
                                key={`${dia.key}-${period}`}
                                rowSpan={instInicio.duration}
                                className="border border-[#1F2937] p-2 align-middle print:border-slate-300"
                              >
                                <div className="rounded-md border border-lime-500/40 bg-lime-500/10 p-2 text-center print:border-slate-300 print:bg-slate-100">
                                  <p className="font-bold text-lime-300 print:text-black">
                                    {instInicio.nombre}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-lime-400/80 print:text-slate-600">
                                    Actividad Institucional
                                  </p>
                                </div>
                              </td>
                            );
                          }
                        }

                        // 2. Si no es bloque institucional, busca la asignatura normal

                        const bloqueInicio = bloquesFiltrados.find(
                          (b) => b.day === dia.key && b.startPeriod === period
                        );
                        const bloqueContinuacion = bloquesFiltrados.find(
                          (b) =>
                            b.day === dia.key &&
                            b.duration > 1 &&
                            period > b.startPeriod &&
                            period < b.startPeriod + b.duration
                        );

                        if (bloqueContinuacion) return null;

                        return (
                          <td
                            key={`${dia.key}-${period}`}
                            rowSpan={bloqueInicio?.duration || 1}
                            className="border border-[#1F2937] p-2 align-middle print:border-slate-300"
                          >
                            {bloqueInicio ? (
                              <div
                                style={{ borderLeftColor: bloqueInicio.color }}
                                className="rounded-md border-l-4 bg-[#0B1120] p-2 print:bg-slate-50"
                              >
                                <p className="font-bold text-white print:text-black">
                                  {bloqueInicio.subjectName}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400 print:text-slate-700">
                                  {modoVista === 'curso'
                                    ? bloqueInicio.teacherName
                                    : `${bloqueInicio.courseName} • ${bloqueInicio.room}`}
                                </p>
                                {bloqueInicio.pieTeacherName && (
                                  <p className="mt-0.5 text-[10px] font-medium text-purple-300 print:text-slate-700">
                                    Codocencia PIE: {bloqueInicio.pieTeacherName}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="py-2 text-center text-[11px] text-slate-600 print:text-slate-400">
                                —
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
