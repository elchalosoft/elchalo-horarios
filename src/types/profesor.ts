export type EstadoDisponibilidad = 'available' | 'preferred' | 'unavailable';

export type MatrizDisponibilidad = Record<string, Record<number, EstadoDisponibilidad>>;

export interface Profesor {
  id?: string;
  rut: string;
  name: string;
  specialties: string[];
  contractHours: number;
  maxWeeklyTeachingHours: number;
  active: boolean;
  esPIE?: boolean;
  availability: MatrizDisponibilidad;
  observaciones?: string;
}

export const DIAS_SEMANA = [
  { key: 'MONDAY', label: 'Lunes' },
  { key: 'TUESDAY', label: 'Martes' },
  { key: 'WEDNESDAY', label: 'Miércoles' },
  { key: 'THURSDAY', label: 'Jueves' },
  { key: 'FRIDAY', label: 'Viernes' },
];
