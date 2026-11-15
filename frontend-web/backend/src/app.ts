import express from "express";
import cors from "cors";
import { productoRouter } from "./routes/productos.routes.ts";
import { inventarioRouter } from "./routes/inventario.routes.ts";
import { ventaRouter } from "./routes/ventas.routes.ts";
import { errorMiddleware } from "./middlewares/error.middleware.ts";

export const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ ok: true, mensaje: "API Chulamía POS activa" });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, servicio: "API Chulamía POS" });
});

app.use("/api/productos", productoRouter);
app.use("/api/inventario", inventarioRouter);
app.use("/api/ventas", ventaRouter);

// Manejador para rutas no encontradas (404)
app.use((_req, res) => {
  res.status(404).json({ mensaje: "Ruta no encontrada." });
});

// Middleware global de errores (siempre al final y con 4 parámetros)
app.use(errorMiddleware);