import { Router } from "express";
import {
  borrarProducto,
  modificarProducto,
  obtenerProducto,
  obtenerProductos,
  registrarProducto,
} from "../controllers/productos.controller.ts";
import { soloAdminOGerente } from "../middlewares/auth.middleware.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const productoRouter = Router();

productoRouter.get("/", asyncHandler(obtenerProductos));
productoRouter.get("/:id", asyncHandler(obtenerProducto));
productoRouter.post("/", soloAdminOGerente, asyncHandler(registrarProducto));
productoRouter.put("/:id", soloAdminOGerente, asyncHandler(modificarProducto));
productoRouter.delete("/:id", soloAdminOGerente, asyncHandler(borrarProducto));
