import { Router } from "express";
import {
  modificarImpresora,
  obtenerImpresoras,
  registrarImpresora,
} from "../controllers/impresoras.controller.ts";
import {
  modificarPlantilla,
  obtenerPlantillas,
  registrarPlantilla,
} from "../controllers/plantillas.controller.ts";
import { soloAdminOGerente } from "../middlewares/auth.middleware.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const etiquetaRouter = Router();

// Impresoras de etiquetas. No hay DELETE: los trabajos de impresión
// guardan referencia a la impresora, así que se desactiva en lugar de borrarse.
etiquetaRouter.get("/impresoras", asyncHandler(obtenerImpresoras));
etiquetaRouter.post("/impresoras", soloAdminOGerente, asyncHandler(registrarImpresora));
etiquetaRouter.put("/impresoras/:id", soloAdminOGerente, asyncHandler(modificarImpresora));

// Plantillas (diseño de la etiqueta). Tampoco hay DELETE:
// los trabajos de impresión guardan qué plantilla usaron.
etiquetaRouter.get("/plantillas", asyncHandler(obtenerPlantillas));
etiquetaRouter.post("/plantillas", soloAdminOGerente, asyncHandler(registrarPlantilla));
etiquetaRouter.put("/plantillas/:id", soloAdminOGerente, asyncHandler(modificarPlantilla));
