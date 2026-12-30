# Diplomas en PDF

Los diplomas se descargan en una hoja A4 horizontal. Hay dos diseños, con la misma información:

| Diseño | Descripción |
|---|---|
| ECM (verde) | Formato que usa E.C.M. |
| Azul y dorado | Diseño alterno con sello dorado |

## Quién elige el diseño

El administrador, en cada curso: al crearlo o después, en **Cursos > Ver > Diseño del diploma**. El cambio se aplica también a los diplomas ya emitidos. **Ver muestra** enseña el diseño antes de que haya aprobados.

## Dónde se descargan

- **Participante:** Mis certificados > Ver diploma > Descargar PDF.
- **Instructor y administrador:** Cursos > Ver > lista de inscritos > Diploma.

El archivo se llama `Diploma_[Participante]_[Curso].pdf`.

## Datos

- El NIT, las licencias y los demás datos legales de E.C.M. los entrega el backend desde su configuración. No se guardan en este repositorio.
- Lo que no se conoce no se imprime.
- El espacio de las firmas queda en blanco para firmar a mano.
- Las muestras, los borradores del diseñador y el modo demostración llevan el aviso "SIN VALIDEZ".

## Código

`models/diploma.ts` (datos), `components/Diploma.tsx` (los dos diseños) y `lib/diplomaPdf.tsx` (PDF).
