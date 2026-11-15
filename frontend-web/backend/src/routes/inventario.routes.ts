import { Router } from "express";
import {
  crearMovimientoInventario,
  obtenerExistenciasSucursal,
} from "../controllers/inventario.controller.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const inventarioRouter = Router();

inventarioRouter.get("/:sucursalId", asyncHandler(obtenerExistenciasSucursal));
inventarioRouter.post("/movimientos", asyncHandler(crearMovimientoInventario));