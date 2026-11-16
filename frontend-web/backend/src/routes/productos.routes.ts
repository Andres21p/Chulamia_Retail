import { Router } from "express";
import {
  borrarProducto,
  modificarProducto,
  obtenerProducto,
  obtenerProductos,
  registrarProducto,
} from "../controllers/productos.controller.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const productoRouter = Router();

productoRouter.get("/", asyncHandler(obtenerProductos));
productoRouter.get("/:id", asyncHandler(obtenerProducto));
productoRouter.post("/", asyncHandler(registrarProducto));
productoRouter.put("/:id", asyncHandler(modificarProducto));
productoRouter.delete("/:id", asyncHandler(borrarProducto));
