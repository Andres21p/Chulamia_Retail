import { useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus, X } from "lucide-react";
import type { Categoria, CategoriaFormInput } from "../../types/inventario";
import {
  actualizarCategoria,
  crearCategoria,
} from "../../services/inventarioApi";

// La página monta este modal solo cuando está abierto,
// así su estado (formulario, errores) se reinicia en cada apertura.
type Props = {
  categorias: Categoria[];
  onCerrar: () => void;
  // Se llama después de crear o modificar para que la página recargue la lista
  onCambio: () => Promise<void> | void;
};

const FORM_VACIO: CategoriaFormInput = { nombre: "", orden: 0, activa: true };

function calcularSiguienteOrden(categorias: Categoria[]): number {
  return categorias.reduce((max, c) => Math.max(max, c.orden), 0) + 1;
}

export default function CategoriasModal({
  categorias,
  onCerrar,
  onCambio,
}: Props) {
  const siguienteOrden = calcularSiguienteOrden(categorias);
  const [editando, setEditando] = useState<Categoria | null>(null);
  const [form, setForm] = useState<CategoriaFormInput>(() => ({
    ...FORM_VACIO,
    orden: siguienteOrden,
  }));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const limpiarFormulario = () => {
    setEditando(null);
    setForm({ ...FORM_VACIO, orden: siguienteOrden });
    setError("");
  };

  const empezarEdicion = (categoria: Categoria) => {
    setEditando(categoria);
    setForm({
      nombre: categoria.nombre,
      orden: categoria.orden,
      activa: categoria.activa,
    });
    setError("");
  };

  const cerrar = () => {
    limpiarFormulario();
    onCerrar();
  };

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGuardando(true);
    setError("");

    try {
      const datos = { ...form, nombre: form.nombre.trim() };
      if (editando) {
        await actualizarCategoria(editando.id, datos);
      } else {
        await crearCategoria(datos);
      }
      await onCambio();
      // Sugerimos el siguiente número considerando el orden recién guardado
      setEditando(null);
      setForm({
        ...FORM_VACIO,
        orden: Math.max(siguienteOrden, form.orden + 1),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar la categoría.");
    } finally {
      setGuardando(false);
    }
  };

  const alternarActiva = async (categoria: Categoria) => {
    setGuardando(true);
    setError("");
    try {
      await actualizarCategoria(categoria.id, {
        nombre: categoria.nombre,
        orden: categoria.orden,
        activa: !categoria.activa,
      });
      await onCambio();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar la categoría.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">
            Categorías
          </h2>
          <button
            type="button"
            onClick={cerrar}
            disabled={guardando}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Formulario para agregar o editar */}
        <form
          onSubmit={guardar}
          className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {editando ? `Editando: ${editando.nombre}` : "Nueva categoría"}
          </p>

          <div className="grid grid-cols-[1fr_90px] gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nombre *
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={form.nombre}
                onChange={(e) =>
                  setForm({ ...form, nombre: e.target.value })
                }
                placeholder="Ej. Maquillaje y Cosméticos"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Orden
              </label>
              <input
                type="number"
                min="0"
                max="32767"
                step="1"
                required
                value={form.orden}
                onChange={(e) => setForm({ ...form, orden: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.activa}
              onChange={(e) => setForm({ ...form, activa: e.target.checked })}
              className="h-4 w-4 accent-[#B82B6E]"
            />
            Activa (aparece al crear productos)
          </label>

          <div className="flex justify-end gap-2">
            {editando && (
              <button
                type="button"
                onClick={limpiarFormulario}
                disabled={guardando}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200"
              >
                Cancelar edición
              </button>
            )}
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-50"
            >
              {guardando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                !editando && <Plus className="h-4 w-4" />
              )}
              {editando ? "Guardar cambios" : "Agregar categoría"}
            </button>
          </div>
        </form>

        {/* Lista de categorías existentes */}
        <div className="-mx-1 flex-1 overflow-y-auto px-1">
          {categorias.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aún no hay categorías. Agrega la primera arriba.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {categorias.map((categoria) => (
                <li
                  key={categoria.id}
                  className={`flex items-center gap-3 py-2.5 ${
                    editando?.id === categoria.id ? "bg-pink-50" : ""
                  }`}
                >
                  <span className="w-8 text-center text-xs font-semibold text-slate-400">
                    {categoria.orden}
                  </span>
                  <span
                    className={`flex-1 text-sm font-medium ${
                      categoria.activa ? "text-slate-800" : "text-slate-400 line-through"
                    }`}
                  >
                    {categoria.nombre}
                  </span>

                  <button
                    type="button"
                    onClick={() => void alternarActiva(categoria)}
                    disabled={guardando}
                    title={categoria.activa ? "Desactivar" : "Activar"}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold disabled:opacity-50 ${
                      categoria.activa
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {categoria.activa ? "Activa" : "Inactiva"}
                  </button>

                  <button
                    type="button"
                    onClick={() => empezarEdicion(categoria)}
                    disabled={guardando}
                    title="Editar"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#B82B6E]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
