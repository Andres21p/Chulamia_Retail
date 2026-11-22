import { Router } from "express";
import { crearVenta, obtenerTicket, obtenerVentas } from "../controllers/ventas.controller.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const ventaRouter = Router();

ventaRouter.get("/", asyncHandler(obtenerVentas));
ventaRouter.post("/", asyncHandler(crearVenta));
ventaRouter.get("/:id", asyncHandler(obtenerTicket));
