'use client';

import React, { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { Profesor, MatrizDisponibilidad, DIAS_SEMANA } from '@/types/profesor';
import { TODAS_ASIGNATURAS_MINEDUC } from '@/lib/mallasMineduc';
import {
  descargarPlantillaExcelProfesores,
  leerExcelProfesores,
} from '@/lib/excelProfesores';
import MatrizDisponibilidadComponent from '@/components/MatrizDisponibilidad';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  UserCheck,
  Search,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';

const BLOQUES_JORNADA: number[] = [ 1, 2, 3, 4, 5, 6, 7, 8 ];

const crearMatrizInicial = (): MatrizDisponibilidad => {
  const matriz: MatrizDisponibilidad = {};
  DIAS_SEMANA.forEach((d) => {
    matriz[d.key] = {};
    BLOQUES_JORNADA.forEach((b: number) => {
      matriz[d.key][b] = 'available';
    });
  });
  return matriz;
};

export default function ProfesoresPage() {
  const { perfil } = useAuth();
  const colegioId = perfil?.colegioId || 'colegio_demo';

  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [importandoExcel, setImportandoExcel] = useState(false);

  // Estados del formulario
  const [rut, setRut] = useState('');
  const [name, setName] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [busquedaAsignatura, setBusquedaAsignatura] = useState('');
  const [otraAsignatura, setOtraAsignatura] = useState('');
  const [contractHours, setContractHours] = useState(44);
  const [maxWeeklyTeachingHours, setMaxWeeklyTeachingHours] = useState(28);
  const [active, setActive] = useState(true);
  const [esPIE, setEsPIE] = useState(false);
  const [observaciones, setObservaciones] = useState('');
  const [availability, setAvailability] = useState<MatrizDisponibilidad>(crearMatrizInicial());

  useEffect(() => {
    const q = query(
      collection(db, 'colegios', colegioId, 'profesores'),
      orderBy('name', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const lista = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Profesor, 'id'>),
      }));
      setProfesores(lista);
    });
    return () => unsubscribe();
  }, [colegioId]);
  const handleContractChange = (horas: number) => {
    setContractHours(horas);
    setMaxWeeklyTeachingHours(Math.floor(horas * 0.65));
  };

  const toggleAsignatura = (nombreAsig: string) => {
    setSpecialties((prev) =>
      prev.includes(nombreAsig)
        ? prev.filter((item) => item !== nombreAsig)
        : [...prev, nombreAsig]
    );
  };

  const agregarOtraAsignatura = () => {
    const limpia = otraAsignatura.trim();
    if (!limpia) return;
    if (!specialties.includes(limpia)) {
      setSpecialties([...specialties, limpia]);
    }
    setOtraAsignatura('');
  };

  const abrirNuevo = () => {
    setEditandoId(null);
    setRut('');
    setName('');
    setSpecialties([]);
    setBusquedaAsignatura('');
    setOtraAsignatura('');
    setContractHours(44);
    setMaxWeeklyTeachingHours(28);
    setActive(true);
    setEsPIE(false);
    setObservaciones('');
    setAvailability(crearMatrizInicial());
    setModalAbierto(true);
  };

  const abrirEditar = (prof: Profesor) => {
    setEditandoId(prof.id || null);
    setRut(prof.rut || '');
    setName(prof.name);
    setSpecialties(prof.specialties || []);
    setBusquedaAsignatura('');
    setOtraAsignatura('');
    setContractHours(prof.contractHours);
    setMaxWeeklyTeachingHours(prof.maxWeeklyTeachingHours);
    setActive(prof.active);
    setEsPIE(Boolean(prof.esPIE));
    setObservaciones(prof.observaciones || '');
    setAvailability(prof.availability || crearMatrizInicial());
    setModalAbierto(true);
  };

  const guardarProfesor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (specialties.length === 0) {
      alert('Selecciona al menos una asignatura que imparte el docente.');
      return;
    }

    setGuardando(true);
    try {
      const payload: Omit<Profesor, 'id'> = {
        rut: rut.trim(),
        name: name.trim(),
        specialties,
        contractHours: Number(contractHours),
        maxWeeklyTeachingHours: Number(maxWeeklyTeachingHours),
        active,
        esPIE,
        availability,
        observaciones: observaciones.trim(),
      };

      if (editandoId) {
        await updateDoc(doc(db, 'colegios', colegioId, 'profesores', editandoId), payload);
      } else {
        await addDoc(collection(db, 'colegios', colegioId, 'profesores'), payload);
      }
      setModalAbierto(false);
    } catch (error) {
      console.error('Error al guardar docente:', error);
      alert('No se pudo guardar el docente. Revisa tu conexión o reglas de Firebase.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarProfesor = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este docente del sistema?')) return;
    await deleteDoc(doc(db, 'colegios', colegioId, 'profesores', id));
  };

  const handleSubirExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setImportandoExcel(true);
    try {
      const nuevosDocentes = await leerExcelProfesores(archivo);
      if (nuevosDocentes.length === 0) {
        alert('No se encontraron filas válidas. Asegúrate de usar la plantilla Excel modelo.');
        return;
      }

      const batch = writeBatch(db);
      nuevosDocentes.forEach((docente) => {
        const ref = doc(collection(db, 'colegios', colegioId, 'profesores'));
        batch.set(ref, docente);
      });

      await batch.commit();
      alert(`¡Carga exitosa! Se importaron ${nuevosDocentes.length} profesores al sistema.`);
    } catch (error) {
      console.error('Error al importar Excel:', error);
      alert('Ocurrió un error al leer el archivo Excel. Verifica el formato.');
    } finally {
      setImportandoExcel(false);
      e.target.value = '';
    }
  };

  const profesoresFiltrados = profesores.filter(
    (p) =>
      p.name.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.specialties.some((s) => s.toLowerCase().includes(busqueda.toLowerCase()))
  );

  const asignaturasFiltradasCatalogo = TODAS_ASIGNATURAS_MINEDUC.filter((asig) => {
    const limpiar = (txt: string) =>
      txt
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    return limpiar(asig).includes(limpiar(busquedaAsignatura));
  });
  return (
    <div className="min-h-screen bg-[#0B1120] p-6 text-slate-100">
      <div className="mx-auto max-w-6xl">
        {/* Encabezado */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              elChalo Horarios
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white">Cuerpo Docente</h1>
            <p className="text-sm text-slate-400">
              Administra cargas horarias, especialidades y bloques de disponibilidad semanal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={descargarPlantillaExcelProfesores}
              className="flex items-center gap-2 rounded-lg border border-[#1F2937] bg-[#111827] px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Plantilla Excel
            </button>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20">
              <Upload className="h-4 w-4" />
              {importandoExcel ? 'Importando...' : 'Importar Excel'}
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleSubirExcel}
                disabled={importandoExcel}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={abrirNuevo}
              className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
            >
              <Plus className="h-4 w-4" />
              Nuevo Profesor
            </button>
          </div>
        </div>

        {/* Buscador */}
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#1F2937] bg-[#111827] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o asignatura..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
        </div>

        {/* Tabla de Profesores */}
        <div className="overflow-hidden rounded-xl border border-[#1F2937] bg-[#111827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#1F2937] bg-slate-900/50 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Docente</th>
                  <th className="px-4 py-3.5">Especialidades</th>
                  <th className="px-4 py-3.5">Contrato / Lectivas</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]">
                {profesoresFiltrados.map((prof) => (
                  <tr key={prof.id} className="transition hover:bg-slate-800/40">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2 font-medium text-white">
                        <span>{prof.name}</span>
                        {prof.esPIE && (
                          <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                            PIE
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">{prof.rut || 'Sin RUT'}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {prof.specialties.map((esp, i) => (
                          <span
                            key={i}
                            className="rounded-md bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-400"
                          >
                            {esp}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      <span className="font-semibold text-white">
                        {prof.maxWeeklyTeachingHours}h
                      </span>{' '}
                      lectivas / {prof.contractHours}h contrato
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          prof.active
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        <UserCheck className="h-3 w-3" />
                        {prof.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => abrirEditar(prof)}
                        className="mr-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => prof.id && eliminarProfesor(prof.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {profesoresFiltrados.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No se encontraron docentes. Haz clic en &quot;Nuevo Profesor&quot; o importa
                      un archivo Excel.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* Modal de Creación / Edición */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#1F2937] bg-[#0B1120] p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-[#1F2937] pb-4">
              <h2 className="text-lg font-bold text-white">
                {editandoId ? 'Editar Ficha Docente' : 'Registrar Nuevo Docente'}
              </h2>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={guardarProfesor} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Nombre Completo *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Juan Pérez González"
                    className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    RUT (Opcional)
                  </label>
                  <input
                    value={rut}
                    onChange={(e) => setRut(e.target.value)}
                    placeholder="Ej. 12.345.678-9"
                    className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Horas Contrato Semanal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={44}
                    value={contractHours}
                    onChange={(e) => handleContractChange(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Máx. Horas Lectivas (Sugerido 65%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={44}
                    value={maxWeeklyTeachingHours}
                    onChange={(e) => setMaxWeeklyTeachingHours(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Selector de Especialidades Oficiales con Autocompletado */}
              <div>
                <label className="mb-2 block text-xs font-medium text-slate-400">
                  Asignaturas asignadas a este docente (escribe para buscar o haz clic en × para quitar) *
                </label>

                <div className="mb-3 flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/5 p-2.5">
                  {specialties.length > 0 ? (
                    specialties.map((asig) => {
                      const esOficial = TODAS_ASIGNATURAS_MINEDUC.includes(asig);
                      return (
                        <span
                          key={asig}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                            esOficial
                              ? 'border-blue-500/50 bg-blue-500/20 text-blue-200'
                              : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          <span>{asig}</span>
                          <button
                            type="button"
                            onClick={() => toggleAsignatura(asig)}
                            className="rounded-full p-0.5 text-slate-300 hover:bg-red-500/20 hover:text-red-400"
                            title="Quitar asignatura"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-500">
                      Ninguna asignatura seleccionada aún.
                    </span>
                  )}
                </div>
                <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-3">
                  <div className="relative mb-2.5">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={busquedaAsignatura}
                      onChange={(e) => setBusquedaAsignatura(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (busquedaAsignatura.trim() && asignaturasFiltradasCatalogo.length > 0) {
                            const primera = asignaturasFiltradasCatalogo[0];
                            if (!specialties.includes(primera)) {
                              toggleAsignatura(primera);
                            }
                            setBusquedaAsignatura('');
                          }
                        }
                      }}
                      placeholder="Escribe para filtrar (ej. Lenguaje, Acuicultura, Párvulos, PIE)..."
                      className="w-full rounded-lg border border-[#1F2937] bg-[#0B1120] py-1.5 pl-8 pr-8 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    {busquedaAsignatura && (
                      <button
                        type="button"
                        onClick={() => setBusquedaAsignatura('')}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="max-h-36 overflow-y-auto">
                    <div className="flex flex-wrap gap-1.5">
                      {asignaturasFiltradasCatalogo.map((asig) => {
                        const seleccionada = specialties.includes(asig);
                        return (
                          <button
                            key={asig}
                            type="button"
                            onClick={() => {
                              toggleAsignatura(asig);
                              setBusquedaAsignatura('');
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                              seleccionada
                                ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                                : 'border-[#1F2937] bg-[#0B1120] text-slate-300 hover:border-blue-500/50 hover:text-white'
                            }`}
                          >
                            {seleccionada ? '✓ ' : '+ '}
                            {asig}
                          </button>
                        );
                      })}

                      {asignaturasFiltradasCatalogo.length === 0 && (
                        <p className="py-2 text-xs text-slate-500">
                          No hay coincidencias oficiales para &quot;{busquedaAsignatura}&quot;.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2 border-t border-[#1F2937] pt-3">
                    <input
                      type="text"
                      value={otraAsignatura}
                      onChange={(e) => setOtraAsignatura(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          agregarOtraAsignatura();
                        }
                      }}
                      placeholder="¿Taller propio del colegio? Escríbelo y presiona Agregar..."
                      className="flex-1 rounded-lg border border-[#1F2937] bg-[#0B1120] px-2.5 py-1 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={agregarOtraAsignatura}
                      className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              </div>

              {/* Matriz de Disponibilidad */}
              <div>
                <label className="mb-2 block text-xs font-medium text-slate-400">
                  Disponibilidad Horaria Semanal
                </label>
                <MatrizDisponibilidadComponent
                  bloques={BLOQUES_JORNADA}
                  value={availability}
                  onChange={setAvailability}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Observaciones / Restricciones especiales
                  </label>
                  <input
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej. Viernes tarde reunión PIE / No asignar primera hora"
                    className="w-full rounded-lg border border-[#1F2937] bg-[#111827] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => setActive(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-blue-600"
                    />
                    Docente activo en malla
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-purple-300">
                    <input
                      type="checkbox"
                      checked={esPIE}
                      onChange={(e) => setEsPIE(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-purple-600"
                    />
                    Educadora PIE / Técnico Párvulos
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#1F2937] pt-4">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="rounded-lg border border-[#1F2937] px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {guardando ? 'Guardando...' : 'Guardar Ficha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
