import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  Producto,
  ProductoFormInput,
  TipoMovimiento,
} from "../types/inventario";

import {
  actualizarProducto,
  crearProducto,
  obtenerInventarioConExistencias,
  registrarMovimientoStock,
} from "../services/inventarioApi";

// Componentes reutilizables
import InventarioHeader from "../components/inventario/InventarioHeader";
import InventarioFilters from "../components/inventario/InventarioFilters";
import InventarioTable from "../components/inventario/InventarioTable";
import ProductoModal from "../components/inventario/ProductoModal";
import MovimientoStockModal from "../components/inventario/MovimientoStockModal";

// UUIDs semilla de prueba
// Cuando conectes el login, puedes obtenerlos desde tu sistema de autenticación.
const SUCURSAL_ID = "11111111-1111-1111-1111-111111111111";
const USUARIO_ID = "22222222-2222-2222-2222-222222222222";
const CATEGORIA_DEFAULT_ID = "33333333-3333-3333-3333-333333333333";

// Formulario inicial
const FORM_INICIAL: ProductoFormInput = {
  categoriaId: CATEGORIA_DEFAULT_ID,
  sku: "",
  codigoBarras: "",
  nombre: "",
  tono: "",
  presentacion: "",
  precioNormal: 0,
  precioPromocional: undefined,
  stockMinimo: 5,
  fotoUrl: "",
  estado: "a_la_venta",
};

export const InventarioPage = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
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

  const [guardandoStock, setGuardandoStock] =
    useState(false);

  const [errorModalStock, setErrorModalStock] =
    useState("");

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      setErrorGlobal("");

      const lista =
        await obtenerInventarioConExistencias(SUCURSAL_ID);

      setProductos(lista);
    } catch (err) {
      setErrorGlobal(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el inventario."
      );
    } finally {
      setCargando(false);
    }
  }, []);

  // Ejecutar la carga inicial
  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const categoriasDisponibles = useMemo(() => {
    const mapa = new Map<string, string>();

    mapa.set(CATEGORIA_DEFAULT_ID, "Labiales (General)");

    for (const producto of productos) {
      if (producto.categoriaId && producto.categoriaNombre) {
        mapa.set(
          producto.categoriaId,
          producto.categoriaNombre
        );
      }
    }

    return Array.from(mapa.entries()).map(
      ([id, nombre]) => ({
        id,
        nombre,
      })
    );
  }, [productos]);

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
    setFormProducto({ ...FORM_INICIAL });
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
      precioNormal: producto.precioNormal,
      precioPromocional: producto.precioPromocional,
      stockMinimo: producto.stockMinimo,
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
    setErrorModalStock("");
  };

  const handleGuardarStock = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!productoStock) return;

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

      await registrarMovimientoStock({
        productoId: productoStock.id,
        sucursalId: SUCURSAL_ID,
        usuarioId: USUARIO_ID,
        tipo: tipoMovimiento,
        cantidad: cantidadFinal,
        motivo: motivoMovimiento.trim() || undefined,
      });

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
      <main className="mx-auto max-w-7xl px-6 py-8">

        <InventarioHeader
          onNuevoProducto={abrirModalNuevo}
        />
        {errorGlobal && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {errorGlobal}
          </div>
        )}

        <InventarioFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          soloBajoStock={soloBajoStock}
          setSoloBajoStock={setSoloBajoStock}
          totalProductos={productos.length}
        />

        <InventarioTable
          productos={productosFiltrados}
          cargando={cargando}
          onEditar={abrirModalEditar}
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

      <MovimientoStockModal
        producto={productoStock}
        tipoMovimiento={tipoMovimiento}
        setTipoMovimiento={setTipoMovimiento}
        cantidadMovimiento={cantidadMovimiento}
        setCantidadMovimiento={setCantidadMovimiento}
        motivoMovimiento={motivoMovimiento}
        setMotivoMovimiento={setMotivoMovimiento}
        onGuardar={handleGuardarStock}
        onCerrar={() => setProductoStock(null)}
        guardando={guardandoStock}
        error={errorModalStock}
      />
    </div>
  );
};

export default InventarioPage;