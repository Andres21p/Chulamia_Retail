//Diseñador e Impresión de Etiquetas Termicas

import ImpresorasPanel from "../components/etiquetas/ImpresorasPanel";
import DisenadorPlantillas from "../components/etiquetas/DisenadorPlantillas";
import { usePuedeEditarCatalogo } from "../store/useAuthStore";

export function EtiquetasPage() {
  // Plantillas e impresoras solo las configuran administradores y gerentes
  const puedeConfigurar = usePuedeEditarCatalogo();

  return (
    <div className="min-h-screen bg-[#FDF9FA] font-sans">
      <main className="motion-enter mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="font-serif text-3xl font-bold text-[#3B2936]">
          Etiquetas
        </h1>

        {puedeConfigurar ? (
          <>
            <DisenadorPlantillas />
            <ImpresorasPanel />
          </>
        ) : (
          <section className="rounded-2xl border border-pink-100/70 bg-white p-6 text-sm text-slate-600">
            El diseño de plantillas y la configuración de impresoras solo los pueden cambiar
            administradores y gerentes.
          </section>
        )}

        <section className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-8 text-center text-sm font-medium text-slate-500">
          Impresión de etiquetas por lote en construcción
        </section>
      </main>
    </div>
  );
}

export default EtiquetasPage;
