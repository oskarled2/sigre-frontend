# Historial de cambios

## Sin publicar · Cuentas de participantes e instructores

- **Participantes e Instructores** muestran las cuentas del backend. El administrador las crea, edita, activa y
  desactiva, y registra la ARL del participante o la licencia SST del instructor.
- **Contraseña temporal**: se muestra una sola vez al crear la cuenta o al pedir una nueva.
- **Primer ingreso**: quien entra con una contraseña temporal debe cambiarla antes de usar la página. En
  Configuración cada persona puede cambiar la suya cuando quiera.
- **Nuevo curso** solo ofrece instructores activos con licencia vigente.

## Sin publicar · Inicio de sesión real y ficha de inscripción

- **Inicio de sesión** con las cuentas del backend. El rol lo indica la cuenta; si la sesión vence, la página
  vuelve al inicio y lo explica.
- **Ficha de inscripción** en el detalle del curso: datos generales, datos de salud y documentos. El participante
  llena la suya, el administrador las ve todas y el instructor no tiene acceso.
- **Datos de salud** solo con autorización expresa, que se puede retirar en cualquier momento, también con la
  inscripción cancelada.
- Con backend, las pantallas que todavía usan datos de ejemplo lo avisan.

## v1.3.0 · Reglas de trabajo seguro en alturas

Cambios que salen de los requisitos, el script de base de datos y el plan de pruebas del proyecto.

- **RF-01 · ARL**: para inscribirse en un curso de alturas, la ARL debe ser nivel V y cubrir todas las fechas
  del curso. El mensaje explica el motivo del rechazo (nivel IV, cobertura vencida o sin ARL).
- **RF-02 · Aforo**: una pista admite como máximo 15 personas; el formulario y el servicio lo validan.
- **RF-03 · Asistencia con QR**: el participante ve y descarga su código QR ("Mi QR" en Cursos). El instructor
  registra la asistencia leyendo el código con un lector, escribiéndolo o, en Chrome y Edge, con la cámara.
- **Evaluación**: el instructor registra las notas teórica y práctica (0 a 10). Nota definitiva =
  (teórica + práctica) / 2; aprueba con 7,0 o más. No se califica sin asistencia.
- **Certificados**: al aprobar se emite un certificado con número consecutivo, vigencia (18 meses; 12 el
  reentrenamiento) y hash SHA-256. El participante los ve en "Mis certificados".
- **Verificación pública**: desde la pantalla de inicio, cualquier empresa comprueba si un certificado existe,
  si fue alterado y si está vigente.
- Los datos de demostración usan fechas relativas a hoy: siempre hay cursos en curso, por iniciar y finalizados.
  Antes, 4 pruebas fallaban porque las fechas fijas ya habían pasado.
- Pruebas: 35 (14 nuevas con los casos CP-01 a CP-08).

## v1.2.0 · Base oficial conectada al backend

- **Modelo alineado con `sigre-modulo-cursos`**: `CursoEvento`, `Inscripcion`, estados `PROGRAMADO`,
  `EN_CURSO`, `FINALIZADO`, `CANCELADO` e inscripción `PENDIENTE`, `PAGADO`, `APROBADO`, `NO_APROBADO`, `CANCELADO`.
- **Capa de servicios** (`src/app/services`): las pantallas usan `cursosService`, que habla con la API REST
  si existe `VITE_API_URL` o con datos de demostración si no. Los errores del backend (ProblemDetail) se muestran
  como mensajes legibles.
- **Funciones nuevas conectadas a la API**: crear curso (administrador), inscribirse y cancelar inscripción
  (participante), ver inscritos de cada curso y "Mis participantes" (instructor).
- **Formulario "Nuevo curso"** con los mismos campos y validaciones que `CursoEventoRequest`.
- **Error corregido**: los campos `Input` y `Textarea` no reenviaban la referencia (`ref`), así que
  los formularios con react-hook-form no leían lo escrito (venía del código original del prototipo).
- **Pruebas** con Vitest (21 pruebas) e **integración continua** con GitHub Actions.
- Documentación: README, flujo de ramas (CONTRIBUTING.md), `.env.example` y cambios sugeridos al backend
  (`docs/backend`).
- Usuarios de demostración iguales a los del backend: Maria Perez, Carlos Ortega y Elkin Caicedo Martelo.

## v1.1.0 · Revisión del prototipo en Figma

- Permisos por rol (participante, instructor, administrador) y menú según el rol.
- Un solo estado y una sola fecha por curso; fechas sin desfase de zona horaria.
- Estadísticas calculadas a partir de los datos.
- Búsqueda y paginación reales; validación en el login y en los formularios.
- Mapa de contacto corregido, contraste de colores, diseño adaptable a móvil.
- Eliminado código sin uso.
