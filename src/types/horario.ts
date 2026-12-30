import { Profesor } from './profesor';
import { BloqueInstitucional } from './colegio'; 

export interface BloqueAsignado {
  id?: string;
  courseId: string;
  courseName: string;
  subjectId: string;
  subjectName: string;
  color: string;
  teacherId: string;
  teacherName: string;
    pieTeacherId?: string;   // <--- NUEVO: ID de la educadora diferencial en codocencia
  pieTeacherName?: string;
  room: string;
  day: string;
  startPeriod: number;
  duration: number; // 1 o 2 bloques
  locked: boolean;
}

export interface ResultadoValidacion {
  estado: 'valido' | 'advertencia' | 'conflicto';
  mensaje: string;
}

export function validarAsignacionBloque(params: {
  day: string;
  startPeriod: number;
  duration: number;
  courseId: string;
  teacher: Profesor;
  room: string;
  todosLosBloques: BloqueAsignado[];
  bloquesClaseDisponibles: number[];
  bloqueIgnoradoId?: string;
  bloquesInstitucionales?: BloqueInstitucional[]; // <-- 2. Agrégalo aquí en params
}): ResultadoValidacion {
  const {
    day,
    startPeriod,
    duration,
    courseId,
    teacher,
    room,
    todosLosBloques,
    bloquesClaseDisponibles,
    bloqueIgnoradoId,
    bloquesInstitucionales, // <-- 3. Extráelo aquí
  } = params;

  const periodosAUsar = Array.from({ length: duration }, (_, i) => startPeriod + i);

  // 1. Verificar que los bloques existan en la jornada
  for (const p of periodosAUsar) {
    if (!bloquesClaseDisponibles.includes(p)) {
      return {
        estado: 'conflicto',
        mensaje: `El bloque ${p} no existe en la jornada (requiere ${duration} bloques seguidos).`,
      };
    }
  }

  // ---> 4. PEGA AQUÍ EL BLOQUE INSTITUCIONAL <---
  if (bloquesInstitucionales) {
    for (const inst of bloquesInstitucionales) {
      if (inst.day !== day) continue;
      const ocupadosInst = Array.from({ length: inst.duration }, (_, i) => inst.startPeriod + i);
      if (periodosAUsar.some((p) => ocupadosInst.includes(p))) {
        return {
          estado: 'conflicto',
          mensaje: `Horario reservado institucionalmente para "${inst.nombre}".`,
        };
      }
    }
  }


  // 2. Verificar disponibilidad declarada por el docente
  for (const p of periodosAUsar) {
    const disp = teacher.availability?.[day]?.[p] || 'available';
    if (disp === 'unavailable') {
      return {
        estado: 'conflicto',
        mensaje: `${teacher.name} marcó el bloque ${p} como NO DISPONIBLE.`,
      };
    }
  }

  // 3. Verificar topes horarios en otros cursos (profesor, sala o mismo curso ocupado)
  for (const b of todosLosBloques) {
    if (bloqueIgnoradoId && b.id === bloqueIgnoradoId) continue;
    if (b.day !== day) continue;
    const periodosOcupados = Array.from({ length: b.duration }, (_, i) => b.startPeriod + i);
    const hayCruce = periodosAUsar.some((p) => periodosOcupados.includes(p));
    if (!hayCruce) continue;

    if (b.courseId === courseId) {
      return {
        estado: 'conflicto',
        mensaje: `Este curso ya tiene ${b.subjectName} en ese horario.`,
      };
    }
    if (b.teacherId === teacher.id || b.pieTeacherId === teacher.id) {
      return {
        estado: 'conflicto',
        mensaje: `Tope docente: ${teacher.name} ya está en ${b.courseName} (${b.subjectName}).`,
      };
    }

    if (b.room && room && b.room.toLowerCase() === room.toLowerCase()) {
      return {
        estado: 'conflicto',
        mensaje: `Tope de sala: ${room} está ocupada por ${b.courseName}.`,
      };
    }
  }

  // 4. Advertencias (no bloquean, pero avisan)
  const horasAsignadasDocente = todosLosBloques
    .filter((b) => b.teacherId === teacher.id)
    .reduce((acc, b) => acc + b.duration, 0);

  if (horasAsignadasDocente + duration > teacher.maxWeeklyTeachingHours) {
    return {
      estado: 'advertencia',
      mensaje: `Aviso: ${teacher.name} superará su tope de ${teacher.maxWeeklyTeachingHours}h lectivas.`,
    };
  }

  const esPreferente = periodosAUsar.every(
    (p) => teacher.availability?.[day]?.[p] === 'preferred'
  );
  if (esPreferente) {
    return {
      estado: 'valido',
      mensaje: `Bloque preferente de ${teacher.name}. Sin conflictos.`,
    };
  }

  return {
    estado: 'valido',
    mensaje: 'Horario disponible sin conflictos.',
  };
}
