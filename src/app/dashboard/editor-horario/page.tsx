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
import { db } from '@/lib/firebase';
import { ConfiguracionColegio, Curso, AsignaturaMalla } from '@/types/colegio';
import { Profesor, DIAS_SEMANA } from '@/types/profesor';
import { BloqueAsignado, validarAsignacionBloque } from '@/types/horario';
import { generarHorarioAutomatico } from '@/lib/generadorAutomatico';
import { calcularOpcionesResolucion, OpcionResolucion } from '@/lib/resolutorConflictos';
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
  Wand2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';





export default function EditorHorarioPage() {
  const [config, setConfig] = useState<ConfiguracionColegio | null>(null);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [bloquesAsignados, setBloquesAsignados] = useState<BloqueAsignado[]>([]);
const { perfil } = useAuth();
const colegioId = perfil?.colegioId || 'colegio_demo';

  const [cursoIdActivo, setCursoIdActivo] = useState<string>('');
  const [profesorSeleccionadoId, setProfesorSeleccionadoId] = useState<string>('');
    const [pieSeleccionadoId, setPieSeleccionadoId] = useState<string>('');

  const profesoresTitulares = useMemo(
    () => profesores.filter((p) => !p.esPIE),
    [profesores]
  );

  const profesoresPIE = useMemo(
    () => profesores.filter((p) => p.esPIE === true),
    [profesores]
  );

  const [duracionArrastre, setDuracionArrastre] = useState<number>(1);
  const [asignaturaArrastrada, setAsignaturaArrastrada] = useState<AsignaturaMalla | null>(null);
  const [bloqueArrastradoExistente, setBloqueArrastradoExistente] = useState<BloqueAsignado | null>(null);
  const [celdaHover, setCeldaHover] = useState<{ day: string; period: number } | null>(null);
  const [generandoAuto, setGenerandoAuto] = useState(false);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    tipo: 'valido' | 'advertencia' | 'conflicto';
    texto: string;
  } | null>(null);

  const [modalConflicto, setModalConflicto] = useState<{
    bloqueMovido: BloqueAsignado;
    destinoDay: string;
    destinoPeriod: number;
    motivo: string;
    opciones: OpcionResolucion[];
  } | null>(null);

  useEffect(() => {
    getDoc(doc(db, 'colegios', colegioId)).then((snap) => {
      if (snap.exists()) setConfig(snap.data() as ConfiguracionColegio);
    });

    const unsubCursos = onSnapshot(collection(db, 'colegios', colegioId, 'cursos'), (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Curso, 'id'>) }));
      setCursos(lista);
      if (lista.length > 0 && !cursoIdActivo) setCursoIdActivo(lista[0].id || '');
    });

    const unsubProf = onSnapshot(collection(db, 'colegios', colegioId, 'profesores'), (snap) => {
      const lista = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Profesor, 'id'>) }))
        .filter((p) => p.active);
      setProfesores(lista);
      if (lista.length > 0 && !profesorSeleccionadoId) {
        setProfesorSeleccionadoId(lista[0].id || '');
      }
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
}, [colegioId, cursoIdActivo, profesorSeleccionadoId]);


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

    // CASO 1: Mover una tarjeta que ya estaba ubicada en la grilla
    if (bloqueArrastradoExistente) {
      const bloque = bloqueArrastradoExistente;
      setBloqueArrastradoExistente(null);

      if (bloque.day === day && bloque.startPeriod === period) return;

      const docenteBloque = profesores.find((p) => p.id === bloque.teacherId);
      if (!docenteBloque) return;

      const resultado = validarAsignacionBloque({
        day,
        startPeriod: period,
        duration: bloque.duration,
        courseId: bloque.courseId,
        teacher: docenteBloque,
        room: bloque.room,
        todosLosBloques: bloquesAsignados,
        bloquesClaseDisponibles: numerosBloquesClase,
        bloqueIgnoradoId: bloque.id,
        bloquesInstitucionales: config?.bloquesInstitucionales,
      });

      if (resultado.estado !== 'conflicto') {
        await updateDoc(doc(db, 'colegios', colegioId, 'horarios', bloque.id!), {
          day,
          startPeriod: period,
        });
        setFeedbackBanner({
          tipo: resultado.estado,
          texto: `Bloque reubicado: ${resultado.mensaje}`,
        });
        return;
      }

      const { motivoConflicto, opciones } = calcularOpcionesResolucion({
        bloqueMovido: bloque,
        destinoDay: day,
        destinoPeriod: period,
        todosLosBloques: bloquesAsignados,
        profesores,
        cursos,
        diasActivos: diasActivos.map((d) => d.key),
        bloquesClase: numerosBloquesClase,
        bloquesInstitucionales: config?.bloquesInstitucionales,
      });

      setModalConflicto({
        bloqueMovido: bloque,
        destinoDay: day,
        destinoPeriod: period,
        motivo: motivoConflicto,
        opciones,
      });
      return;
    }

    // CASO 2: Arrastrar una asignatura nueva desde la izquierda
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
      bloquesInstitucionales: config?.bloquesInstitucionales,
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

    await addDoc(collection(db, 'colegios', colegioId, 'horarios'), nuevoBloque);
    setAsignaturaArrastrada(null);
  };

  const aplicarSolucionConflicto = async (opcion: OpcionResolucion) => {
    if (!modalConflicto) return;
    const { bloqueMovido, destinoDay, destinoPeriod } = modalConflicto;
    const batch = writeBatch(db);

    if (opcion.tipo === 'swap' || opcion.tipo === 'desplazar') {
      opcion.cambios?.forEach((c) => {
        batch.update(doc(db, 'colegios', colegioId, 'horarios', c.id), {
          day: c.day,
          startPeriod: c.startPeriod,
        });
      });
      await batch.commit();
      setFeedbackBanner({
        tipo: 'valido',
        texto: `Solución aplicada: ${opcion.titulo}`,
      });
    } else if (opcion.tipo === 'recalcular_todo') {
      const fijos = bloquesAsignados
        .filter((b) => b.locked && b.id !== bloqueMovido.id)
        .concat([{ ...bloqueMovido, day: destinoDay, startPeriod: destinoPeriod, locked: true }]);

      const { generados, sinAsignar } = generarHorarioAutomatico({
        cursos,
        profesores,
        bloquesFijos: fijos,
        diasActivos: diasActivos.map((d) => d.key),
        bloquesClase: numerosBloquesClase,
        bloquesInstitucionales: config?.bloquesInstitucionales,
      });

      bloquesAsignados
        .filter((b) => !b.locked && b.id !== bloqueMovido.id)
        .forEach((b) => {
          if (b.id) batch.delete(doc(db, 'colegios', colegioId, 'horarios', b.id));
        });

      batch.update(doc(db, 'colegios', colegioId, 'horarios', bloqueMovido.id!), {
        day: destinoDay,
        startPeriod: destinoPeriod,
        locked: true,
      });

      generados.forEach((nuevo) => {
        const ref = doc(collection(db, 'colegios', colegioId, 'horarios'));
        batch.set(ref, nuevo);
      });

      await batch.commit();
      setFeedbackBanner({
        tipo: sinAsignar.length > 0 ? 'advertencia' : 'valido',
        texto:
          sinAsignar.length > 0
            ? `Malla recalculada con ${sinAsignar.length} bloques pendientes.`
            : 'Malla recalculada con éxito manteniendo tu bloque fijo.',
      });
    }

    setModalConflicto(null);
  };
  const toggleCandado = async (bloque: BloqueAsignado) => {
    if (!bloque.id) return;
    await updateDoc(doc(db, 'colegios', colegioId, 'horarios', bloque.id), {
      locked: !bloque.locked,
    });
  };

  const eliminarBloque = async (bloque: BloqueAsignado) => {
    if (!bloque.id || bloque.locked) return;
    await deleteDoc(doc(db, 'colegios', colegioId, 'horarios', bloque.id));
  };

  const asignarCodocenciaPIE = async (bloque: BloqueAsignado) => {
    if (!bloque.id) return;
    if (!pieSeleccionadoId) {
      setFeedbackBanner({
        tipo: 'advertencia',
        texto: 'Selecciona primero una Educadora PIE o Técnico en Párvulos en el menú superior.',
      });
      return;
    }

    const educadora = profesoresPIE.find((p) => p.id === pieSeleccionadoId);
    if (!educadora) return;

    const validacion = validarAsignacionBloque({
      day: bloque.day,
      startPeriod: bloque.startPeriod,
      duration: bloque.duration,
      courseId: '__codocencia_pie__',
      teacher: educadora,
      room: '',
      todosLosBloques: bloquesAsignados,
      bloquesClaseDisponibles: numerosBloquesClase,
      bloquesInstitucionales: config?.bloquesInstitucionales,
    });

    if (validacion.estado === 'conflicto') {
      setFeedbackBanner({
        tipo: 'conflicto',
        texto: `No se pudo asignar apoyo: ${validacion.mensaje}`,
      });
      return;
    }

    await updateDoc(doc(db, 'colegios', colegioId, 'horarios', bloque.id), {
      pieTeacherId: educadora.id,
      pieTeacherName: educadora.name,
    });

    setFeedbackBanner({
      tipo: 'valido',
      texto: `Apoyo asignado: ${educadora.name} acompañará en ${bloque.subjectName}.`,
    });
  };

  const quitarCodocenciaPIE = async (bloque: BloqueAsignado) => {
    if (!bloque.id) return;
    await updateDoc(doc(db, 'colegios', colegioId, 'horarios', bloque.id), {
      pieTeacherId: '',
      pieTeacherName: '',
    });
  };

  const ejecutarGeneradorAutomatico = async () => {
    if (
      !confirm(
        'Se generará el horario automático para todos los cursos respetando los bloques con candado e institucionales. ¿Continuar?'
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
        bloquesInstitucionales: config?.bloquesInstitucionales,
      });

      const batch = writeBatch(db);

      bloquesSinCandado.forEach((b) => {
        if (b.id) batch.delete(doc(db, 'colegios', colegioId, 'horarios', b.id));
      });

      generados.forEach((nuevo) => {
        const ref = doc(collection(db, 'colegios', colegioId, 'horarios'));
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
        {/* Encabezado y Selectores */}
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
            </div>
                        <div>
              <label className="mb-1 block text-[11px] text-purple-300">
                Codocencia PIE / Técnico Párvulos
              </label>
              <select
                value={pieSeleccionadoId}
                onChange={(e) => setPieSeleccionadoId(e.target.value)}
                className="rounded-lg border border-purple-500/40 bg-[#111827] px-3 py-2 text-sm font-medium text-purple-200 focus:border-purple-500 focus:outline-none"
              >
                <option value="">-- Sin Apoyo en Aula --</option>
                {profesoresPIE.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Docente (para asignación manual)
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
        </div>

        {/* Banner de Feedback */}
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
          {/* Panel Izquierdo: Asignaturas Arrastrables */}
          <div className="space-y-4 rounded-xl border border-[#1F2937] bg-[#111827] p-4 lg:col-span-3">
            <div>
              <h2 className="text-sm font-bold text-white">Asignaturas del Curso</h2>
              <p className="text-xs text-slate-400">
                Arrastra una asignatura nueva o mueve cualquier tarjeta ya puesta en la grilla.
              </p>
            </div>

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
                    onDragStart={() => {
                      setAsignaturaArrastrada(asig);
                      setBloqueArrastradoExistente(null);
                    }}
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
      className="border border-[#1F2937] p-1 align-middle print:border-slate-300"
    >
      <div className="flex min-h-[48px] flex-col items-center justify-center rounded-lg border border-lime-500/40 bg-lime-500/10 p-2 text-center print:bg-slate-100">
        <span className="text-xs font-bold text-lime-300 print:text-black">
          {instInicio.nombre}
        </span>
        <span className="text-[10px] text-lime-400/80 print:text-slate-600">
          Actividad Institucional
        </span>
      </div>
    </td>
    
  );
  
}
                    
                        const bloqueInicio = bloquesDelCurso.find(
                          (b) => b.day === dia.key && b.startPeriod === period
                        );
                        const bloqueContinuacion = bloquesDelCurso.find(
                          (b) =>
                            b.day === dia.key &&
                            b.duration > 1 &&
                            period > b.startPeriod &&
                            period < b.startPeriod + b.duration
                        );

                        if (bloqueContinuacion) return null;

                        const estaEnHover =
                          celdaHover?.day === dia.key && celdaHover?.period === period;

                        let claseHover = 'border-[#1F2937] bg-[#0B1120]/70 hover:border-slate-700';
                        if (estaEnHover && cursoActivo?.id) {
                          if (asignaturaArrastrada && profesorActivo) {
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
                            claseHover =
                              prev.estado === 'valido'
                                ? 'border-emerald-500 bg-emerald-500/20'
                                : prev.estado === 'advertencia'
                                ? 'border-amber-500 bg-amber-500/20'
                                : 'border-red-500 bg-red-500/20';
                          } else if (bloqueArrastradoExistente) {
                            const docMov = profesores.find(
                              (p) => p.id === bloqueArrastradoExistente.teacherId
                            );
                            if (docMov) {
                              const prev = validarAsignacionBloque({
                                day: dia.key,
                                startPeriod: period,
                                duration: bloqueArrastradoExistente.duration,
                                courseId: bloqueArrastradoExistente.courseId,
                                teacher: docMov,
                                room: bloqueArrastradoExistente.room,
                                todosLosBloques: bloquesAsignados,
                                bloquesClaseDisponibles: numerosBloquesClase,
                                bloqueIgnoradoId: bloqueArrastradoExistente.id,
                              });
                              claseHover =
                                prev.estado === 'valido'
                                  ? 'border-emerald-500 bg-emerald-500/20'
                                  : prev.estado === 'advertencia'
                                  ? 'border-amber-500 bg-amber-500/20'
                                  : 'border-red-500 bg-red-500/20';
                            }
                          }
                        }

                        return (
                          <td
                            key={`${dia.key}-${period}`}
                            rowSpan={bloqueInicio?.duration || 1}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setCeldaHover({ day: dia.key, period });
                            }}
                            onDrop={() => handleDropEnCelda(dia.key, period)}
                            className="p-1 align-top"
                          >
                            {bloqueInicio ? (
                              <div
                                draggable={!bloqueInicio.locked}
                                onDragStart={() => {
                                  if (!bloqueInicio.locked) {
                                    setBloqueArrastradoExistente(bloqueInicio);
                                    setAsignaturaArrastrada(null);
                                  }
                                }}
                                onDragEnd={() => {
                                  setBloqueArrastradoExistente(null);
                                  setCeldaHover(null);
                                }}
                                style={{ borderLeftColor: bloqueInicio.color }}
                                className={`flex flex-col justify-between rounded-lg border border-slate-700/80 border-l-4 bg-[#0B1120] p-2 shadow-sm ${
                                  !bloqueInicio.locked ? 'cursor-grab active:cursor-grabbing' : ''
                                } ${
                                  bloqueInicio.duration >= 2 ? 'min-h-[104px]' : 'min-h-[48px]'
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
                                  {bloqueInicio.duration > 1 && (
                                    <span className="rounded bg-blue-500/20 px-1 text-[10px] text-blue-300">
                                      {bloqueInicio.duration}h
                                    </span>
                                  )}
                                </div>
                                                                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                                  <span className="truncate">{bloqueInicio.teacherName}</span>
                                  {bloqueInicio.duration > 1 && (
                                    <span className="rounded bg-blue-500/20 px-1 text-[10px] text-blue-300">
                                      {bloqueInicio.duration}h
                                    </span>
                                  )}
                                </div>

                                {/* Fila de Codocencia PIE */}
                                <div className="mt-1.5 border-t border-slate-800 pt-1">
                                  {bloqueInicio.pieTeacherName ? (
                                    <div className="flex items-center justify-between gap-1 text-[10px] text-purple-300">
                                      <span className="truncate">
                                        PIE: {bloqueInicio.pieTeacherName}
                                      </span>
                                      {!bloqueInicio.locked && (
                                        <button
                                          type="button"
                                          onClick={() => quitarCodocenciaPIE(bloqueInicio)}
                                          className="text-slate-500 hover:text-red-400"
                                          title="Quitar apoyo PIE"
                                        >
                                          ×
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    !bloqueInicio.locked &&
                                    profesoresPIE.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => asignarCodocenciaPIE(bloqueInicio)}
                                        className="text-[10px] font-medium text-purple-400 hover:text-purple-300 hover:underline"
                                      >
                                        + Asignar apoyo PIE
                                      </button>
                                    )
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

      {/* Modal de Resolución Automática de Conflictos */}
      {modalConflicto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#1F2937] bg-[#111827] p-6 shadow-2xl">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-lg bg-red-500/15 p-2 text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Conflicto Horario Detectado</h3>
                <p className="mt-1 text-xs text-red-300">{modalConflicto.motivo}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Soluciones calculadas automáticamente:
              </p>

              {modalConflicto.opciones.map((op) => (
                <div
                  key={op.id}
                  className="rounded-xl border border-[#1F2937] bg-[#0B1120] p-3.5 transition hover:border-blue-500/50"
                >
                  <p className="text-sm font-semibold text-white">{op.titulo}</p>
                  <p className="mt-1 text-xs text-slate-400">{op.descripcion}</p>
                  <button
                    type="button"
                    onClick={() => aplicarSolucionConflicto(op)}
                    className="mt-3 rounded-lg bg-[#3B82F6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
                  >
                    Aplicar esta solución
                  </button>
                </div>
              ))}

              {modalConflicto.opciones.length === 0 && (
                <p className="rounded-lg border border-[#1F2937] bg-[#0B1120] p-3 text-xs text-slate-400">
                  No hay un reacomodo automático posible sin violar bloques con candado o
                  restricciones de disponibilidad docente.
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-[#1F2937] pt-4">
              <button
                type="button"
                onClick={() => setModalConflicto(null)}
                className="rounded-lg border border-[#1F2937] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancelar movimiento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}