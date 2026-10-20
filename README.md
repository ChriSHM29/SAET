# SAET - Sistema Anti-Estafas Turisticas

SAET es una aplicacion web para registrar operadores turisticos, generar credenciales QR y permitir que turistas verifiquen la autenticidad de un guia o agencia.

## Requisitos

- Node.js 18 o superior
- npm
- MySQL o MariaDB
- Navegador web moderno
- Postman opcional para pruebas de API

## Compatibilidad Windows/Linux

El proyecto no debe compartirse con `node_modules`, `.env`, `.angular` ni `dist`. Cada sistema operativo debe instalar sus dependencias localmente.

Comandos validos para Windows, Linux y macOS:

```bash
cd backend
npm install

cd ../frontend-angular
npm install
```

Esto evita errores de dependencias nativas, por ejemplo `esbuild` instalado para Windows y ejecutado en Linux.

## Configuracion del backend

1. Copiar la plantilla de variables de entorno:

```bash
cd backend
cp .env.example .env
```

En Windows PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
```

2. Ajustar `.env` segun la instalacion local de MySQL:

```env
# Configuracion local de MySQL/MariaDB.
# Cada colaborador debe ajustar estos valores en su propio backend/.env.
DB_HOST=localhost
DB_USER=saet_user
DB_PASSWORD=saet_password
DB_NAME=saet_db
DB_PORT=3306

PORT=3015
NODE_ENV=development

JWT_SECRET=change_me_jwt_secret
JWT_EXPIRES_IN=2h

QR_SECRET=change_me_qr_secret
QR_EXPIRES_IN_MINUTES=43200

CORS_ORIGIN=http://localhost:4200
```

`PORT` corresponde al backend. `DB_PORT` corresponde a MySQL o MariaDB.
Si se cambia `PORT`, tambien se debe actualizar `frontend-angular/proxy.conf.json` para que Angular redirija `/api` al puerto correcto.

Los valores de `DB_USER`, `DB_PASSWORD` y `DB_PORT` pueden variar entre equipos. No se modifican en el codigo fuente; se configuran en `backend/.env`.

Ejemplo Linux/MariaDB con usuario de aplicacion:

```env
DB_USER=saet_user
DB_PASSWORD=saet_password
DB_PORT=3306
```

Ejemplo Windows/MySQL instalado con contraseña de root:

```env
DB_USER=root
DB_PASSWORD=contraseña_definida_en_el_instalador
DB_PORT=3306
```

## Base de datos

Crear la base de datos importando el script principal:

```bash
mysql -u root -p < backend/database.sql
```

Tambien se puede importar `backend/database.sql` desde MySQL Workbench, DBeaver, phpMyAdmin o una extension de VS Code.

Credenciales iniciales del sistema:

```txt
Usuario: admin
Password: admin123

Usuario: operador
Password: operador123
```

Estas credenciales son para demostracion academica local. El formulario de login no las completa automaticamente.

Roles del sistema:

| Rol | Permisos principales |
|---|---|
| ADMIN | Control total: listar, crear, editar, cambiar estado, eliminar, generar QR y revocar QR. |
| OPERADOR | Gestion basica: listar, crear, editar datos basicos y generar QR. No puede eliminar, revocar ni cambiar estados. |
| Turista | Acceso publico al verificador QR, sin inicio de sesion. |

## Ejecutar el backend

```bash
cd backend
npm run dev
```

Si no se usa nodemon:

```bash
npm start
```

Endpoint de salud:

```txt
GET http://localhost:3015/api/health
```

## Ejecutar el frontend

En otra terminal:

```bash
cd frontend-angular
npm start
```

Angular abrira la aplicacion normalmente en:

```txt
http://localhost:4200
```

El frontend usa `proxy.conf.json` para redirigir `/api` hacia el backend local. Por defecto apunta a `http://localhost:3015`.

## Despliegue reproducible con Docker

El contenedor construye Angular y sirve la SPA desde el mismo proceso Express que expone la API. MySQL se ejecuta como servicio separado y carga el esquema la primera vez que se crea el volumen.

```bash
cp .env.docker.example .env
# Reemplazar todas las claves y contraseñas de ejemplo.
docker compose up --build -d
```

En Windows PowerShell:

```powershell
Copy-Item .env.docker.example .env
# Reemplazar todas las claves y contraseñas de ejemplo.
docker compose up --build -d
```

La aplicación queda disponible en `http://localhost:3015`. La verificación de salud está en `GET /api/health`.

Antes de un despliegue público, configurar valores aleatorios para `JWT_SECRET` y `QR_SECRET`, contraseñas nuevas para MySQL y el origen público permitido en `CORS_ORIGIN`. En modo producción el backend se niega a iniciar si falta alguna variable obligatoria.

Para publicar una demo de portafolio sin permitir cambios persistentes, configurar:

```env
APP_DEMO_READ_ONLY=true
```

La guía completa para Render y la validación posterior está en [`docs/despliegue-demo.md`](docs/despliegue-demo.md).

El repositorio incluye CI/CD con GitHub Actions: ejecuta las pruebas del backend, compila Angular, valida la imagen Docker y puede activar Render mediante el secreto `RENDER_DEPLOY_HOOK_URL`.

## Scripts utiles

Backend:

```bash
npm run check
npm test
```

Frontend:

```bash
npm run build
```

## Endpoints principales

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/public/stats`
- `GET /api/operators`
- `POST /api/operators`
- `PUT /api/operators/:id`
- `PATCH /api/operators/:id/status`
- `DELETE /api/operators/:id`
- `POST /api/qr/generate`
- `POST /api/qr/verify`
- `GET /api/qr/operator/:id/history`
- `POST /api/qr/:id/revoke`

## Flujo de prueba recomendado

1. Importar `backend/database.sql`.
2. Iniciar backend.
3. Iniciar frontend.
4. Iniciar sesion con `admin / admin123`.
5. Crear o seleccionar operador activo.
6. Generar QR.
7. Verificar token desde la vista publica o Postman.
8. Revocar QR y verificar que ya no sea valido.
9. Suspender operador y verificar que ya no sea considerado valido.

## Coleccion Postman

La coleccion `SAET.postman_collection.json` incluye pruebas base para el backend. Ejecutar en este orden:

1. `Health Check`
2. `Public Stats`
3. `Login Admin`
4. `Usuario Actual`
5. `Login Operador`
6. `Operador Lista Operadores`
7. `Crear Operador Guia`
8. `Generar QR`
9. `Verificar QR`
10. `Generar QR Para Suspender`
11. `Suspender Operador`
12. `Verificar QR Con Operador Suspendido`
13. `Operador No Puede Cambiar Estado`
14. `Reactivar Operador`
15. `Operador No Puede Revocar QR`
16. `Revocar QR`
17. `Verificar QR Revocado`

La coleccion genera documento y codigo de autorizacion dinamicos para evitar conflictos por registros duplicados.

## Archivos que no se deben subir al repositorio

El archivo `.gitignore` excluye:

- `node_modules/`
- `.env`
- `.angular/`
- `dist/`
- logs y archivos temporales del sistema operativo

Para compartir el proyecto, usar el codigo fuente junto con `package.json`, `package-lock.json`, `.env.example` y `database.sql`.
