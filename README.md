# Chulamía Retail

Sistema de punto de venta (POS) para las sucursales de **Chulamía** (Plaza La Luna y Mundo Maya). Permite:

- **Punto de venta**: carrito, cobro (efectivo, tarjeta o transferencia/QR) e impresión de tickets.
- **Caja / turnos**: apertura y cierre de caja por turno.
- **Inventario**: productos, categorías, existencias por sucursal y movimientos de stock.
- **Etiquetas**: diseñador de plantillas de etiquetas e impresoras por sucursal.
- **Historial y administración**: consulta de ventas, dashboard de indicadores y usuarios con roles (`admin`, `gerente`, `cajero`).
- **App móvil**: catálogo, ventas, historial y dashboard para consultar desde el teléfono.

## Estructura del repositorio

```
Chulamia_Retail/
├── frontend-web/          # App web (React 19 + TypeScript + Vite + Tailwind 4 + Zustand)
│   └── backend/           # API REST (Node + Express 5 + TypeScript + MySQL + JWT)
│       └── sql/
│           ├── chulamia_mysql.sql  # Esquema de la base de datos (base + tablas)
│           └── seed.sql            # Datos de arranque (sucursales, usuarios, impresoras, plantilla)
└── mobile-app/            # App móvil (Flutter / Dart)
```

La app web y la app móvil se conectan al **mismo backend**, y el backend a una base de datos **MySQL** llamada `chulamia`.

```
[ App web :5173 ] ──┐
                    ├──► [ API Express :3000/api ] ──► [ MySQL 8 · chulamia ]
[ App móvil ] ──────┘
```

---

## 1. Requisitos previos

Instala lo siguiente antes de empezar:

| Herramienta | Versión recomendada | Para qué |
|---|---|---|
| [Git](https://git-scm.com/) | cualquiera reciente | Clonar el repositorio |
| [Node.js](https://nodejs.org/) | **22 LTS** o superior (incluye `npm`) | Backend y app web |
| [MySQL Server](https://dev.mysql.com/downloads/) | **8.0** o superior | Base de datos (el esquema usa `DEFAULT (UUID())` y `utf8mb4_0900_ai_ci`, que requieren MySQL 8) |
| Cliente MySQL (MySQL Workbench o la consola `mysql`) | — | Ejecutar los scripts SQL |
| [Flutter SDK](https://docs.flutter.dev/get-started/install) | estable, con Dart **3.13** o superior | Solo si vas a trabajar en la app móvil |
| Android Studio (emulador Android) | — | Solo para la app móvil |

Comprueba las instalaciones:

```bash
git --version
node -v
npm -v
mysql --version
flutter --version   # solo app móvil
```

---

## 2. Clonar el repositorio

```bash
git clone <URL-del-repositorio> Chulamia_Retail
cd Chulamia_Retail
```

---

## 3. Base de datos (MySQL)

### 3.1 Crear el esquema

Ejecuta primero el script del esquema. Crea la base `chulamia` y todas sus tablas:

```bash
mysql -u root -p < frontend-web/backend/sql/chulamia_mysql.sql
```

> En MySQL Workbench: *File → Open SQL Script…*, abre el archivo y ejecútalo con el rayo ⚡.

Este script se ejecuta **una sola vez** en una base nueva: si las tablas ya existen, marcará error. Si ya tenías la base creada con una versión anterior del esquema, revisa las instrucciones de actualización al final del archivo.

### 3.2 Cargar los datos de arranque

Después ejecuta el seed incluido en el repo. Crea las sucursales, los usuarios, una impresora de ejemplo por sucursal y la plantilla de etiqueta estándar. Puedes volver a ejecutarlo sin problema: si un registro ya existe, lo actualiza.

```bash
mysql -u root -p < frontend-web/backend/sql/seed.sql
```

Usuarios que crea el seed:

| ID | Nombre | Email | Contraseña | Rol | Sucursal | Activo |
|---|---|---|---|---|---|---|
| 01 | Fernanda | `Fer@retail.com` | `Chulamia2026!` | admin | Plaza La Luna | sí |
| 02 | Gerardo | `Gera@retail.com` | `Chulamia2026!` | gerente | Plaza La Luna | sí |
| 03 | Soto | `Soto@retail.com` | `Chulamia2026!` | cajero | Plaza La Luna | sí |

> Son credenciales **solo para desarrollo local**. Cámbialas antes de usar el sistema en producción.

Las categorías, los productos y las existencias se dan de alta desde la app.

### 3.3 (Opcional) Usuario de MySQL para la app

En lugar de `root`, puedes crear un usuario dedicado:

```sql
CREATE USER 'chulamia_app'@'localhost' IDENTIFIED BY 'una_contraseña_segura';
GRANT ALL PRIVILEGES ON chulamia.* TO 'chulamia_app'@'localhost';
FLUSH PRIVILEGES;
```

---

## 4. Backend (API)

```bash
cd frontend-web/backend
npm install
```

### 4.1 Variables de entorno

Crea el archivo `frontend-web/backend/.env` (no se versiona) con este contenido y ajusta los valores:

```env
# Conexión a MySQL
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_contraseña_de_mysql
DB_NAME=chulamia

# Puerto de la API
PORT=3000

# Sesiones (JWT). JWT_SECRET debe tener al menos 32 caracteres.
JWT_SECRET=pega_aqui_el_secreto_generado
JWT_EXPIRA=12h
```

Genera un `JWT_SECRET` seguro con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

> Si `JWT_SECRET` falta o tiene menos de 32 caracteres, el backend no arranca y lo indica en la consola.

### 4.2 Levantar el backend

```bash
npm run dev
```

Si todo está bien verás:

```
Conexión a MySQL (chulamia) verificada.
Servidor corriendo en http://localhost:3000
```

Compruébalo abriendo <http://localhost:3000/api/health> en el navegador; debe responder `{"ok":true,...}`.

Otros scripts del backend:

| Comando | Descripción |
|---|---|
| `npm run dev` | Modo desarrollo con recarga automática (`tsx watch`) |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta la versión compilada (`dist/server.js`) |

---

## 5. App web (frontend)

En **otra terminal** (deja el backend corriendo):

```bash
cd frontend-web
npm install
npm run dev
```

Abre <http://localhost:5173> e inicia sesión con alguno de los usuarios del seed.

- Por defecto la app web usa la API en `http://localhost:3000/api`. Si tu backend corre en otra dirección, crea `frontend-web/.env.local` con:

  ```env
  VITE_API_URL=http://localhost:3000/api
  ```

- El backend solo acepta peticiones (CORS) desde `http://localhost:5173` y `http://localhost:5174`. Si Vite arranca en otro puerto, cierra el proceso que ocupa el 5173 o agrega el puerto en `frontend-web/backend/src/app.ts`.

Otros scripts de la app web:

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite |
| `npm run build` | Revisión de tipos y build de producción en `dist/` |
| `npm run preview` | Sirve localmente el build de producción |
| `npm run lint` | Ejecuta ESLint |

---

## 6. App móvil (Flutter) — opcional

Con el backend corriendo:

```bash
cd mobile-app
flutter pub get
flutter doctor        # revisa que no falte nada del SDK / Android
flutter run
```

La app apunta por defecto a `http://10.0.2.2:3000/api`, que en el **emulador de Android** equivale al `localhost` de tu PC, así que no tienes que configurar nada más.

Si usas un **teléfono físico** (conectado a la misma red Wi-Fi que la PC), indica la IP local de tu PC:

```bash
flutter run --dart-define=API_URL=http://192.168.x.x:3000/api
```

> Para conocer tu IP en Windows ejecuta `ipconfig` (dirección IPv4). Si el teléfono no logra conectarse, permite Node.js en el Firewall de Windows para el puerto 3000.

---

## 7. Resumen rápido

```bash
# 1) Base de datos (una sola vez)
mysql -u root -p < frontend-web/backend/sql/chulamia_mysql.sql
mysql -u root -p < frontend-web/backend/sql/seed.sql

# 2) Backend  (terminal 1)
cd frontend-web/backend && npm install
#    crear .env (ver sección 4.1)
npm run dev

# 3) App web  (terminal 2)
cd frontend-web && npm install && npm run dev        # http://localhost:5173

# 4) App móvil (opcional, terminal 3)
cd mobile-app && flutter pub get && flutter run
```

---

## 8. Problemas comunes

| Síntoma | Causa probable / solución |
|---|---|
| `Falta JWT_SECRET en backend/.env` | No existe `.env` o el secreto tiene menos de 32 caracteres. Revisa la sección 4.1. |
| `No se pudo iniciar el servidor: ... ECONNREFUSED` | MySQL no está corriendo o `DB_HOST`/`DB_PORT` son incorrectos. |
| `Access denied for user ...` | `DB_USER` / `DB_PASSWORD` incorrectos o el usuario no tiene permisos sobre `chulamia`. |
| `Unknown database 'chulamia'` | Falta ejecutar `chulamia_mysql.sql` (sección 3.1). |
| `Table 'xxx' already exists` al ejecutar el esquema | La base ya estaba creada. No vuelvas a correr el esquema; si quieres empezar de cero, borra la base con `DROP DATABASE chulamia;` y repite la sección 3. |
| `Table 'chulamia.xxx' doesn't exist` al cargar el seed | Ejecutaste el seed antes que el esquema. Corre primero `chulamia_mysql.sql`. |
| La web muestra error de CORS | Vite está corriendo en un puerto distinto de 5173/5174 (ver sección 5). |
| El login responde "Correo o contraseña incorrectos." | Revisa el email y la contraseña exactos del seed (sección 3.2). |
| La app móvil no conecta en un teléfono físico | Usa `--dart-define=API_URL=http://<IP-de-tu-PC>:3000/api` y revisa el firewall. |

---

## Notas para el equipo

- Nunca subas archivos `.env` al repositorio; ya están en `.gitignore`.
- La carpeta `frontend-web/backend/sql/migraciones/` tampoco se versiona: comparte las migraciones por otro medio.
