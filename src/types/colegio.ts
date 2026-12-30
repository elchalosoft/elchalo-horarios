export type TipoBloque = 'clase' | 'recreo' | 'colacion';

export interface BloqueJornada {
  id: string;
  numero?: number;
  etiqueta: string;
  inicio: string;
  fin: string;
  tipo: TipoBloque;
}

export interface ConfiguracionColegio {
  nombre: string;
  academicYear: number;
  diasFuncionamiento: string[];
  bloques: BloqueJornada[];
}

export interface BloqueInstitucional {
  id: string;
  nombre: string;       // Ej: "Orientación / Consejo de Curso", "Talleres JEC"
  day: string;          // Ej: "MONDAY"
  startPeriod: number;  // Ej: 5
  duration: number;     // Ej: 2 (para 5ª y 6ª hora)
  color: string;        // Ej: "#84CC16"
}

export interface ConfiguracionColegio {
  nombre: string;
  academicYear: number;
  diasFuncionamiento: string[];
  bloques: BloqueJornada[];
  bloquesInstitucionales?: BloqueInstitucional[]; // <--- NUEVO
}


export interface AsignaturaMalla {
  id: string;
  nombre: string;
  color: string;
  horasSemanales: number;
  blockPattern: number[];
  requiereLaboratorio: boolean;
}

export interface Curso {
  id?: string;
  nombre: string;
  nivel: string;
  jornada: 'mañana' | 'tarde' | 'completa';
  sala: string;
  malla: AsignaturaMalla[];
}
