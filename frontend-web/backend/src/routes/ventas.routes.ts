// src/routes/venta.routes.ts
import { Router } from "express";
import { crearVenta } from "../controllers/ventas.controller.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const ventaRouter = Router();

ventaRouter.post("/", asyncHandler(crearVenta));