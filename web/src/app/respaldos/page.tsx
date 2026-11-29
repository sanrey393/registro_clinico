"use client";

import React, { useState } from "react";
import { HardDriveDownload, Upload, CheckCircle2, AlertCircle, Database } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { downloadAuthFile, getStoredSession } from "@/lib/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export default function RespaldosPage() {
  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [resultMsg, setResultMsg] = useState("");
  const [error, setError] = useState("");

  const handleExport = async () => {
    setError("");
    setResultMsg("");
    setDownloading(true);
    try {
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      await downloadAuthFile("/api/backup/export", `Respaldo_PSIQUE_${today}.clinicabak`);
      setResultMsg("Respaldo .clinicabak generado y descargado correctamente.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo exportar el respaldo");
    } finally {
      setDownloading(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setResultMsg("");
    setRestoring(true);
    try {
      const session = getStoredSession();
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/backup/restore`, {
        method: "POST",
        headers: session?.id_token ? { Authorization: `Bearer ${session.id_token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "No se pudo restaurar el respaldo");
      }
      const detalle = Object.entries(data.restored || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join(" · ");
      setResultMsg(
        `Restauración completada (${data.total} registros en Firestore). ${detalle}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al restaurar respaldo");
    } finally {
      setRestoring(false);
      e.target.value = "";
    }
  };

  return (
    <AppShell
      title="Respaldos y Restauración"
      subtitle="Exporta e importa respaldos .clinicabak compatibles con la versión de escritorio"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-[var(--danger-bg)] border border-red-200 text-xs text-[var(--danger)]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {resultMsg && (
        <div
          aria-live="polite"
          className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{resultMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export */}
        <div className="clinical-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-teal-50 text-[#0F766E] dark:bg-teal-950/40">
              <HardDriveDownload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Exportar Respaldo Completo</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Descarga un archivo .clinicabak con pacientes, historias, citas, sesiones y recetas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={downloading}
            className="clinical-btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Database className="w-4 h-4" />
            <span>{downloading ? "Generando respaldo…" : "Descargar Respaldo (.clinicabak)"}</span>
          </button>
        </div>

        {/* Restore */}
        <div className="clinical-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-50 text-[#2A72DE] dark:bg-blue-950/40">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Restaurar desde Archivo</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Importa un archivo .clinicabak, .zip o .json (como el respaldo de prueba de 50 estudiantes).
              </p>
            </div>
          </div>

          <label className="w-full py-2.5 px-4 rounded-lg border-2 border-dashed border-[var(--border-input)] hover:border-[#2A72DE] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[#2A72DE]" />
            <span>{restoring ? "Restaurando registros…" : "Seleccionar archivo .clinicabak / .zip"}</span>
            <input
              type="file"
              accept=".clinicabak,.zip,.json"
              disabled={restoring}
              onChange={handleRestore}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </AppShell>
  );
}
