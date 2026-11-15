import { app } from "./app.ts";
import { pool } from "./config/database.ts";

const PORT = Number(process.env.PORT ?? 3000);

async function iniciarServidor() {
  const conexion = await pool.getConnection();
  conexion.release();
  console.log("Conexión a MySQL (chulamia) verificada.");

  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
}

iniciarServidor().catch((err) => {
  console.error("No se pudo iniciar el servidor:", err);
  process.exit(1);
});