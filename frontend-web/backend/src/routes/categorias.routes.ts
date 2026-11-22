import { Router } from "express";
import {
  modificarCategoria,
  obtenerCategorias,
  registrarCategoria,
} from "../controllers/categorias.controller.ts";
import { soloAdminOGerente } from "../middlewares/auth.middleware.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const categoriaRouter = Router();

categoriaRouter.get("/", asyncHandler(obtenerCategorias));
categoriaRouter.post("/", soloAdminOGerente, asyncHandler(registrarCategoria));
categoriaRouter.put("/:id", soloAdminOGerente, asyncHandler(modificarCategoria));
// No hay DELETE: una categoría con productos no puede borrarse (llave foránea).
// Para retirarla se marca como inactiva con PUT.
