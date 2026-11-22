import { Router } from "express";
import {
  abrirCaja,
  cerrarCaja,
  obtenerCierres,
  obtenerResumen,
  obtenerTurnoActivo,
} from "../controllers/turnos.controller.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const turnoRouter = Router();

turnoRouter.get("/activo", asyncHandler(obtenerTurnoActivo));
turnoRouter.get("/cierres", asyncHandler(obtenerCierres));
turnoRouter.post("/abrir", asyncHandler(abrirCaja));
turnoRouter.get("/:id/resumen", asyncHandler(obtenerResumen));
turnoRouter.post("/:id/cerrar", asyncHandler(cerrarCaja));
