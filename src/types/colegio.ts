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
