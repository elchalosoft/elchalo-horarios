'use client';

import React, { useState } from 'react';
import { DIAS_SEMANA, EstadoDisponibilidad, MatrizDisponibilidad as TipoMatriz } from '@/types/profesor';
import { Check, Star, X } from 'lucide-react';

interface Props {
  bloques: number[];
  value: TipoMatriz;
  onChange: (nuevaMatriz: TipoMatriz) => void;
}

const ESTADOS: {
  id: EstadoDisponibilidad;
  label: string;
  color: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'available',
    label: 'Disponible',
    color: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300',
    icon: <Check className="h-3.5 w-3.5" />,
  },
  {
    id: 'preferred',
    label: 'Preferente',
    color: 'bg-blue-500/20 border-blue-500/50 text-blue-300',
    icon: <Star className="h-3.5 w-3.5" />,
  },
  {
    id: 'unavailable',
    label: 'No disponible',
    color: 'bg-red-500/20 border-red-500/50 text-red-300',
    icon: <X className="h-3.5 w-3.5" />,
  },
];

export default function MatrizDisponibilidad({ bloques, value, onChange }: Props) {
  const [pincelActivo, setPincelActivo] = useState<EstadoDisponibilidad>('unavailable');
  const [arrastrando, setArrastrando] = useState(false);

  const aplicarEstado = (dia: string, bloque: number, estado?: EstadoDisponibilidad) => {
    const estadoFinal = estado || pincelActivo;
    onChange({
      ...value,
      [dia]: {
        ...(value[dia] || {}),
        [bloque]: estadoFinal,
      },
    });
  };

  const handleMouseDown = (dia: string, bloque: number) => {
    setArrastrando(true);
    const actual = value[dia]?.[bloque] || 'available';
    const siguiente = actual === pincelActivo ? 'available' : pincelActivo;
    aplicarEstado(dia, bloque, siguiente);
  };

  const handleMouseEnter = (dia: string, bloque: number) => {
    if (!arrastrando) return;
    aplicarEstado(dia, bloque, pincelActivo);
  };

  const marcarTodo = (estado: EstadoDisponibilidad) => {
    const nueva: TipoMatriz = {};
    DIAS_SEMANA.forEach((d) => {
      nueva[d.key] = {};
      bloques.forEach((b) => {
        nueva[d.key][b] = estado;
      });
    });
    onChange(nueva);
  };

  return (
    <div
      className="select-none rounded-xl border border-[#1F2937] bg-[#111827] p-4"
      onMouseUp={() => setArrastrando(false)}
      onMouseLeave={() => setArrastrando(false)}
    >
      {/* Selector de pincel */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400">Pincel (clic o arrastre):</span>
          {ESTADOS.map((est) => (
            <button
              key={est.id}
              type="button"
              onClick={() => setPincelActivo(est.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                pincelActivo === est.id
                  ? `${est.color} ring-2 ring-white/20`
                  : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:text-slate-200'
              }`}
            >
              {est.icon}
              {est.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => marcarTodo('available')}
          className="text-xs font-medium text-blue-400 hover:underline"
        >
          Liberar toda la semana
        </button>
      </div>

      {/* Grilla semanal */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-center text-xs">
          <thead>
            <tr>
              <th className="w-24 border-b border-slate-800 p-2 text-left font-medium text-slate-400">
                Bloque
              </th>
              {DIAS_SEMANA.map((dia) => (
                <th
                  key={dia.key}
                  className="border-b border-slate-800 p-2 font-semibold text-slate-200"
                >
                  {dia.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bloques.map((bloque) => (
              <tr key={bloque} className="border-b border-slate-800/60">
                <td className="p-2 text-left font-medium text-slate-400">Bloque {bloque}</td>
                {DIAS_SEMANA.map((dia) => {
                  const estado = value[dia.key]?.[bloque] || 'available';
                  const info = ESTADOS.find((e) => e.id === estado)!;
                  return (
                    <td key={`${dia.key}-${bloque}`} className="p-1">
                      <div
                        onMouseDown={() => handleMouseDown(dia.key, bloque)}
                        onMouseEnter={() => handleMouseEnter(dia.key, bloque)}
                        className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-md border font-medium transition-colors ${info.color}`}
                      >
                        {info.icon}
                        <span className="hidden sm:inline">{info.label}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
