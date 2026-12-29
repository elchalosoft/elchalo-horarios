import { AsignaturaMalla } from '@/types/colegio';

export interface PlantillaMalla {
  id: string;
  titulo: string;
  descripcion: string;
  asignaturas: Omit<AsignaturaMalla, 'id'>[];
}

export const PLANTILLAS_MINEDUC: PlantillaMalla[] = [
  {
    id: 'basica_1_4',
    titulo: '1° a 4° Básico (JEC - 38 hrs)',
    descripcion: 'Plan de estudio oficial MINEDUC Jornada Escolar Completa',
    asignaturas: [
      { nombre: 'Lenguaje y Comunicación', color: '#3B82F6', horasSemanales: 8, blockPattern: [ 2, 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Historia, Geografía y Cs. Sociales', color: '#F59E0B', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Ciencias Naturales', color: '#10B981', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Artes Visuales', color: '#EC4899', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Música', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Física y Salud', color: '#06B6D4', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación', color: '#84CC16', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Tecnología', color: '#64748B', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Religión', color: '#A855F7', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Taller Libre Disposición', color: '#F97316', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
    ],
  },
  {
    id: 'basica_5_6',
    titulo: '5° y 6° Básico (JEC - 38 hrs)',
    descripcion: 'Incluye Inglés obligatorio en el plan común MINEDUC',
    asignaturas: [
      { nombre: 'Lenguaje y Comunicación', color: '#3B82F6', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Historia, Geografía y Cs. Sociales', color: '#F59E0B', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Ciencias Naturales', color: '#10B981', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Artes Visuales', color: '#EC4899', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Música', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Física y Salud', color: '#06B6D4', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación', color: '#84CC16', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Tecnología', color: '#64748B', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Religión', color: '#A855F7', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Taller Libre Disposición', color: '#F97316', horasSemanales: 5, blockPattern: [ 2, 2, 1 ], requiereLaboratorio: false },
    ],
  },
  {
    id: 'basica_7_8',
    titulo: '7° y 8° Básico (JEC - 38 hrs)',
    descripcion: 'Plan de estudio oficial MINEDUC para cierre de Enseñanza Básica',
    asignaturas: [
      { nombre: 'Lengua y Literatura', color: '#3B82F6', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Historia, Geografía y Cs. Sociales', color: '#F59E0B', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Ciencias Naturales', color: '#10B981', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: true },
      { nombre: 'Artes Visuales', color: '#EC4899', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Música', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Física y Salud', color: '#06B6D4', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación', color: '#84CC16', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Tecnología', color: '#64748B', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Religión', color: '#A855F7', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Taller Libre Disposición', color: '#F97316', horasSemanales: 5, blockPattern: [ 2, 2, 1 ], requiereLaboratorio: false },
    ],
  },
  {
    id: 'media_1_2',
    titulo: '1° y 2° Medio (JEC - 42 hrs)',
    descripcion: 'Plan común oficial de Formación General MINEDUC',
    asignaturas: [
      { nombre: 'Lengua y Literatura', color: '#3B82F6', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 7, blockPattern: [ 2, 2, 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Historia, Geografía y Cs. Sociales', color: '#F59E0B', horasSemanales: 4, blockPattern: [ 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Biología', color: '#10B981', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: true },
      { nombre: 'Física', color: '#14B8A6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: true },
      { nombre: 'Química', color: '#22C55E', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: true },
      { nombre: 'Artes Visuales / Música', color: '#EC4899', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Física y Salud', color: '#06B6D4', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación', color: '#84CC16', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Tecnología', color: '#64748B', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Religión', color: '#A855F7', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Taller Libre Disposición', color: '#F97316', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
    ],
  },
  {
    id: 'media_3_4_hc',
    titulo: '3° y 4° Medio HC (Plan Común - 27 hrs)',
    descripcion: 'Plan Común de Formación General (luego agregas los 3 electivos de 6 hrs)',
    asignaturas: [
      { nombre: 'Lengua y Literatura', color: '#3B82F6', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Ciudadana', color: '#F59E0B', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Filosofía', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Ciencias para la Ciudadanía', color: '#10B981', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: true },
      { nombre: 'Educación Física / Artes (Común)', color: '#06B6D4', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación', color: '#84CC16', horasSemanales: 1, blockPattern: [ 1 ], requiereLaboratorio: false },
      { nombre: 'Religión', color: '#A855F7', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Electivo Profundización 1', color: '#EC4899', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Electivo Profundización 2', color: '#F97316', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
      { nombre: 'Electivo Profundización 3', color: '#14B8A6', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
    ],
  },
    {
    id: 'media_3_4_tp_acuicultura',
    titulo: '3° y 4° Medio TP: Acuicultura (42 hrs)',
    descripcion: 'Plan Común TP (16h) + Módulos Especialidad Acuícola (26h)',
    asignaturas: [
      { nombre: 'Lengua y Literatura', color: '#3B82F6', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Ciudadana', color: '#F59E0B', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Filosofía', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Ciencias para la Ciudadanía', color: '#10B981', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: true },
      { nombre: 'Orientación / Consejo de Curso', color: '#84CC16', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Cultivo de Peces y Moluscos', color: '#06B6D4', horasSemanales: 8, blockPattern: [ 4, 4 ], requiereLaboratorio: true },
      { nombre: 'Monitoreo Ambiental y Calidad de Agua', color: '#14B8A6', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: true },
      { nombre: 'Sanidad y Nutrición Acuícola', color: '#22C55E', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: true },
      { nombre: 'Gestión y Normativa Acuícola', color: '#F97316', horasSemanales: 6, blockPattern: [ 2, 2, 2 ], requiereLaboratorio: false },
    ],
  },
  {
    id: 'media_3_4_tp_administracion',
    titulo: '3° y 4° Medio TP: Administración (42 hrs)',
    descripcion: 'Plan Común TP (16h) + Módulos Contabilidad, RRHH y Logística (26h)',
    asignaturas: [
      { nombre: 'Lengua y Literatura', color: '#3B82F6', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Ciudadana', color: '#F59E0B', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Filosofía', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Ciencias para la Ciudadanía', color: '#10B981', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación / Consejo de Curso', color: '#84CC16', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Gestión Comercial y Tributaria', color: '#06B6D4', horasSemanales: 8, blockPattern: [ 4, 2, 2 ], requiereLaboratorio: true },
      { nombre: 'Contabilidad y Cálculo de Remuneraciones', color: '#EC4899', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: true },
      { nombre: 'Gestión de Recursos Humanos', color: '#F97316', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: false },
      { nombre: 'Logística y Operaciones', color: '#14B8A6', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: false },
    ],
  },
  {
    id: 'media_3_4_tp_industrial',
    titulo: '3° y 4° Medio TP: Electricidad / Mecánica (42 hrs)',
    descripcion: 'Plan Común TP (16h) + Talleres Prácticos de Especialidad (26h)',
    asignaturas: [
      { nombre: 'Lengua y Literatura', color: '#3B82F6', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Matemática', color: '#EF4444', horasSemanales: 3, blockPattern: [ 2, 1 ], requiereLaboratorio: false },
      { nombre: 'Idioma Extranjero: Inglés', color: '#6366F1', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Educación Ciudadana', color: '#F59E0B', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Filosofía', color: '#8B5CF6', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Ciencias para la Ciudadanía', color: '#10B981', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Orientación / Consejo de Curso', color: '#84CC16', horasSemanales: 2, blockPattern: [ 2 ], requiereLaboratorio: false },
      { nombre: 'Taller de Instalaciones y Montaje', color: '#F97316', horasSemanales: 8, blockPattern: [ 4, 4 ], requiereLaboratorio: true },
      { nombre: 'Mantenimiento y Diagnóstico de Sistemas', color: '#06B6D4', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: true },
      { nombre: 'Automatización y Control', color: '#8B5CF6', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: true },
      { nombre: 'Interpretación de Planos y Seguridad', color: '#EC4899', horasSemanales: 6, blockPattern: [ 3, 3 ], requiereLaboratorio: false },
    ],
  },

];
export const TODAS_ASIGNATURAS_MINEDUC: string[] = Array.from(
  new Set(
    PLANTILLAS_MINEDUC.flatMap((plantilla) =>
      plantilla.asignaturas.map((asig) => asig.nombre)
    )
  )
).sort((a, b) => a.localeCompare(b, 'es'));
