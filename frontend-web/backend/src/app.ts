import express from "express";
import cors from "cors";
import { productoRouter } from "./routes/productos.routes.ts";
import { categoriaRouter } from "./routes/categorias.routes.ts";
import { etiquetaRouter } from "./routes/etiquetas.routes.ts";
import { sucursalRouter } from "./routes/sucursales.routes.ts";
import { inventarioRouter } from "./routes/inventario.routes.ts";
import { ventaRouter } from "./routes/ventas.routes.ts";
import { authRouter } from "./routes/auth.routes.ts";
import { turnoRouter } from "./routes/turnos.routes.ts";
import { dashboardRouter } from "./routes/dashboard.routes.ts";
import { errorMiddleware } from "./middlewares/error.middleware.ts";
import { requiereSesion } from "./middlewares/auth.middleware.ts";

export const app = express();

app.use(cors({
  origin: ["http://localhost:5174", "http://localhost:5173"],
  credentials: true
}));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ ok: true, mensaje: "API Chulamía POS activa" });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, servicio: "API Chulamía POS" });
});

// Rutas públicas
app.use("/api/auth", authRouter);

// A partir de aquí todas las rutas de /api exigen sesión iniciada
app.use("/api", requiereSesion);

app.use("/api/productos", productoRouter);
app.use("/api/categorias", categoriaRouter);
app.use("/api/etiquetas", etiquetaRouter);
app.use("/api/sucursales", sucursalRouter);
app.use("/api/inventario", inventarioRouter);
app.use("/api/ventas", ventaRouter);
app.use("/api/turnos", turnoRouter);
app.use("/api/dashboard", dashboardRouter);

// Manejador para rutas no encontradas (404)
app.use((_req, res) => {
  res.status(404).json({ mensaje: "Ruta no encontrada." });
});

// Middleware global de errores (siempre al final y con 4 parámetros)
app.use(errorMiddleware);