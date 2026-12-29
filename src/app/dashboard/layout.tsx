'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Settings,
  Users,
  BookOpen,
  CalendarRange,
  FileSpreadsheet,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';

const MENU_ITEMS = [
  {
    name: 'Resumen General',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Configuración Colegio',
    href: '/dashboard/configuracion',
    icon: Settings,
  },
  {
    name: 'Profesores',
    href: '/dashboard/profesores',
    icon: Users,
  },
  {
    name: 'Cursos y Malla',
    href: '/dashboard/cursos-malla',
    icon: BookOpen,
  },
  {
    name: 'Editor de Horario',
    href: '/dashboard/editor-horario',
    icon: CalendarRange,
  },
  {
    name: 'Reportes y PDF',
    href: '/dashboard/reportes',
    icon: FileSpreadsheet,
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
      {/* Fondo oscuro al abrir menú en móvil */}
      {menuMovilAbierto && (
        <div
          onClick={() => setMenuMovilAbierto(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Menú Lateral Fijo */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#1F2937] bg-[#111827] transition-transform duration-200 lg:static lg:translate-x-0 ${
          menuMovilAbierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Marca elChalo Horarios */}
        <div className="flex h-16 items-center justify-between border-b border-[#1F2937] px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B82F6] text-white shadow-md shadow-blue-500/20">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-white">
                elChalo Horarios
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                Gestión Académica
              </span>
            </div>
          </Link>
          <button
            onClick={() => setMenuMovilAbierto(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selector rápido de Establecimiento / Año */}
        <div className="border-b border-[#1F2937] p-4">
          <div className="rounded-lg border border-[#1F2937] bg-[#0B1120] px-3 py-2">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Establecimiento</p>
            <p className="truncate text-xs font-semibold text-slate-200">
              Colegio Demo • Año 2027
            </p>
          </div>
        </div>

        {/* Enlaces de Navegación */}
        <nav className="flex-1 space-y-1 p-3">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const activo =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuMovilAbierto(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  activo
                    ? 'bg-[#3B82F6] text-white shadow-sm shadow-blue-500/20'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Pie del Sidebar */}
        <div className="border-t border-[#1F2937] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-blue-400">
              UTP
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-xs font-medium text-white">Encargado Horarios</p>
              <p className="truncate text-[11px] text-slate-400">Administrador</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Contenedor Principal */}
      <div className="flex flex-1 flex-col">
        {/* Barra Superior Móvil */}
        <header className="flex h-14 items-center justify-between border-b border-[#1F2937] bg-[#111827] px-4 lg:hidden">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#3B82F6]" />
            <span className="text-sm font-bold text-white">elChalo Horarios</span>
          </div>
          <button
            onClick={() => setMenuMovilAbierto(true)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {/* Contenido de cada página */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
