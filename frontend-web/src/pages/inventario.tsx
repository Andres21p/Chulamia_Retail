import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

import type {
  Categoria,
  MovimientoInventarioInput,
  Producto,
  ProductoFormInput,
  TipoMovimiento,
} from "../types/inventario";

import {
  ApiError,
  actualizarProducto,
  crearProducto,
  obtenerCategorias,
  obtenerInventarioConExistencias,
  registrarMovimientoStock,
} from "../services/inventarioApi";

// Componentes reutilizables
import InventarioHeader from "../components/inventario/InventarioHeader";
import InventarioFilters from "../components/inventario/InventarioFilters";
import InventarioTable from "../components/inventario/InventarioTable";
import ProductoModal from "../components/inventario/ProductoModal";
import MovimientoStockModal from "../components/inventario/MovimientoStockModal";
import CategoriasModal from "../components/inventario/CategoriasModal";

// La sucursal sale de la sesión (admin y gerente pueden elegir otra);
// los cajeros no editan el catálogo
import {
  usePuedeCambiarSucursal,
  usePuedeEditarCatalogo,
  useUsuario,
} from "../store/useAuthStore";
import { obtenerSucursales, type SucursalResumen } from "../services/etiquetaApi";

const SIN_SUCURSAL = "Tu usuario no tiene una sucursal asignada. Pide a un administrador que te asigne una.";

function pedirInventario(sucursalId: string): Promise<[Producto[], Categoria[]]> {
  return Promise.all([obtenerInventarioConExistencias(sucursalId), obtenerCategorias()]);
}

// Formulario inicial (la categoría se asigna al abrir el modal)
const FORM_INICIAL: ProductoFormInput = {
  categoriaId: "",
  sku: "",
  codigoBarras: "",
  nombre: "",
  tono: "",
  presentacion: "",
  precioCosto: 0,
  precioNormal: 0,
  stockMinimo: 5,
  fotoUrl: "",
  estado: "a_la_venta",
};

const COLOR_PRIMARIO = "#B82B6E";

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function confirmarProveedorDistinto(err: ApiError): Promise<boolean> {
  const anterior = escaparHtml(String(err.datos.ultimo_proveedor ?? ""));
  const actual = escaparHtml(String(err.datos.proveedor ?? ""));
  const { isConfirmed } = await Swal.fire({
    icon: "question",
    title: "Proveedor diferente",
    html: `La última entrada de este producto fue de <b>${anterior}</b> y esta es de <b>${actual}</b>.<br/>¿Registrar la entrada de todos modos?`,
    showCancelButton: true,
    confirmButtonText: "Sí, registrar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: COLOR_PRIMARIO,
    reverseButtons: true,
  });
  return isConfirmed;
}

async function confirmarSobrestock(err: ApiError): Promise<boolean> {
  const { stock_actual, stock_maximo, nuevo_stock, excedente } = err.datos;
  const { isConfirmed } = await Swal.fire({
    icon: "warning",
    title: "Sobrestock",
    html: `Existencia actual: <b>${stock_actual}</b> · Stock máximo: <b>${stock_maximo}</b><br/>Con este movimiento quedaría en <b>${nuevo_stock}</b> (<b>${excedente}</b> de más).<br/><br/>¿Es correcto?`,
    showCancelButton: true,
    confirmButtonText: "Sí, registrar",
    cancelButtonText: "Revisar cantidad",
    confirmButtonColor: COLOR_PRIMARIO,
    reverseButtons: true,
  });
  return isConfirmed;
}

export const InventarioPage = () => {
  const sucursalPropia = useUsuario()?.sucursalId ?? null;
  const puedeEditar = usePuedeEditarCatalogo();
  const puedeCambiarSucursal = usePuedeCambiarSucursal();

  // Sucursal que se está viendo: la elegida en el selector, o la del usuario
  const [sucursales, setSucursales] = useState<SucursalResumen[]>([]);
  const [sucursalElegida, setSucursalElegida] = useState<string | null>(null);
  const sucursalId =
    sucursalElegida ??
    sucursalPropia ??
    (puedeCambiarSucursal ? sucursales[0]?.id ?? null : null);

  useEffect(() => {
    if (!puedeCambiarSucursal) return;
    let vigente = true;
    obtenerSucursales()
      .then((lista) => {
        if (vigente) setSucursales(lista);
      })
      .catch(() => {
        // Sin la lista solo se pierde el selector; el inventario propio sigue funcionando
      });
    return () => {
      vigente = false;
    };
  }, [puedeCambiarSucursal]);

  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [modalCategoriasAbierto, setModalCategoriasAbierto] =
    useState(false);
  const [cargando, setCargando] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [soloBajoStock, setSoloBajoStock] = useState(false);

  const [modalProductoAbierto, setModalProductoAbierto] =
    useState(false);

  const [productoEditando, setProductoEditando] =
    useState<Producto | null>(null);

  const [formProducto, setFormProducto] =
    useState<ProductoFormInput>(FORM_INICIAL);

  const [guardandoProducto, setGuardandoProducto] =
    useState(false);

  const [errorModalProducto, setErrorModalProducto] =
    useState("");

  const [productoStock, setProductoStock] =
    useState<Producto | null>(null);

  const [tipoMovimiento, setTipoMovimiento] =
    useState<TipoMovimiento>("entrada");

  const [cantidadMovimiento, setCantidadMovimiento] =
    useState<number>(1);

  const [motivoMovimiento, setMotivoMovimiento] =
    useState("");

  const [proveedorMovimiento, setProveedorMovimiento] =
    useState("");

  const [guardandoStock, setGuardandoStock] =
    useState(false);

  const [errorModalStock, setErrorModalStock] =
    useState("");

  const aplicarResultado = useCallback(
    (resultado: PromiseSettledResult<[Producto[], Categoria[]]>) => {
      if (resultado.status === "fulfilled") {
        setProductos(resultado.value[0]);
        setCategorias(resultado.value[1]);
        setErrorGlobal("");
      } else {
        const err = resultado.reason;
        setErrorGlobal(err instanceof Error ? err.message : "No se pudo cargar el inventario.");
      }
      setCargando(false);
    },
    []
  );

  // Recarga después de guardar un producto, una categoría o un movimiento
  const cargarDatos = useCallback(async () => {
    if (!sucursalId) return;
    setCargando(true);
    const [resultado] = await Promise.allSettled([pedirInventario(sucursalId)]);
    aplicarResultado(resultado);
  }, [sucursalId, aplicarResultado]);

  // Carga inicial y al cambiar de sucursal: el estado se actualiza cuando llega la respuesta
  useEffect(() => {
    if (!sucursalId) return;
    let vigente = true;
    void Promise.allSettled([pedirInventario(sucursalId)]).then(([resultado]) => {
      if (vigente) aplicarResultado(resultado);
    });
    return () => {
      vigente = false;
    };
  }, [sucursalId, aplicarResultado]);

  // Sin sucursal no hay inventario que mostrar
  const errorMostrado = sucursalId ? errorGlobal : SIN_SUCURSAL;
  const cargandoTabla = sucursalId ? cargando : false;

  // Para el selector del producto: solo categorías activas,
  // más la categoría actual del producto en edición aunque esté inactiva.
  const categoriasDisponibles = useMemo(
    () =>
      categorias
        .filter(
          (c) =>
            c.activa ||
            c.id === productoEditando?.categoriaId
        )
        .map((c) => ({
          id: c.id,
          nombre: c.activa ? c.nombre : `${c.nombre} (inactiva)`,
        })),
    [categorias, productoEditando]
  );

  const productosFiltrados = useMemo(() => {
    const termino = searchTerm.trim().toLowerCase();

    return productos.filter((producto) => {
      if (
        soloBajoStock &&
        producto.stockActual > producto.stockMinimo
      ) {
        return false;
      }
      if (!termino) {
        return true;
      }
      return (
        producto.nombre.toLowerCase().includes(termino) ||
        producto.sku.toLowerCase().includes(termino) ||
        (producto.codigoBarras?.toLowerCase().includes(termino) ?? false)
      );
    });
  }, [productos, searchTerm, soloBajoStock]);

  const abrirModalNuevo = () => {
    setProductoEditando(null);
    setFormProducto({
      ...FORM_INICIAL,
      categoriaId: categorias.find((c) => c.activa)?.id ?? "",
    });
    setErrorModalProducto("");
    setModalProductoAbierto(true);
  };

  const abrirModalEditar = (producto: Producto) => {
    setProductoEditando(producto);

    setFormProducto({
      categoriaId: producto.categoriaId,
      sku: producto.sku,
      codigoBarras: producto.codigoBarras ?? "",
      nombre: producto.nombre,
      tono: producto.tono ?? "",
      presentacion: producto.presentacion ?? "",
      precioCosto: producto.precioCosto ?? 0,
      precioNormal: producto.precioNormal,
      stockMinimo: producto.stockMinimo,
      stockMaximo: producto.stockMaximo,
      fotoUrl: producto.fotoUrl ?? "",
      estado: producto.estado,
    });

    setErrorModalProducto("");
    setModalProductoAbierto(true);
  };

  const handleGuardarProducto = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setGuardandoProducto(true);
    setErrorModalProducto("");

    if (
      formProducto.stockMaximo !== undefined &&
      formProducto.stockMaximo < formProducto.stockMinimo
    ) {
      setErrorModalProducto("El stock máximo no puede ser menor al stock mínimo.");
      setGuardandoProducto(false);
      return;
    }

    try {
      if (productoEditando) {
        await actualizarProducto(
          productoEditando.id,
          formProducto
        );
      } else {
        await crearProducto(formProducto);
      }

      setModalProductoAbierto(false);

      // Si el nuevo máximo queda por debajo de lo que ya hay en la sucursal, se avisa
      if (
        productoEditando &&
        formProducto.stockMaximo !== undefined &&
        productoEditando.stockActual > formProducto.stockMaximo
      ) {
        void Swal.fire({
          icon: "warning",
          title: "Sobrestock",
          html: `La existencia actual de <b>${escaparHtml(productoEditando.nombre)}</b> es de <b>${productoEditando.stockActual}</b> uds. y el nuevo stock máximo es <b>${formProducto.stockMaximo}</b>.`,
          confirmButtonColor: COLOR_PRIMARIO,
        });
      }

      await cargarDatos();
    } catch (err) {
      setErrorModalProducto(
        err instanceof Error
          ? err.message
          : "Error al guardar el producto."
      );
    } finally {
      setGuardandoProducto(false);
    }
  };

  const abrirModalStock = (producto: Producto) => {
    setProductoStock(producto);
    setTipoMovimiento("entrada");
    setCantidadMovimiento(1);
    setMotivoMovimiento("");
    setProveedorMovimiento("");
    setErrorModalStock("");
  };

  const handleGuardarStock = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!productoStock) return;

    if (!sucursalId) {
      setErrorModalStock(SIN_SUCURSAL);
      return;
    }

    if (
      cantidadMovimiento === 0 ||
      !Number.isFinite(cantidadMovimiento)
    ) {
      setErrorModalStock("Ingresa una cantidad válida.");
      return;
    }

    if (
      tipoMovimiento !== "ajuste" &&
      cantidadMovimiento < 1
    ) {
      setErrorModalStock(
        "La cantidad debe ser mayor que cero."
      );
      return;
    }

    setGuardandoStock(true);
    setErrorModalStock("");

    try {
      const cantidadFinal =
        tipoMovimiento === "merma"
          ? -Math.abs(cantidadMovimiento)
          : tipoMovimiento === "entrada"
            ? Math.abs(cantidadMovimiento)
            : cantidadMovimiento;

      const movimiento: MovimientoInventarioInput = {
        productoId: productoStock.id,
        sucursalId,
        tipo: tipoMovimiento,
        cantidad: cantidadFinal,
        motivo: motivoMovimiento.trim() || undefined,
        proveedor:
          tipoMovimiento === "entrada"
            ? proveedorMovimiento.trim() || undefined
            : undefined,
      };

      // El servidor puede pedir confirmación (proveedor distinto o sobrestock);
      // se pregunta con un SweetAlert y se reintenta con la advertencia aceptada.
      for (;;) {
        try {
          await registrarMovimientoStock(movimiento);
          break;
        } catch (err) {
          if (!(err instanceof ApiError)) throw err;
          if (err.codigo === "PROVEEDOR_DISTINTO") {
            if (!(await confirmarProveedorDistinto(err))) return;
            movimiento.confirmarProveedor = true;
          } else if (err.codigo === "SOBRESTOCK") {
            if (!(await confirmarSobrestock(err))) return;
            movimiento.confirmarSobrestock = true;
          } else {
            throw err;
          }
        }
      }

      setProductoStock(null);
      await cargarDatos();
    } catch (err) {
      setErrorModalStock(
        err instanceof Error
          ? err.message
          : "Error al registrar movimiento."
      );
    } finally {
      setGuardandoStock(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF9FA] font-sans">
      <main className="motion-enter mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">

        <InventarioHeader
          onNuevoProducto={puedeEditar ? abrirModalNuevo : undefined}
          onCategorias={puedeEditar ? () => setModalCategoriasAbierto(true) : undefined}
        />

        {puedeCambiarSucursal && sucursales.length > 1 && (
          <div className="mb-4 flex min-w-0 flex-wrap items-center gap-3">
            <label htmlFor="sucursal-inventario" className="text-sm font-semibold text-slate-600">
              Sucursal:
            </label>
            <select
              id="sucursal-inventario"
              value={sucursalId ?? ""}
              onChange={(e) => {
                setCargando(true);
                setSucursalElegida(e.target.value);
              }}
              className="max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#B82B6E] focus:outline-none"
            >
              {sucursales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                  {s.id === sucursalPropia ? " (mi sucursal)" : ""}
                </option>
              ))}
            </select>
            {sucursalId !== sucursalPropia && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                Estás viendo y moviendo el inventario de otra sucursal
              </span>
            )}
          </div>
        )}
        {errorMostrado && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {errorMostrado}
          </div>
        )}

        <InventarioFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          soloBajoStock={soloBajoStock}
          setSoloBajoStock={setSoloBajoStock}
          totalProductos={productos.length}
          cargando={cargandoTabla}
        />

        <InventarioTable
          productos={productosFiltrados}
          cargando={cargandoTabla}
          onEditar={puedeEditar ? abrirModalEditar : undefined}
          onAjustarStock={abrirModalStock}
        />

      </main>

      <ProductoModal
        abierto={modalProductoAbierto}
        productoEditando={productoEditando}
        formProducto={formProducto}
        setFormProducto={setFormProducto}
        categoriasDisponibles={categoriasDisponibles}
        onGuardar={handleGuardarProducto}
        onCerrar={() => setModalProductoAbierto(false)}
        guardando={guardandoProducto}
        error={errorModalProducto}
      />

      {modalCategoriasAbierto && (
        <CategoriasModal
          categorias={categorias}
          onCerrar={() => setModalCategoriasAbierto(false)}
          // Recargamos todo: si cambia un nombre, la tabla de productos lo refleja
          onCambio={cargarDatos}
        />
      )}

      <MovimientoStockModal
        producto={productoStock}
        tipoMovimiento={tipoMovimiento}
        setTipoMovimiento={setTipoMovimiento}
        cantidadMovimiento={cantidadMovimiento}
        setCantidadMovimiento={setCantidadMovimiento}
        motivoMovimiento={motivoMovimiento}
        setMotivoMovimiento={setMotivoMovimiento}
        proveedor={proveedorMovimiento}
        setProveedor={setProveedorMovimiento}
        onGuardar={handleGuardarStock}
        onCerrar={() => setProductoStock(null)}
        guardando={guardandoStock}
        error={errorModalStock}
      />
    </div>
  );
};

export default InventarioPage;