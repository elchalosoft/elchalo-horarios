import * as XLSX from 'xlsx';
import { Profesor, MatrizDisponibilidad, DIAS_SEMANA } from '@/types/profesor';

const BLOQUES_DEFECTO = [ 1, 2, 3, 4, 5, 6, 7, 8 ];

const crearMatrizDisponible = (): MatrizDisponibilidad => {
  const matriz: MatrizDisponibilidad = {};
  DIAS_SEMANA.forEach((d) => {
    matriz[d.key] = {};
    BLOQUES_DEFECTO.forEach((b) => {
      matriz[d.key][b] = 'available';
    });
  });
  return matriz;
};

// 1. Descarga una plantilla Excel limpia con las columnas exactas
export function descargarPlantillaExcelProfesores() {
  const filasEjemplo = [
    {
      Nombre: 'Juan Pérez González',
      RUT: '12.345.678-9',
      Asignaturas: 'Matemática, Física',
      Horas_Contrato: 44,
      Horas_Lectivas: 28,
      PIE: 'NO',
      Observaciones: 'Sin restricciones',
    },
    {
      Nombre: 'María Soto Vargas',
      RUT: '15.678.901-2',
      Asignaturas: 'Apoyo PIE / Codocencia, Aula de Recursos PIE',
      Horas_Contrato: 40,
      Horas_Lectivas: 26,
      PIE: 'SI',
      Observaciones: 'Educadora Diferencial 1° y 2° Medio',
    },
  ];
  const hoja = XLSX.utils.json_to_sheet(filasEjemplo);
  // Ajustar ancho de columnas
  hoja['!cols'] = [
    { wch: 28 },
    { wch: 15 },
    { wch: 42 },
    { wch: 16 },
    { wch: 16 },
    { wch: 30 },
  ];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Profesores');
  XLSX.writeFile(libro, 'Plantilla_Profesores_elChalo.xlsx');
}

// 2. Lee el archivo Excel subido y lo convierte en fichas listas para Firestore
export async function leerExcelProfesores(archivo: File): Promise<Omit<Profesor, 'id'>[]> {
  const buffer = await archivo.arrayBuffer();
  const libro = XLSX.read(buffer, { type: 'array' });
  const primeraHoja = libro.Sheets[libro.SheetNames[0]];
  const filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(primeraHoja);

  const docentesProcesados: Omit<Profesor, 'id'>[] = [];

  filas.forEach((fila) => {
    const nombre = String(fila['Nombre'] || fila['nombre'] || '').trim();
    if (!nombre) return; // Ignorar filas vacías

    const rut = String(fila['RUT'] || fila['rut'] || '').trim();
    const asigTexto = String(
      fila['Asignaturas'] || fila['asignaturas'] || fila['Especialidades'] || ''
    );

    const specialties = asigTexto
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const contractHours = Number(fila['Horas_Contrato'] || fila['horas_contrato'] || 44);
    const lectivasRaw = Number(fila['Horas_Lectivas'] || fila['horas_lectivas'] || 0);
    const maxWeeklyTeachingHours =
      lectivasRaw > 0 ? lectivasRaw : Math.floor(contractHours * 0.65);

    const observaciones = String(fila['Observaciones'] || fila['observaciones'] || '').trim();

        const pieTexto = String(fila['PIE'] || fila['pie'] || '').trim().toUpperCase();
    const esPIE = pieTexto === 'SI' || pieTexto === 'SÍ' || pieTexto === 'TRUE' || pieTexto === '1';

    docentesProcesados.push({
      name: nombre,
      rut,
      specialties: specialties.length > 0 ? specialties : ['Por asignar'],
      contractHours,
      maxWeeklyTeachingHours,
      active: true,
      availability: crearMatrizDisponible(),
      observaciones,
      esPIE,
    });
  });

  return docentesProcesados;
}
