# Propuesta: dividir ExportReport, Settings y Progress

Sin implementar. Sigue lo hecho con `Workout.jsx`: la página orquesta y el resto vive en `client/src/features/<nombre>/`.

## Reglas comunes

1. Primero las pruebas, con el código actual. Después se mueve el código.
2. Mover bloques sin reescribirlos y conservar el orden de los efectos.
3. Comparar antes y después: el HTML en cada interacción (o las llamadas a jsPDF).
4. **El estado se queda donde está.** Hoy sobrevive al cambiar de pestaña porque vive en la página. Si cada pestaña guardara el suyo, se perderían filtros, formularios a medias y la vista previa de un respaldo. Los hooks se llaman desde la página y las pestañas solo pintan.

## Orden recomendado

| Orden | Pantalla | Líneas | Riesgo | Motivo |
|---|---|---|---|---|
| 1 | `Settings.jsx` | 1365 | bajo | Cuatro pestañas casi independientes |
| 2 | `Progress.jsx` | 1287 | medio | Muchos cálculos derivados compartidos entre pestañas |
| 3 | `ExportReport.jsx` | 1539 | alto | El PDF no tiene ninguna prueba |

## Settings.jsx → `features/settings/`

| Módulo | Contenido |
|---|---|
| `search.js` | `normalizeForSearch`, `levenshtein`, `fuzzyMatch` (funciones puras) |
| `useNotifications.js` | Suscripción push y recordatorio de creatina |
| `useAccountForms.js` | Perfil, contraseña y pregunta de seguridad |
| `useBackup.js` | Exportar, vista previa e importar |
| `useHistory.js` | Filtros, paginación, borrado y PDF de una sesión |
| `ProfileTab`, `SecurityTab`, `MusclesTab`, `HistoryTab` | Una pestaña por archivo; `ProfileTab` separa `NotificationCards` y `BackupCard` |
| `DeleteSessionDialog` | El modal de borrado (con `<Portal>`) |

Pruebas previas: borrar una sesión (confirmar y cancelar), importar un respaldo (vista previa antes de aplicar) y cambiar la contraseña (el `token` nuevo se guarda).

## Progress.jsx → `features/progress/` (ya existe)

| Módulo | Contenido |
|---|---|
| `muscles.js` | `MUSCLE_KEYWORDS`, `getMuscleGroup` |
| `format.js` | `formatKg`, `getRelativeTime` |
| `useProgressData.js`, `useExerciseProgress.js` | Los dos hooks que hoy están dentro de la página |
| `ProgressBar`, `HeatmapCalendar`, `ExerciseSelector`, `PRCard`, `ChartTooltip` | Componentes que ya son funciones aparte: mover es casi mecánico |
| `OverviewTab`, `StrengthTab`, `MusclesTab`, `YearlyTab` | Las cuatro pestañas grandes (`Goals` ya se carga aparte) |

Cuidado: revisar `npm run check:bundle` para que las gráficas sigan en su propio fragmento.

Pruebas previas: cambiar de pestaña, elegir ejercicio, calculadora de 1RM y PDF de un día.

## ExportReport.jsx → `features/report/`

| Módulo | Contenido |
|---|---|
| `constants.js` | `PERIODS`, `COLORS` |
| `format.js` | `truncateText`, `formatLocalDate`, `rirFromRpe` |
| `PdfBuilder.js` | La clase que ya existe |
| `buildReport.js` | El cálculo que hoy está dentro del `useEffect` de carga, como función pura: recibe las respuestas y el período, devuelve los datos |
| `useReportData.js` | Pide los datos y llama a `buildReport` |
| `pdf/` | `generatePDF` (unas 600 líneas) en un archivo por sección: resumen, nutrición, comparación diaria, rutina, récords, ejercicios, cuerpo |
| `ReportPreview`, `StatBox` | La vista en pantalla |

Antes de tocarlo: una prueba que genere el PDF con datos fijos y un jsPDF falso que anote cada llamada. Esa grabación debe salir idéntica después.

Ojo: `scripts/test/training-analysis.test.mjs` y `training-characterization.test.mjs` extraen `calculateVolume` de la página por su ruta; hay que actualizarla al moverla.
