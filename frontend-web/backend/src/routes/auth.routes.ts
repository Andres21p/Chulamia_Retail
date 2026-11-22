import { Router } from "express";
import { iniciarSesion, obtenerPerfil } from "../controllers/auth.controller.ts";
import { requiereSesion } from "../middlewares/auth.middleware.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const authRouter = Router();

authRouter.post("/login", asyncHandler(iniciarSesion));
authRouter.get("/perfil", requiereSesion, asyncHandler(obtenerPerfil));
