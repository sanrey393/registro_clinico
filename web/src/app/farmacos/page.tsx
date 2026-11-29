"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function FarmacosRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/recetas?tab=catalogo");
  }, [router]);
  return (
    <div className="min-h-screen flex items-center justify-center text-xs text-slate-500">
      Redirigiendo a Fármacos…
    </div>
  );
}
