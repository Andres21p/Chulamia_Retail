import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { HistorialPage } from './pages/historialPage';
import { InventarioPage} from './pages/inventario';
import { DashboardPage } from './pages/administracion';
import { EtiquetasPage } from './pages/etiquetas';
import { LoginPage } from './pages/login';
import { PuntoVentaPage } from './pages/puntoVenta';
import { useAuthStore } from './store/useAuthStore';

export default function App() {
  const estadoSesion = useAuthStore((s) => s.estado);

  if (estadoSesion === 'verificando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FDF9FA]">
        <p className="animate-pulse text-xs font-semibold uppercase tracking-wider text-pink-700">
          Verificando sesión...
        </p>
      </div>
    );
  }

  if (estadoSesion === 'anonimo') {
    return <LoginPage />;
  }

  return (
    <BrowserRouter>
      {/* 1. Header global renderizado en todas las páginas */}
      <Header />

      <main className="min-h-[calc(100vh-80px)] bg-pink-50/30">
        <Routes>
          {/* 2. Ruta raíz "/" configurada correctamente */}
          <Route path="/" element={<PuntoVentaPage />} />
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