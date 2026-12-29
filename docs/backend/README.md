# Cambios sugeridos para `sigre-modulo-cursos`

## 1. CORS (necesario para conectar el frontend)

1. Copia `CorsConfig.java` en `src/main/java/com/ecm/sigre/config/`.
2. Agrega al final de `src/main/resources/application.properties`:

```properties
# Origenes permitidos para el frontend (separados por comas)
sigre.cors.origenes=${SIGRE_CORS_ORIGENES:http://localhost:5173,http://localhost:4173}
```

3. Haz commit en una rama `feature/cors-frontend` y fusiónala a `develop` con un pull request.

Sin esto el navegador bloquea las peticiones del frontend (error de CORS en la consola).

## 2. Endpoints que el frontend necesita a continuación

| Prioridad | Endpoint | Para qué |
|-----------|----------|----------|
| Alta | `POST /api/auth/login` (JWT) | Iniciar sesión de verdad; el rol y el id del usuario saldrían del token |
| Alta | `GET /api/instructores` | Lista del selector "Instructor a cargo" al crear un curso |
| Media | `GET/POST /api/usuarios` | Directorio de participantes del administrador |
| Media | `GET /api/certificados` y `GET /api/usuarios/{id}/certificados` | Módulo de certificados |
| Baja | Campos `tipo`, `modalidad`, `costo`, `descripcion` en `CursoEvento` | Hoy solo existen en el modo demostración del frontend |

## 3. Endpoints de la versión 1.3 del frontend

El frontend ya llama estas rutas cuando hay backend (`httpCursosService`). Mientras no existan, las reglas
funcionan en el modo demostración. Las tablas ya están en el script `script_db_sigre_mysql.sql`.

| Método y ruta | Cuerpo | Respuesta | Regla |
|---|---|---|---|
| `GET /api/usuarios/{id}/arl` | | `AfiliacionARL` o 404 | Tabla `afiliaciones_arl` |
| `POST /api/cursos/{id}/inscripciones` | `{ idUsuario }` | 422 si la ARL no es nivel V o no cubre las fechas | RF-01 |
| `POST /api/cursos` | `cupoMaximo` entre 1 y 15 | 400 si supera 15 | RF-02 |
| `POST /api/asistencias` | `{ codigoQr: "SIGRE-INS-{idInscripcion}-{idUsuario}" }` | `Inscripcion` con `asistencia`; 409 si ya estaba o el curso no está en curso | RF-03 |
| `POST /api/inscripciones/{id}/evaluacion` | `{ notaTeorica, notaPractica }` (0 a 10) | `Inscripcion` con notas y `certificado` si la definitiva es 7 o más; 422 sin asistencia | `evaluaciones_certificados` |
| `GET /api/certificados/{numero}/verificacion` | | `{ certificado, integro, vigente }`; 404 si no existe | Hash SHA-256 de `contenidoFirmado` en `models/reglas.ts` |

## 4. Endpoints de clases virtuales

| Método y ruta | Cuerpo | Respuesta | Regla |
|---|---|---|---|
| `GET /api/cursos/{id}/clases` | | `ClaseVirtual[]` | 403 si no es inscrito activo, instructor del curso o administrador |
| `POST /api/cursos/{id}/clases` | `ClaseVirtualRequest` | `ClaseVirtual` | 400 si no cumple `errorClase` de `models/clase.ts` |
| `PUT /api/clases/{id}` | `ClaseVirtualRequest` | `ClaseVirtual` | Solo el instructor del curso o el administrador |
| `DELETE /api/clases/{id}` | | 204 | Solo el instructor del curso o el administrador |
