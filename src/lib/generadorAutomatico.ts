import { Curso, BloqueInstitucional } from '@/types/colegio';
import { Profesor } from '@/types/profesor';
import { BloqueAsignado, validarAsignacionBloque } from '@/types/horario';
import { PLANTILLAS_MINEDUC } from './mallasMineduc';


interface TareaBloque {
  courseId: string;
  courseName: string;
  room: string;
  subjectId: string;
  subjectName: string;
  color: string;
  duration: number;
}

export function generarHorarioAutomatico(params: {
  cursos: Curso[];
  profesores: Profesor[];
  bloquesFijos: BloqueAsignado[];
  diasActivos: string[];
  bloquesClase: number[];
  bloquesInstitucionales?: BloqueInstitucional[]; // <--- AGREGAR
}) {
  const { cursos, profesores, bloquesFijos, diasActivos, bloquesClase, bloquesInstitucionales } = params;

const normalizarTexto = (texto: string) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  // Copia de trabajo empezando con los bloques bloqueados con candado
  const agendaActual: BloqueAsignado[] = [...bloquesFijos];
  const nuevosGenerados: Omit<BloqueAsignado, 'id'>[] = [];
  const sinAsignar: string[] = [];

  // 1. Construir lista de tareas pendientes por curso y patrón de bloques
  const tareas: TareaBloque[] = [];

  cursos.forEach((curso) => {
    if (!curso.id || !curso.malla) return;
    curso.malla.forEach((asig) => {
      // Calcular cuántas horas ya están cubiertas por candados
      const horasFijas = bloquesFijos
        .filter((b) => b.courseId === curso.id && b.subjectId === asig.id)
        .reduce((acc, b) => acc + b.duration, 0);

      let horasRestantes = asig.horasSemanales - horasFijas;
      const patron: number[] = asig.blockPattern?.length ? asig.blockPattern : [ 1 ];

      let idx = 0;
      while (horasRestantes > 0) {
        const duracionDeseada = Math.min(patron[idx % patron.length], horasRestantes);
        tareas.push({
          courseId: curso.id!,
          courseName: curso.nombre,
          room: curso.sala,
          subjectId: asig.id,
          subjectName: asig.nombre,
          color: asig.color,
          duration: duracionDeseada,
        });
        horasRestantes -= duracionDeseada;
        idx++;
      }

    });
  });

  // Ordenar primero bloques dobles (duration = 2) porque son más difíciles de ubicar
  tareas.sort((a, b) => b.duration - a.duration);

  // 2. Asignar cada tarea buscando el mejor espacio y docente disponible
  for (const tarea of tareas) {
    const esNucleoParvulario = PLANTILLAS_MINEDUC
      .filter((pl) => pl.id.startsWith('parvularia_'))
      .some((pl) => pl.asignaturas.some((a) => normalizarTexto(a.nombre) === normalizarTexto(tarea.subjectName)));

    const candidatosDocentes = profesores.filter(
      (p) =>
        p.active &&
        !p.esPIE &&
        p.id &&
        (p.specialties.some(
          (esp) => normalizarTexto(esp) === normalizarTexto(tarea.subjectName)
        ) ||
          (esNucleoParvulario &&
            p.specialties.some(
              (esp) => normalizarTexto(esp) === normalizarTexto('Educación Parvularia (Generalista)')
            )))
    );




    if (candidatosDocentes.length === 0) {
      sinAsignar.push(`${tarea.courseName} - ${tarea.subjectName} (${tarea.duration}h): Sin docente con especialidad`);
      continue;
    }

    let asignado = false;

    // Priorizar docentes con menos horas asignadas hasta el momento para equilibrar carga
    candidatosDocentes.sort((a, b) => {
      const horasA = agendaActual
        .filter((x) => x.teacherId === a.id)
        .reduce((acc, x) => acc + x.duration, 0);
      const horasB = agendaActual
        .filter((x) => x.teacherId === b.id)
        .reduce((acc, x) => acc + x.duration, 0);
      return horasA - horasB;
    });

    // Buscar primero bloques preferentes y luego disponibles
    for (const soloPreferentes of [true, false]) {
      if (asignado) break;

      for (const dia of diasActivos) {
        if (asignado) break;

        // Evitar repetir la misma asignatura dos veces el mismo día en el mismo curso
        const yaTieneEsaClaseHoy = agendaActual.some(
          (b) =>
            b.courseId === tarea.courseId &&
            b.subjectId === tarea.subjectId &&
            b.day === dia
        );
        if (yaTieneEsaClaseHoy) continue;

        for (const periodo of bloquesClase) {
          if (asignado) break;

          for (const docente of candidatosDocentes) {
            if (soloPreferentes && docente.availability?.[dia]?.[periodo] !== 'preferred') {
              continue;
            }

            const validacion = validarAsignacionBloque({
              day: dia,
              startPeriod: periodo,
              duration: tarea.duration,
              courseId: tarea.courseId,
              teacher: docente,
              room: tarea.room,
              todosLosBloques: agendaActual,
              bloquesClaseDisponibles: bloquesClase,
              bloquesInstitucionales, // <--- AGREGAR
            });


            if (validacion.estado === 'valido') {
              const nuevo: Omit<BloqueAsignado, 'id'> = {
                courseId: tarea.courseId,
                courseName: tarea.courseName,
                subjectId: tarea.subjectId,
                subjectName: tarea.subjectName,
                color: tarea.color,
                teacherId: docente.id!,
                teacherName: docente.name,
                room: tarea.room,
                day: dia,
                startPeriod: periodo,
                duration: tarea.duration,
                locked: false,
              };
              agendaActual.push(nuevo);
              nuevosGenerados.push(nuevo);
              asignado = true;
              break;
            }
          }
        }
      }
    }

    if (!asignado) {
      sinAsignar.push(`${tarea.courseName} - ${tarea.subjectName} (${tarea.duration}h): Sin espacio libre sin topes`);
    }
  }

  return { generados: nuevosGenerados, sinAsignar };
}
