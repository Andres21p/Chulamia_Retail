import { Router, type Request, type Response } from "express";
import type { RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import { asyncHandler } from "../utils/asyncHandler.ts";

export const sucursalRouter = Router();

// Solo lectura: las sucursales se dan de alta con sql/seed.sql
sucursalRouter.get(
  "/",
  asyncHandler(async (_req: Request, res: Response) => {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, nombre FROM sucursales ORDER BY nombre ASC",
    );
    res.json(rows);
  }),
);
