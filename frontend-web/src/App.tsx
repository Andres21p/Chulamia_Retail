import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { HistorialPage } from './pages/historialPage';
import { InventarioPage} from './pages/inventario';
import { DashboardPage } from './pages/administracion';

// Vistas temporales para rutas en construcción
const POSPage = () => (
  <div className="p-12 text-center font-medium text-slate-500">
    Módulo Punto de Venta
  </div>
);

const EtiquetasPage = () => (
  <div className="p-12 text-center font-medium text-slate-500">
    Módulo Generador de Etiquetas en construcción
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      {/* 1. Header global renderizado en todas las páginas */}
      <Header />

      <main className="min-h-[calc(100vh-80px)] bg-pink-50/30">
        <Routes>
          {/* 2. Ruta raíz "/" configurada correctamente */}
          <Route path="/" element={<POSPage />} />
          <Route path="/historial" element={<HistorialPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/etiquetas" element={<EtiquetasPage />} />
          <Route path="/inventario" element={<InventarioPage />} />

          {/* 3. Redirección si la ruta no existe */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}