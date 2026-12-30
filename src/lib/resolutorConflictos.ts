import { BloqueAsignado, validarAsignacionBloque } from '@/types/horario';
import { Profesor } from '@/types/profesor';
import { Curso, BloqueInstitucional } from '@/types/colegio';
import { generarHorarioAutomatico } from './generadorAutomatico';

export interface OpcionResolucion {
  id: string;
  titulo: string;
  descripcion: string;
  tipo: 'swap' | 'desplazar' | 'recalcular_todo';
  cambios?: { id: string; day: string; startPeriod: number }[];
}

export function calcularOpcionesResolucion(params: {
  bloqueMovido: BloqueAsignado;
  destinoDay: string;
  destinoPeriod: number;
  todosLosBloques: BloqueAsignado[];
  profesores: Profesor[];
  cursos: Curso[];
  diasActivos: string[];
  bloquesClase: number[];
  bloquesInstitucionales?: BloqueInstitucional[]; // <--- 1. Aquí se declara el tipo
}): {
  motivoConflicto: string;
  opciones: OpcionResolucion[];
} {
  const {
    bloqueMovido,
    destinoDay,
    destinoPeriod,
    todosLosBloques,
    profesores,
    cursos,
    diasActivos,
    bloquesClase,
    bloquesInstitucionales, // <--- 2. Aquí se extrae para poder usarla abajo
  } = params;


  const opciones: OpcionResolucion[] = [];
  const periodosDestino = Array.from(
    { length: bloqueMovido.duration },
    (_, i) => destinoPeriod + i
  );
const cruceInst = bloquesInstitucionales?.find((inst) => {
  if (inst.day !== destinoDay) return false;
  const ocupadosInst = Array.from({ length: inst.duration }, (_, i) => inst.startPeriod + i);
  return periodosDestino.some((p) => ocupadosInst.includes(p));
});

if (cruceInst) {
  return {
    motivoConflicto: `Horario bloqueado institucionalmente para "${cruceInst.nombre}".`,
    opciones: [],
  };
}

  // Detectar qué bloques exactos chocan en el destino
  const bloquesEnConflicto = todosLosBloques.filter((b) => {
    if (b.id === bloqueMovido.id || b.day !== destinoDay) return false;
    const ocupados = Array.from({ length: b.duration }, (_, i) => b.startPeriod + i);
    const hayCruce = periodosDestino.some((p) => ocupados.includes(p));
    if (!hayCruce) return false;

    return (
      b.courseId === bloqueMovido.courseId ||
      b.teacherId === bloqueMovido.teacherId ||
      (b.room && bloqueMovido.room && b.room.toLowerCase() === bloqueMovido.room.toLowerCase())
    );
  });

  const docenteMovido = profesores.find((p) => p.id === bloqueMovido.teacherId);

  // Motivo detallado
  let motivoConflicto = 'No se puede ubicar en ese bloque horario.';
  if (bloquesEnConflicto.length > 0) {
    const primero = bloquesEnConflicto[0];
    if (primero.teacherId === bloqueMovido.teacherId && primero.courseId !== bloqueMovido.courseId) {
      motivoConflicto = `Tope de profesor: ${bloqueMovido.teacherName} ya está haciendo "${primero.subjectName}" en ${primero.courseName} a esa hora.`;
    } else if (primero.courseId === bloqueMovido.courseId) {
      motivoConflicto = `El curso ya tiene "${primero.subjectName}" (${primero.teacherName}) en ese bloque.`;
    } else {
      motivoConflicto = `La sala ${bloqueMovido.room} está ocupada por ${primero.courseName}.`;
    }
  } else if (docenteMovido) {
    const disp = docenteMovido.availability?.[destinoDay]?.[destinoPeriod];
    if (disp === 'unavailable') {
      motivoConflicto = `${bloqueMovido.teacherName} marcó este bloque como NO DISPONIBLE en su matriz.`;
    }
  }

  // OPCIÓN 1: Intercambio directo (Swap) si choca con 1 solo bloque desbloqueado del mismo curso y duración
  if (
    bloquesEnConflicto.length === 1 &&
    !bloquesEnConflicto[0].locked &&
    bloquesEnConflicto[0].courseId === bloqueMovido.courseId &&
    bloquesEnConflicto[0].duration === bloqueMovido.duration &&
    docenteMovido
  ) {
    const otroBloque = bloquesEnConflicto[0];
    const docenteOtro = profesores.find((p) => p.id === otroBloque.teacherId);

    if (docenteOtro) {
      // Simular agenda sin ambos bloques
      const agendaSinAmbos = todosLosBloques.filter(
        (b) => b.id !== bloqueMovido.id && b.id !== otroBloque.id
      );

      const valMovidoEnDestino = validarAsignacionBloque({
        day: destinoDay,
        startPeriod: destinoPeriod,
        duration: bloqueMovido.duration,
        courseId: bloqueMovido.courseId,
        teacher: docenteMovido,
        room: bloqueMovido.room,
        todosLosBloques: agendaSinAmbos,
        bloquesClaseDisponibles: bloquesClase,
        bloquesInstitucionales
      });

      const valOtroEnOrigen = validarAsignacionBloque({
        day: bloqueMovido.day,
        startPeriod: bloqueMovido.startPeriod,
        duration: otroBloque.duration,
        courseId: otroBloque.courseId,
        teacher: docenteOtro,
        room: otroBloque.room,
        todosLosBloques: agendaSinAmbos,
        bloquesClaseDisponibles: bloquesClase,
      });

      if (valMovidoEnDestino.estado !== 'conflicto' && valOtroEnOrigen.estado !== 'conflicto') {
        opciones.push({
          id: 'opt_swap',
          tipo: 'swap',
          titulo: `Intercambiar con ${otroBloque.subjectName}`,
          descripcion: `Mueve ${bloqueMovido.subjectName} al nuevo horario y pasa ${otroBloque.subjectName} (${otroBloque.teacherName}) al bloque que dejaste libre.`,
          cambios: [
            { id: bloqueMovido.id!, day: destinoDay, startPeriod: destinoPeriod },
            { id: otroBloque.id!, day: bloqueMovido.day, startPeriod: bloqueMovido.startPeriod },
          ],
        });
      }
    }
  }

  // OPCIÓN 2: Desplazar los bloques que estorban a otro hueco libre
  if (
    bloquesEnConflicto.length > 0 &&
    bloquesEnConflicto.every((b) => !b.locked) &&
    docenteMovido
  ) {
    const idsConflicto = new Set(bloquesEnConflicto.map((b) => b.id));
    const agendaSimulada: BloqueAsignado[] = [
      ...todosLosBloques.filter((b) => b.id !== bloqueMovido.id && !idsConflicto.has(b.id)),
      { ...bloqueMovido, day: destinoDay, startPeriod: destinoPeriod },
    ];

    // Verificar primero que el bloque movido sea válido si quitamos los que estorban
    const valDestinoLimpio = validarAsignacionBloque({
      day: destinoDay,
      startPeriod: destinoPeriod,
      duration: bloqueMovido.duration,
      courseId: bloqueMovido.courseId,
      teacher: docenteMovido,
      room: bloqueMovido.room,
      todosLosBloques: todosLosBloques.filter(
        (b) => b.id !== bloqueMovido.id && !idsConflicto.has(b.id)
      ),
      bloquesClaseDisponibles: bloquesClase,
    });

    if (valDestinoLimpio.estado !== 'conflicto') {
      const cambiosDesplazamiento: { id: string; day: string; startPeriod: number }[] = [
        { id: bloqueMovido.id!, day: destinoDay, startPeriod: destinoPeriod },
      ];
      let todosReubicados = true;

      for (const bEstorba of bloquesEnConflicto) {
        const profEstorba = profesores.find((p) => p.id === bEstorba.teacherId);
        if (!profEstorba) {
          todosReubicados = false;
          break;
        }

        let huecoEncontrado = false;
        for (const d of diasActivos) {
          if (huecoEncontrado) break;
          for (const p of bloquesClase) {
            const val = validarAsignacionBloque({
              day: d,
              startPeriod: p,
              duration: bEstorba.duration,
              courseId: bEstorba.courseId,
              teacher: profEstorba,
              room: bEstorba.room,
              todosLosBloques: agendaSimulada,
              bloquesClaseDisponibles: bloquesClase,
            });
            if (val.estado === 'valido') {
              agendaSimulada.push({ ...bEstorba, day: d, startPeriod: p });
              cambiosDesplazamiento.push({ id: bEstorba.id!, day: d, startPeriod: p });
              huecoEncontrado = true;
              break;
            }
          }
        }

        if (!huecoEncontrado) {
          todosReubicados = false;
          break;
        }
      }

      if (todosReubicados) {
        const nombresAfectados = bloquesEnConflicto
          .map((b) => `${b.subjectName} (${b.courseName})`)
          .join(', ');
        opciones.push({
          id: 'opt_desplazar',
          tipo: 'desplazar',
          titulo: 'Reubicar automáticamente la clase en conflicto',
          descripcion: `Fija ${bloqueMovido.subjectName} aquí y traslada ${nombresAfectados} a otro bloque libre sin topes.`,
          cambios: cambiosDesplazamiento,
        });
      }
    }
  }

  // OPCIÓN 3: Recálculo automático global fijando este bloque en el destino
  if (docenteMovido) {
    const fijosBase = todosLosBloques.filter((b) => b.locked && b.id !== bloqueMovido.id);
    const bloqueFijadoAhora: BloqueAsignado = {
      ...bloqueMovido,
      day: destinoDay,
      startPeriod: destinoPeriod,
      locked: true,
    };

    const valContraFijos = validarAsignacionBloque({
      day: destinoDay,
      startPeriod: destinoPeriod,
      duration: bloqueMovido.duration,
      courseId: bloqueMovido.courseId,
      teacher: docenteMovido,
      room: bloqueMovido.room,
      todosLosBloques: fijosBase,
      bloquesClaseDisponibles: bloquesClase,
    });

    if (valContraFijos.estado !== 'conflicto') {
      opciones.push({
        id: 'opt_recalcular',
        tipo: 'recalcular_todo',
        titulo: 'Fijar este bloque y recalcular toda la malla',
        descripcion:
          'Bloquea esta clase en su nueva ubicación con candado y reordena automáticamente todas las piezas sueltas del colegio.',
      });
    }
  }

  return { motivoConflicto, opciones };
}
