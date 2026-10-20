# Despliegue de la demo pública

SAET puede publicarse como una única aplicación Docker: Express sirve la API y el frontend Angular compilado. La base MySQL se aloja en un servicio externo.

## Protección de solo lectura

Configurar esta variable en el servicio público:

```text
APP_DEMO_READ_ONLY=true
```

Con esta opción:

- las consultas, el login y la verificación QR siguen disponibles;
- `POST`, `PUT`, `PATCH` y `DELETE` que alteran operadores, usuarios o credenciales reciben HTTP `403` con el código `DEMO_READ_ONLY`;
- el login no actualiza la fecha de último acceso;
- la verificación QR no registra actividad ni cambia credenciales expiradas;
- la interfaz muestra un aviso y deshabilita los controles de escritura.

## Configuración en Render

Crear un **Web Service** desde el repositorio y seleccionar el runtime **Docker**. El `Dockerfile` se encuentra en la raíz.

Configuración recomendada:

```text
Health Check Path: /api/health
Auto-Deploy: Yes
```

## CI/CD con GitHub Actions

El workflow `.github/workflows/ci-cd.yml` se ejecuta en cada pull request y en cada push a `main`. Valida, en orden:

1. pruebas y sintaxis del backend;
2. compilación de producción del frontend;
3. construcción completa de la imagen Docker;
4. despliegue opcional a Render, únicamente si los controles anteriores terminan correctamente.

Para que GitHub Actions controle el despliegue:

1. En Render, abrir **Settings > Deploy Hook** y copiar la URL del hook.
2. En GitHub, abrir **Settings > Secrets and variables > Actions**.
3. Crear el secreto `RENDER_DEPLOY_HOOK_URL` con esa URL.
4. Desactivar **Auto-Deploy** en Render para evitar que Render despliegue antes de que termine CI.

Si se prefiere conservar **Auto-Deploy**, no se debe crear el secreto: GitHub Actions seguirá validando el proyecto, pero Render iniciará el despliegue directamente al recibir el push.

Dependabot queda configurado para revisar semanalmente dependencias npm y mensualmente las acciones utilizadas por el workflow.

Variables requeridas:

```text
DB_HOST=<host de MySQL>
DB_PORT=3306
DB_NAME=saet_db
DB_USER=<usuario de aplicación>
DB_PASSWORD=<contraseña de aplicación>
JWT_SECRET=<clave larga y aleatoria>
JWT_EXPIRES_IN=2h
QR_SECRET=<otra clave larga y aleatoria>
QR_EXPIRES_IN_MINUTES=43200
CORS_ORIGIN=https://<servicio>.onrender.com
APP_DEMO_READ_ONLY=true
```

Render proporciona `PORT`; no es necesario fijarlo manualmente. SAET escucha el valor recibido y sirve frontend y API desde el mismo dominio.

Render no ejecuta `compose.yaml` para este servicio. La base debe existir antes del primer arranque y debe inicializarse una vez con `backend/database.sql`. Ese archivo elimina y recrea las tablas, por lo que no debe volver a importarse sobre una base con datos que se quieran conservar.

## Verificación posterior

1. Abrir `/api/health` y confirmar `database: "ok"`.
2. Abrir `/api/public/config` y confirmar `demoReadOnly: true`.
3. Iniciar sesión con la cuenta académica de demostración.
4. Confirmar que se muestran los tres operadores iniciales.
5. Intentar un `POST /api/operators` y comprobar HTTP `403` con `DEMO_READ_ONLY`.
6. Verificar un QR y confirmar que la tabla `verificaciones` no cambia.
