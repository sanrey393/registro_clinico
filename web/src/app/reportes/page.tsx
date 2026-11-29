"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, FileDown, FileSpreadsheet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch, downloadPdf } from "@/lib/api";

interface Bucket {
  label: string;
  count: number;
}

interface ReportSummary {
  totales: {
    pacientes: number;
    historias: number;
    citas: number;
    sesiones: number;
    recetas: number;
    facturas: number;
    total_cobrado: number;
    total_pendiente: number;
  };
  por_pnf: Bucket[];
  por_sexo: Bucket[];
  por_condicion: Bucket[];
  top_diagnosticos: Bucket[];
  citas_estado: Bucket[];
  pacientes: Array<Record<string, unknown>>;
  historias: Array<Record<string, unknown>>;
}

function BarList({ title, items }: { title: string; items: Bucket[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="clinical-card p-5 space-y-3">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-[#0F766E]" />
        <h2 className="text-sm font-bold">{title}</h2>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-[var(--text-secondary)] py-4">Sin datos registrados.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate pr-2">{item.label}</span>
                <span className="font-mono font-semibold tabular-nums">{item.count}</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2A72DE]"
                  style={{ width: `${Math.round((item.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ReportesPage() {
  const [data, setData] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<ReportSummary>("/api/reportes/summary")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = () => {
    if (!data?.pacientes?.length) return;
    const cols = ["nombre", "cedula", "sexo", "edad", "telefono", "email", "pnf", "trayecto", "seccion"];
    const rows = [
      cols.join(","),
      ...data.pacientes.map((p) =>
        cols
          .map((c) => `"${String(p[c] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Reporte_Pacientes_PSIQUE.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Reportes y Estadísticas Clínicas"
      subtitle="Distribución por PNF, condiciones clínicas, diagnósticos CIE-10 y exportación"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            disabled={!data?.pacientes?.length}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] flex items-center gap-1.5 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Exportar CSV (Excel)</span>
          </button>
          <button
            onClick={() =>
              data &&
              downloadPdf(
                "/api/pdf/listado-historias",
                { historias: data.historias, filtros: {} },
                "Reporte_Historias_PSIQUE.pdf"
              )
            }
            disabled={!data}
            className="clinical-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Reporte PDF</span>
          </button>
        </div>
      }
    >
      {loading || !data ? (
        <div className="clinical-card p-8 text-center text-xs text-[var(--text-secondary)]">
          Generando estadísticas…
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Pacientes", val: data.totales.pacientes },
              { label: "Historias Clínicas", val: data.totales.historias },
              { label: "Sesiones", val: data.totales.sesiones },
              { label: "Recetas", val: data.totales.recetas },
            ].map((k) => (
              <div key={k.label} className="clinical-card p-4">
                <div className="text-xs text-[var(--text-secondary)]">{k.label}</div>
                <div className="text-2xl font-bold tabular-nums mt-1">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BarList title="Pacientes por PNF / Programa" items={data.por_pnf} />
            <BarList title="Condiciones Clínicas (IPX)" items={data.por_condicion} />
            <BarList title="Top Diagnósticos CIE-10" items={data.top_diagnosticos} />
            <BarList title="Citas por Estado" items={data.citas_estado} />
          </div>
        </div>
      )}
    </AppShell>
  );
}
