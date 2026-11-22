import { Router, type Request, type Response } from "express";
import { obtenerDashboard } from "../repositories/dashboard.repository.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";
import { fechaDeConsulta, sucursalDeConsulta } from "../utils/consultas.ts";

export const dashboardRouter = Router();

// GET /api/dashboard?fecha=AAAA-MM-DD&sucursalId=...
// (cajero: siempre su sucursal; admin y gerente: cualquiera)
dashboardRouter.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    res.json(await obtenerDashboard(sucursalDeConsulta(req), fechaDeConsulta(req)));
  }),
);
