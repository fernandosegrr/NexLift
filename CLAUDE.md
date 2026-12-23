# NexLift - Claude Code Guide

## Project Overview
NexLift is a PWA gym tracking app. Mobile-first, OLED dark theme. Built with React 19 + Vite 7 + Tailwind CSS 4 (frontend) and Express.js + Prisma + PostgreSQL (backend).

## Architecture
```
client/          → React frontend (Vite)
  src/pages/     → Page components (Dashboard, Workout, Progress, etc.)
  src/features/workouts/ → Pantalla de entrenamiento: `pages/Workout.jsx` orquesta (cargar día y ejercicio, guardar, saltar, terminar); aquí viven sus hooks, cálculos y piezas
  src/components/→ Reusable components (goals/, layout/, ui/)
  src/services/  → API client functions
  src/context/   → React context providers
  src/data/      → Static data (exercises.js)
server/          → Monolito modular; Express operativo y Fastify 5 de ensayo
  src/index.js   → Entrada Express conservada para producción/referencia
  src/app/       → Factories, catálogo de rutas y fronteras HTTP
  src/modules/   → Dominios compartidos por ambos transportes
  src/entrypoints/fastify.mjs → Entrada opt-in, solo PostgreSQL desechable local
  prisma/        → Prisma schema & migrations
```
Backend único de negocio: ambos transportes comparten los mismos dominios, servicios y Prisma. `npm start` en server continúa usando Express. Fastify no está autorizado en producción; exige build y configuración explícita de ensayo, sin leer .env, sin proveedores reales ni DDL al arrancar. El antiguo `api/` serverless sigue retirado. `packages/shared/` contiene los contratos y el motor deportivo TypeScript de Fase 5. Ver [procedimiento actual](docs/MONOREPO.md) y [cierre de Fase 7](server/audit/backend/PHASE-7-COMPLETE.md).

## Key Commands
```bash
npm ci                      # Node 24.22.1 / npm 11.19.1, desde raíz
npm run db:generate         # Offline, sin leer .env operativo
npm run dev:server          # Solo destino de desarrollo autorizado
npm run dev:client
npm test                    # Copia nueva + bases desechables verificadas
npm run test:ci             # Lo que corre el CI: pruebas sin base de datos ni navegador
npm run locks:sync          # Tras cambiar dependencias: lockfiles de client/ y server/
```

El CI (`.github/workflows/ci.yml`) corre en cada push y pull request y no despliega. No uses `npm audit fix`: deshace la estructura anidada del lockfile que exige `.npmrc`; actualiza paquete por paquete y luego `npm run locks:sync`. `scripts/test-ci.mjs` nombra las pruebas que quedan fuera: las de Edge (solo Windows) y 6 que comparan el código con copias congeladas y ya fallaban antes.

## Prisma: migraciones versionadas, nunca `db push`
`server/prisma/schema.prisma` tiene **27 modelos** y `server/prisma/migrations/` **7 migraciones**: `0_init`, `202610180001_phase31_operations`, `202610220001_phase6_history`, `202610230001_coach`, `202611300001_diary`, `202611300002_diary_activity_quick`, `202612010001_food_catalog`. Las de 3.1, Fase 6, coach y diary abortan fuera de una base desechable marcada; las dos últimas no llevan ese guard. **No ejecutar `db push`, `migrate dev/deploy/resolve`, resets ni reparaciones sobre producción o staging persistente**: producción solo se cambia con los planes revisados de `server/deploy/`. No modificar los bytes de migraciones ya recibidas (el arranque compara checksums y catálogo). `npm run db:generate` genera sin leer .env; `npm run test:database:integration` crea su propio clúster. Los informes PHASE y el código actual prevalecen sobre las secciones históricas v3 restantes de esta guía.

## Preparación de release v4 — Fase 10

El Dockerfile raíz replica `Dockerfile.release` (Node 24.22.1, parche de seguridad;
Prisma 6.19.3). La imagen de runtime arranca con `node deploy/release-http.mjs`,
transporte explícito y Express disponible. Ese arranque **sí ejecuta una DDL**:
`ensureFoodCatalogMigration` aplica la migración aditiva del catálogo si falta y
`ensureFoodCatalogSeeded` la siembra; después `assertReleaseSchema` exige el
esquema exacto (incluido `nexlift_operations`) o no arranca. `npm start` operativo
no cambia. No existe autorización de despliegue por parte de un agente.
Ver `docs/RELEASE-V4-RUNBOOK.md` y `docs/RELEASE-V4-EASYPANEL.md`.
No eludir los guards de las migraciones ni marcar producción como desechable.

## Variables de entorno del release (`server/deploy/release-config.js`)
- **Obligatorias:** `NODE_ENV=production`, `NEXLIFT_HTTP_TRANSPORT` (`express`|`fastify`), `NEXLIFT_RELEASE_MODE=release`, `NEXLIFT_RELEASE_DATABASE_URL`, `JWT_SECRET` (≥32 caracteres), `NEXLIFT_REPLICAS=1`. `NEXLIFT_OFFLINE_SYNC_ENABLED`, `NEXLIFT_CONFLICT_RESOLUTION_ENABLED`, `NEXLIFT_WEB_SESSION_REHEARSAL` y `NEXLIFT_BACKUP_PRUNE_ENABLED` deben faltar o valer `false`. `fastify` solo arranca además con `NEXLIFT_FASTIFY_ACTIVATION=reviewed-v4`.
- **Variables opcionales (nuevas funciones, degradan sin romper si faltan):** `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT` (Web Push de recordatorio de descanso — sin ellas, `scheduleRestReminder` es no-op), `OPENAI_API_KEY` (deduplicación de ejercicios al importar rutinas — sin ella, cae al matching determinista por `canonicalExerciseKey`), `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET` (avatar/fotos de progreso y backup en la nube — sin ellas, subir una foto responde 503). Ver `server/.env.example`.

## Design System
- OLED black (`#0a0a0a` = `--bg-dark`/`--bg-main`), card (`#141414` = `--bg-card`), primary violet (`#8b5cf6`)
- Prefer `var(--primary)` over `purple-500` hardcodes; focus con `focus-visible` / borde primary
- Touch targets ≥44px en nav, botones de sesión y RIR; viewport **permite zoom** (sin `user-scalable=no`)
- Layout: 4 tabs (Inicio / Rutinas / Progreso / Perfil); Cuerpo vía Progreso o Perfil. En `/workout/*` se oculta el header de logo
- Workout: **series primero**; coach/sugerencia/calentamiento en `<details>` debajo; nota del ejercicio como callout 💡
- All UI is mobile-first, dark theme only

## Modales: siempre con `<Portal>`
Cualquier overlay `fixed inset-0` (modal, visor de foto, selector) DEBE envolverse en `client/src/components/ui/Portal.jsx` (`createPortal` a `document.body`). Razón: las animaciones de entrada (`animate-fade-in`/`slide-up`/`scale-in`, en `index.css`) usan `transform` con `animation-fill-mode: forwards`, que deja el elemento marcado como transformado para siempre (aunque visualmente no se note) — eso convierte a cualquier ancestro animado en el *containing block* de sus descendientes `position: fixed`, sacándolos de "fijo al viewport" y dejándolos posicionados como si fueran parte del contenido con scroll. Sin `Portal`, un modal nuevo se ve bien al probarlo sin scroll y se rompe (aparece cientos de píxeles fuera de pantalla) en cuanto la página tiene scroll real.

## Date Handling
- DB stores UTC. Frontend must convert to local for display.
- Use `date.toLocaleDateString('sv')` (ISO format) when sending dates to backend.
- **Backend: la app es de un solo usuario, siempre en América/Ciudad de México, pero el contenedor corre en UTC.** Cualquier cálculo de "qué día es" (streak, heatmap, ventanas de "hoy", filtros por día de semana) DEBE pasar por los helpers de `server/src/logic.js` (`mexicoCityDateStr`, `mexicoCityDayBounds`, `mexicoCityHour`, `dayOfWeekFromDateStr`) — nunca `new Date()` ni sus accesores locales directo. Este bug se "arregló" 3 veces en distintos endpoints antes de resolverse por completo en un solo lugar; si agregas un endpoint nuevo que agrupe por día, usa estos helpers desde el inicio. Desde v2.5.0 estas funciones (y el resto de la lógica pura: Smart Loading, plateau, fase de rutina) viven en `server/src/logic.js` con tests en `server/src/logic.test.js` (`npm test` en `server/`) — extraídas literalmente de `index.js`, mismo comportamiento.

## Sesión y autenticación
- JWT con `tokenVersion` embebido: cambiar la contraseña o la pregunta de seguridad incrementa `User.tokenVersion` e invalida todos los tokens emitidos antes (`authMiddleware` lo compara en cada request). Esas dos rutas devuelven un `token` nuevo en la respuesta — el frontend debe persistirlo (`AuthContext.updateToken`) o la sesión actual se cierra sola.
- Tokens duran 365 días a propósito (se pegan una vez en un Atajo de iOS y no se renuevan) — la revocación real depende de `tokenVersion`, no de la expiración.
- Rate limiting en memoria (`server/src/app/rateLimit.ts`) — soporta un `keyFn` opcional para limitar por cuenta además de por IP (usado en recuperación de contraseña).

## Recordatorios (Web Push)
Implementados en `server/src/modules/notifications/service.js`.
- `scheduleRestReminder`: aviso de fin de descanso. Se dispara por CADA serie individual marcada completada en `Workout.jsx` (vía `POST /api/workouts/rest-reminder`, llamado desde un único `useEffect` en `useRestOnSetCompletion.js` que compara el estado de `sets` contra un snapshot del render anterior — no desde `updateSet`/`toggleComplete` directamente, porque leer una variable seteada dentro del updater de `setSets(prev => ...)` justo después de llamarlo NO funciona: React difiere la ejecución del updater a la fase de render). El endpoint es independiente de `POST /api/workouts/log` (que guarda TODAS las series de un ejercicio en una sola llamada) precisamente para no tener que rediseñar cómo se persisten los datos solo para poder avisar por serie.
- **Dedup por usuario+ejercicio:** `scheduleRestReminder` mantiene un `Map` en memoria (`pendingRestReminders`, clave `` `${userId}:${exerciseId}` ``) y cancela (`clearTimeout`) cualquier recordatorio pendiente de la misma clave antes de agendar uno nuevo. Sin esto, completar 2+ series casi juntas (ej. registrando series olvidadas de golpe) agendaba un `setTimeout` independiente por cada una y el usuario recibía un push por cada una (el `tag` del service worker solo deduplica la notificación VISIBLE, no evita que el servidor mande varias).
- **Persistente desde v2.5.1 (modelo `PendingReminder`):** además del `setTimeout` en memoria, `scheduleRestReminder` hace `upsert` de una fila `PendingReminder` (mismo `@@unique([userId, exerciseId])` que el dedup de arriba). Al arrancar, `restorePendingReminders()` (llamado desde `startServer()`) lee lo que quedó pendiente de un redeploy/reinicio anterior: futuro → reagenda con el tiempo restante exacto; vencido hace <5min → dispara ya; más viejo → descarta sin avisar. Antes de esto, un redeploy a mitad de un descanso perdía el push en silencio — con deploys frecuentes en EasyPanel pasaba en la práctica.
- **Texto correcto al cambiar de ejercicio:** si la serie recién completada era la ÚLTIMA del ejercicio actual, el aviso debe mencionar el ejercicio SIGUIENTE, no el actual. `useRestOnSetCompletion.js` (`triggerSetCompleted`) calcula `sets.every(s => s.completed)` y, si aplica, resuelve `workoutState.exercises[currentIndex + 1]` y manda su nombre como `nextExerciseName` a `POST /api/workouts/rest-reminder`, que lo reenvía a `scheduleRestReminder` para componer el texto. Si no hay siguiente ejercicio (fin del día), cae al nombre del ejercicio actual.
- El temporizador visual en pantalla (`features/workouts/useRestTimer.ts`) es la fuente principal (el push es respaldo, poco fiable en iOS Safari/PWA) y se basa en un timestamp absoluto (`Date.now() + segundos`), no un contador de ticks — recalcula contra la hora real en cada tick y al volver de segundo plano (`visibilitychange`/`focus`/`pageshow`), para no quedarse "congelado" mientras la app estuvo en background.
- **El snapshot de detección debe sincronizarse al cargar datos ya guardados:** `loadExerciseData` compara `sets` contra `prevSetsSnapshotRef` para saber si "una serie se acaba de completar". Si `setSets(...)` carga series YA completadas (desde el historial de hoy o desde el caché de `localStorage`) sin también actualizar `prevSetsSnapshotRef` en el mismo golpe, el efecto las lee como "recién completadas" y dispara un `triggerSetCompleted()` fantasma (timer visual reiniciado + push real) solo por abrir o revisitar la página — encontrado en vivo verificando el fix de sesiones parciales del Atajo. Cualquier rama de `loadExerciseData` que llame `setSets` con datos preexistentes debe actualizar `prevSetsSnapshotRef.current` a juego en la misma pasada.
- `checkReengagementReminders` (revisa cada 30 min): infiere la hora habitual de gym del usuario desde su historial real y manda "¿no vas a entrenar hoy?" si lleva 3+ días sin registrar nada, esa hora, máximo una vez al día (`User.lastReengagementNotifiedAt`).
- Todo lo anterior (excepto el temporizador visual) es no-op si `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` no están configuradas. El service worker (`sw.js`) usa `tag: rest-${exerciseId}` + `renotify: true` para que un aviso nuevo del mismo ejercicio reemplace al anterior en vez de apilarse.

## Atajo de iOS (shortcuts) y sesiones parciales
- `POST /api/shortcuts/log-set` registra UNA serie a la vez, acumulando en el `WorkoutLog` de hoy de ese ejercicio si ya existe uno (nunca fragmenta). Esto significa que un ejercicio puede tener un log de hoy con MENOS series que `Exercise.targetSets` — `Workout.jsx` (`loadExerciseData`/`applyCompletedFromHistories`) lo detecta comparando `sets.length` contra `targetSets` (no solo "¿existe un log hoy?") y muestra las series ya guardadas + filas vacías hasta completar la meta, todo editable (no se bloquea hasta llegar a `targetSets`). Al guardar, usa `PUT /api/workouts/:logId` (reemplaza todas las series del log, mismo endpoint que `EditSession.jsx`) en vez de `POST /api/workouts/log` (que SIEMPRE crea un log nuevo) — evita terminar con 2 `WorkoutLog` para el mismo ejercicio/día.
- **Convención de RIR — fácil de romper de nuevo:** `SetLog.rpe` no guarda el RIR crudo pese al comentario del schema (`// RIR`) — guarda `10 - RIR`. `features/workouts/form.js` convierte en los dos sentidos (`rpe: 10 - rir` al guardar, `rir: 10 - rpe` al leer). El Atajo pregunta "RIR?" (crudo, 0-4) y lo manda bajo el nombre `rpe` — `POST /api/shortcuts/log-set` debe aplicarle la misma conversión (`convertShortcutRir()` en `server/src/logic.js`, `10 - rpe_recibido`) antes de guardar, o el valor queda invertido y no calza con ningún botón de RIR (0-3) en la UI. Corrección retroactiva de datos ya guardados mal: `server/fix-shortcut-rir.mjs` (dry-run por defecto, `--apply` para escribir).

## Images
Sin almacenamiento binario propio. Cliente → Base64 → servidor → Cloudinary con `type: 'authenticated'` en `nexlift/u/<userId>/<uuid>`; en la base (`User.avatarUrl`, `BodyLog.photoUrl`) queda una referencia `cld:nexlift/u/<userId>/<uuid>.<formato>`, nunca una URL. Todo vive en `server/src/infrastructure/external/photos.js`.
- El cliente recibe enlaces `/api/photos/:kind/:id?s=&e=&t=` firmados con HMAC (clave derivada de `JWT_SECRET`), válidos entre 10 y 20 minutos, para `<img>` sin cabecera de sesión. La ruta comprueba firma, caducidad, registro y que la carpeta sea de ese usuario, y entrega los bytes desde Cloudinary. Es la única ruta privada sin `authMiddleware`.
- **Toda respuesta que incluya una foto debe pasar el valor guardado por `photoLink()`**; devolver el campo crudo expone la referencia y la imagen no carga.
- Sin credenciales de Cloudinary: `503` con `code: 'PHOTOS_NOT_CONFIGURED'`. No hay respaldo a otro host (se quitó Catbox).
- El cliente no puede enviar referencias `cld:`; como URL solo se acepta `https`.
- Fotos anteriores (URL pública) se siguen mostrando hasta migrarlas con `server/deploy/migrate-photos.mjs` (simula por defecto; `--apply` escribe y deja un diario para `--rollback`). Los originales de Catbox no se pueden borrar y siguen siendo públicos.

## Backup automático (v2.5.0)
Job diario (~04:00 CDMX, mismo patrón `setInterval` que `checkReengagementReminders`) exporta rutinas+workoutLogs+bodyLogs+personalRecords+goals+restLogs por usuario a JSON y lo sube a Cloudinary como recurso `raw`+`authenticated` (NO público, igual que las fotos) en `nexlift-backups/`, con retención de los últimos 14. No-op sin credenciales de Cloudinary. Excluye a propósito `passwordHash`/`securityAnswerHash` (el JSON vive en un CDN de terceros). `POST /api/backup/run` (autenticado) fuerza una corrida para el usuario del token; `GET /api/health` expone `backup.users[].lastBackupAt/lastBackupError`. Restaurar: `server/restore-backup.mjs` (dry-run por defecto, `--apply` para escribir, idempotente vía upsert por id) — el usuario destino debe existir ya en la DB (mismo username). Ver sección "Backup y restauración" en `README.md`.

## Registro offline con cola de sincronización
`client/src/services/offlineQueue.js` (almacenamiento en localStorage, sin red) + `offlineSync.js` (envío) + `server/src/services/workoutSync.js` (`POST /api/workouts/sync`). Alcance: SOLO `logWorkout`/`updateWorkoutSession`/`logRestDay`; nada de fotos, goals ni rutinas.
- **Todo guardado se anota primero y luego se envía.** Lo que no se confirme queda en cola y `replayQueue` lo reenvía solo (al abrir la app, al volver la red y con espera creciente de hasta 5 min, sin límite de intentos). Los callers deben mirar `queued: true` y no fingir éxito.
- **Exactamente una vez:** el id de la operación en el teléfono es la clave primaria de la fila que crea el servidor. Repetir el envío responde `replayed`. No hizo falta migración.
- **Fecha original:** se envía `performedAt` (cuándo se guardó); el servidor solo recorta fechas futuras.
- **Duplicados de otras vías** (Atajo, otro equipo, app vieja): series iguales → `deduplicated`; distintas el mismo día → `409 SYNC_CONFLICT`. Nada se sobrescribe sin que la persona pulse "Enviar de todos modos" en `SyncStatus`.
- **Ediciones:** llevan `baseSets` (lo que se veía al editar); si el servidor tiene otra cosa, es conflicto. Un segundo guardado del mismo ejercicio espera al primero y se envía como edición.
- **Un elemento rechazado o en conflicto no frena a los demás.** Solo detienen el drenado la falta de red y la sesión caducada (401).
- **Cola de versiones anteriores:** lo que nunca llegó a enviarse sale solo; lo que pudo haber llegado (o el formato antiguo sin dueño) espera el botón "Enviar".
- **La pantalla de entrenamiento muestra lo que aún está en cola** (`pendingSave`) como sesión de hoy, para no presentar un formulario vacío.
- Un servidor anterior sin la ruta responde 404 y el elemento se conserva para reintentar.
- El motor de operaciones (`operationSync`, `modules/operations`) sigue apagado en producción y no interviene en este camino.
- Pruebas: `offlineSync.delivery.test.js`, `Workout.offline.test.jsx` y, contra PostgreSQL desechable, `node test/run-offline-sync-integration.mjs` (desde `server/`).

## Auditoría de rendimiento (v2.6.1 → v2.8.0)
Medido contra la cuenta real (fernando.segrr, 281 WorkoutLogs / 794 SetLogs), solo lectura vía Prisma directo:
- `getWorkoutHistory(500)` (Dashboard/Progress): 246.7KB, 281 items — bajo el umbral de 500KB del plan. **Desde v2.8.0** Progress usa history 120 para gráficas/PDF y plateau va por `GET /api/stats/plateaus` (server, últimas 10 sesiones/ejercicio); historial por ejercicio y Atajo `next-set` piden `HISTORY_SESSIONS_WINDOW = 10` por defecto.
- `GET /api/routines`: 20.4KB (3 rutinas).
- Los tiempos absolutos medidos (~500-600ms por query) están inflados por la latencia de red dev-machine→VPS remoto (Postgres no está en la misma red que el entorno de desarrollo) — no representativos de prod (server y DB en el mismo VPS). La comparación RELATIVA sí es válida.
- **Fix aplicado (bajo riesgo, mecánico):** `GET /api/stats/overview` (7 queries) y `GET /api/stats/consistency` (3 queries) corrían en `await` secuencial pese a ser mutuamente independientes — cambiadas a `Promise.all`. Medido contra datos reales: 994ms → 522ms (~47% menos) en `/api/stats/overview`. Cero cambio de comportamiento (verificado con datos sintéticos: streak, `weeklyVolume` y días de descanso automáticos calculan igual).
- Build de producción (`npm run build` en `client/`): code-splitting sigue efectivo — recharts (`CartesianChart`/`XAxis`/`index.es`, ~275+56+158KB), jsPDF (~386+31KB) y html2canvas (~201KB) quedan en chunks separados, cargados solo al visitar Progress/ExportReport. Chunk inicial: 292.92KB raw / 91.69KB gzip (línea base de v2.0.0 era ~272KB raw — crecimiento ~8% tras varias features, razonable).
- Lighthouse (`npx lighthouse`, build de producción, página de login): Performance 83 (móvil, throttled) / 100 (desktop), Best Practices 100, SEO 92, Accessibility 68. La categoría "PWA" ya no existe en Lighthouse stock desde v9+ (removida del core). Accesibilidad NO se tocó (fuera del alcance de esta auditoría de performance) — hallazgos para una futura pasada: botones sin `aria-label`, `user-scalable=no` en el viewport (bloquea pinch-zoom), touch targets pequeños.
- N+1 encontrado pero NO corregido (fuera del alcance — endpoint raro, no "caliente"): `DELETE /api/routines/:id` hace un `workoutLog.count()` por cada ejercicio de la rutina en un loop anidado.

## Instrumentación de calibración (v2.6.2)
Modelo `SuggestionLog` (`exerciseId`, `date`, `suggestedWeight`, `suggestedReps`, `phase`, `source: 'client'|'shortcut'`) — una fila por sugerencia MOSTRADA (`GET /api/shortcuts/next-set`, fire-and-forget) o APLICADA (`POST /api/suggestions/log`, llamado fire-and-forget desde `applySuggestion` en `features/workouts/useSetEditing.js` al tocar la insignia "SUGERIDO"). `server/analyze-suggestions.mjs` (solo lectura) compara sugerido vs. realizado ese mismo día (usando `mexicoCityDateStr` de `logic.js`, no fechas de cliente — mismo cuidado de zona horaria que el resto del proyecto) y agrupa por ejercicio+fase: cuántas sugerencias, cuántas con dato real, RIR promedio real. **No cambia ninguna constante** — es solo recolección; ajustar los umbrales de `adjustRepRangeForPhase`/descarga adaptativa es una decisión del usuario con este reporte en la mano, después de semanas de uso real.

## Calculadora de calentamiento (v2.7.0)
Panel `<details>` colapsable (`features/workouts/WarmupCalculator.jsx`), sibling del bloque "Por qué esta sugerencia" — rampa de calentamiento 40/60/80% del peso base (`suggestion || previousBest`, vía `estimate1RM`) + tabla libre "peso @ X%", ambas usando el `roundWeight` ya existente en el archivo. 100% informativo: no persiste nada, no toca schema. Se eligió `<details>` en vez de un modal a propósito — evita el requisito de `<Portal>` para overlays `fixed inset-0` (ver sección de Modales arriba).

## Objetivo visible en el entrenamiento (v2.7.0)
Chip en `features/workouts/ExerciseHeader.jsx` ("🎯 Objetivo: Xkg × Y — semana Z") cuando el ejercicio actual coincide (por `canonicalExerciseKey`) con un `Goal` activo no alcanzado — **sin fusionarse** con Smart Loading, son dos algoritmos deliberadamente separados.
- La lógica de periodización de Goals (antes solo dentro de `GoalCard.jsx`) se extrajo a `client/src/utils/goalPlanner.js` (`generatePeriodizedPlan`, `computeGoalPrediction`, `computeGoalProgress`, `filterVisibleWeeks`, y `getCurrentGoalTarget` — esta última nueva, compone las otras 4 en lo único que el chip necesita). `GoalCard.jsx` se refactorizó para llamar estas funciones (comportamiento idéntico, verificado en vivo); es la ÚNICA fuente de esta lógica ahora, para no duplicarla de nuevo dentro de `Workout.jsx`.
- **Gotcha:** `GET /api/workouts/exercise/:exerciseId/history` (el que ya usa `Workout.jsx` vía `useExerciseHistory`) NO incluye la relación `exercise` en su respuesta — llamar `groupHistoryByExercise()` directo sobre esos datos devuelve un Map vacío en silencio (esa función depende de `workout.exercise?.name`). El shape `{sessions:[{best1RM,...}]}` que pide `goalPlanner.js` se deriva LOCALMENTE dentro de `useExerciseHistory`, reusando `effectiveSet`/`estimate1RM` de `features/workouts/form.js` — sin fetch nuevo.

## Rutina diaria con IA (v2.7.0)
Para quien no tiene rutina fija ni conoce de gym: un cuestionario corto (`/ai-routine/setup`, 4 pasos: objetivo/días-semana/equipo/experiencia → `TrainingProfile`, 1:1 por usuario) y la app decide **qué** entrenar cada día — el peso/reps de cada serie los sigue calculando el Smart Loading determinista de siempre, sin cambios. Mismo patrón que `exerciseAgent.js`: IA opcional asistiendo una decisión estructural de bajo riesgo, con fallback 100% determinista si no hay `OPENAI_API_KEY`.

- **Modelo:** `Routine.source` (`'manual'|'ai'`, default `'manual'` — no rompe rutinas existentes), `RoutineDay.splitLabel` (solo poblado en días IA, ej. `"Push"`). Cada día ENTRENADO genera un `RoutineDay` fresco con `dayName = mexicoCityDateStr()` (fecha ISO, no nombre de día de la semana) — los días de descanso no generan fila. Se descartó a propósito un diseño de "slots fijos reordenados" (Push/Pull/Legs reusados) a favor de esto, porque calza mejor con "decide fresco cada día" y porque la continuidad de historial (ver abajo) ya no lo necesitaba para funcionar.
- **Por qué un `RoutineDay` nuevo por día es seguro:** confirmado leyendo el código — tanto `GET /api/workouts/exercise/:exerciseId/history` como `/api/shortcuts/next-set` resuelven el historial de un ejercicio por **nombre exacto** (insensible a mayúsculas) en TODA la cuenta, no por el id de la fila. Una fila `Exercise` nueva hereda automáticamente la continuidad de Smart Loading mientras el nombre coincida con usos anteriores. Esto NO es el matching difuso (`canonicalExerciseKey`) que usa el resto del proyecto — "Press Banca" y "Press de Banca con Barra" no calzarían. Mitigado en 2 capas: la IA elige de una lista CERRADA de candidatos (nunca texto libre), y el camino determinista usa siempre los mismos nombres literales del catálogo.
- **Catálogo del servidor** (`server/src/data/exerciseCatalog.js`): copia deliberada de `client/src/data/exercises.js` (mismo criterio de duplicación que Epley/plateau/rangos de reps), pero con **muscleGroup en ESPAÑOL** (`'Piernas'`, no `'legs'`) — el catálogo cliente usa ids en inglés, y el redondeo a 5kg para piernas compara contra el string `'Piernas'`; copiar el inglés habría dejado ese redondeo sin efecto para ejercicios de pierna generados por IA. `server/src/data/splitTemplates.js`: plantillas fijas por `daysPerWeek` (`<=3`→Full Body A/B, `4`→Upper/Lower A/B, `>=5`→Push/Pull/Legs) + `GOAL_PRESCRIPTION` (sets/reps/descanso por objetivo) — fallback 100% funcional sin IA.
- **Rotación de qué día toca:** `pickNextSplitDay(splitLabels, recentLabels)` en `server/src/logic.js` (pura, testeada) — round-robin sobre el último split entrenado. La cuota semanal ("¿ya se entrenó `daysPerWeek` veces en los últimos 7 días?") vive en `server/src/services/aiRoutineService.js` (`planToday`, también puro — recibe los datos ya cargados por `index.js`, no toca Prisma directo, mismo patrón que `exerciseAgent.js`/`backupService.js`).
- **Riesgo de crecimiento sin límite, mitigado:** un `RoutineDay` nuevo por cada día entrenado, para siempre, haría crecer sin cota el payload de `GET /api/routines`/`GET /api/routines/active`/`GET /api/routines/:id` (golpeados en casi cada carga de página). Para rutinas `source:'ai'`, estos 3 endpoints limitan `days` a los 7 más recientes (`daysIncludeFor()` en `index.js`) — "qué toca hoy" nunca depende de esto, pasa por su propio endpoint (`GET /api/ai-routine/today`), que consulta por `dayName` exacto. Mismo principio que la rutina-papelera del sistema (`getRecycleBinDay`): historial que también crece sin límite, mantenido fuera del camino caliente.
- **`GET /api/shortcuts/next-set` necesitó un branch explícito:** su resolución de "día de hoy" es por nombre de día de la semana — para una rutina IA (días nombrados con fecha ISO) esto nunca hacía match y devolvía "día de descanso" para siempre, en silencio. Ahora branchea en `routine.source === 'ai'` y llama a la misma `resolveOrGenerateAiRoutineDay()` que usa `GET /api/ai-routine/today` — una sola fuente de verdad para la PWA y el Atajo. El backfill vía `?date=` NO aplica a rutinas IA (se ignora a propósito): generar un día "del pasado" después de que ya exista uno más reciente rompería el orden que asume la rotación.
- **Capa de IA** (`server/src/services/aiRoutineAgent.js`, espejo de `exerciseAgent.js`): con `OPENAI_API_KEY`, el LLM elige entre una lista cerrada de candidatos (catálogo filtrado por equipo del perfil, unido a los ejercicios que el usuario ya entrenó antes — con `yaEntrenado: true` para preferir continuidad). Fallback determinista (`pickDeterministicExercises`) en cualquier falla (sin key, timeout, respuesta inválida).
- **Reshuffle** (`POST /api/ai-routine/reshuffle/:routineDayId`, solo para el día de HOY): cualquier ejercicio con una serie ya registrada hoy se preserva tal cual. **Bug real encontrado y corregido verificando esto:** la primera versión regeneraba TODOS los slots del split (incluyendo los ya cubiertos por ejercicios conservados), duplicando esos grupos musculares. Fix: `pickReplacementExercises(profile, exercisesToReplace, excludeNames)` en `splitTemplates.js` reemplaza puntualmente solo por el grupo muscular de lo removido, excluyendo TODOS los nombres del día (conservados + removidos) para no repetir. Determinista a propósito (no pasa por la IA) — es la pieza menos esencial de la feature.
- **UI:** cuestionario en `AiRoutineSetup.jsx` (ruta `/ai-routine/setup`), entrada desde una 4ª pestaña "IA" en `Import.jsx` (CTA simple, no un formulario inline — el cuestionario es demasiado distinto de las otras 3 pestañas de creación de rutina). `Dashboard.jsx` resuelve "hoy" vía `GET /api/ai-routine/today` (nunca recalculado en el cliente — regla explícita del proyecto de que el estado de fase/rutina se calcula siempre en el servidor) con un skeleton mientras carga. `Routines.jsx` (`RoutineCard`) reemplaza el acordeón de días (asume pocos, no aplica aquí) por una tarjeta resumen + "Entrenar hoy" + "Cambiar ejercicios de hoy".

## Utils de cliente (v2.7.1)
- `client/src/utils/dates.js` — día CDMX en el frontend (`mexicoCityDateStr`, etc.); usar al agrupar/mostrar logs, no `toLocaleDateString` del device a ciegas.
- `client/src/utils/muscleGroup.js` — `toSpanishMuscleGroup` / `MUSCLE_OPTIONS` (Piernas, no `legs`) para Smart Loading e Import/Settings/Goals.
- `client/src/utils/sessionPdf.js` — PDF de una sola sesión (Workout / EditSession / Settings historial).

## Autorregulación por serie + perf (v2.8.0)
Capa **intra-sesión** encima del Smart Loading entre sesiones (sin reemplazarlo).

- **S1 del ejercicio:** sigue siendo `computeWorkoutSuggestion` (historial de la sesión pasada, ventana de 10).
- **S2…Sn:** `suggestNextSetFromToday(completedToday, { lo, hi, increment, phase })` en `client/src/utils/smartLoading.js` y `server/src/logic.js` (paridad en `smartLoading.parity.test.js`). Mira **todas** las series completadas de hoy del ejercicio; **RIR obligatorio** en cada una (si falta alguna → `null`). **Sí puede bajar peso** (RIR 0 o reps bajo el rango → −1 incremento); fatiga acumulada mantiene; cómodo mantiene. No re-aplica el −10% de deload sobre series ya levantadas hoy.
- **UI (`Workout.jsx`):** al marcar ✓ sin RIR abre modal-pregunta ("¿Cuántas te quedaban en la recámara?" 0/1/2/3+). Chip chico `✨ peso×reps` en la siguiente serie + auto-relleno si la fila está vacía (no pisa input manual).
- **Atajo:** `GET /api/shortcuts/next-set` usa la misma función si ya hay series de hoy con RIR; si no, cae al Smart Loading inter-sesión (excluye el log parcial de hoy del ancla).
- **Plateau server:** `GET /api/stats/plateaus` → `{ plateaued: string[], plateauCount, window }`. Home ya calculaba `plateauCount`; Progress consume el endpoint (no `detectPlateau` cliente sobre history gordo).
- **Cache HTTP:** helper `setPrivateCache(res, seconds)` en GETs de lectura (home, routines, history, plateaus, overview, PRs).
- **Índices Prisma (declarados en `schema.prisma`):** `WorkoutLog[exerciseId,date]`, `SetLog[workoutLogId]`, `RoutineDay[routineId]`, `Routine[userId,isActive]`, etc.

## UI polish (v2.8.1)
Pase de auditoría UI: series-first en Workout, header contextual, 4-tab nav, tokens OLED unificados, a11y (zoom + targets + labels login), Perfil sin hardcode de “Creador”, accesos a Cuerpo desde Perfil/Progreso.

## Cero bugs / invariantes (v2.8.2)
Objetivo: **0 bugs en camino caliente** (registrar, sugerir, fechas, RIR, offline, Atajo).

- **Checklist:** `.agent/checklist-cero-bugs.md` — correr tests + smoke gym antes de merge.
- **`getTodayName`:** día de semana en CDMX (`dayOfWeekFromDateStr(mexicoCityDateStr(...))`), nunca `date.getDay()` del proceso UTC.
- **Filtros history `dateFrom`/`dateTo`:** `parseCdmxDateRangeQuery` (bounds CDMX), no `setHours` local del contenedor.
- **Validación única:** `sanitizeSets` / `sanitizeWorkoutLogBody` / `sanitizeShortcutLogSet` en `server/src/logic.js` (testeadas). RIR obligatorio en series con trabajo; Atajo exige RIR 0–4 crudo.
- **UI save:** Workout y EditSession bloquean guardar sin RIR en series con peso/reps.

## Creatina escalonada y Daily Check-in (v3.0.0)
- **Recordatorios Web Push en 3 etapas:** Evaluados cada 10 min en horario CDMX (`evaluateCreatineReminderStage` en `server/src/logic.js`):
  1. Hora base configurada (default 16:00 CDMX).
  2. +3 horas si no se ha registrado la dosis.
  3. 23:00 CDMX última llamada antes de dormir.
- **Hábitos diarios (`BodyLog`):** `creatineTaken`, `dietCompliant`, `zeroLiquidCalories`. Toggles en Dashboard (`PUT /api/body/checkin`) con actualización optimista. Marcar creatina desactiva las etapas restantes del día.
- **Endpoints agrupados (1 round-trip):** `GET /api/stats/home` (dashboard) y `GET /api/stats/progress-page` (progreso).
- **Importación de backup:** `POST /api/backup/import` con normalización automática de datos legacy (`normalizeBackupBodyLog`).
- **Nota sobre Cardio:** Los modelos `CardioSession` y `CardioSegment` permanecen en `schema.prisma`, pero la interfaz `/cardio` fue podada en la auditoría v3.0.0 (`964bb3f`) para mantener el camino caliente enfocado en fuerza, mesociclos y rendimiento móvil.

## Día de la semana explícito en rutinas manuales (v2.9.1)
`RoutineDay.weekday` (`Int?`, 0=Domingo..6=Sábado, `null`=sin programar) es la **única** fuente de verdad para "qué día de rutina toca hoy" en rutinas manuales — `dayName` es puramente decorativo (puede ser "Día 1", "Push", "Pierna A", lo que sea) y **nunca** se vuelve a parsear en lectura.

- **El bug que reemplaza:** antes se comparaba `normalizeDay(dayName)` (= `.slice(0,3)` sin acentos) contra el nombre del día de la semana. Fallaba en silencio para CUALQUIER rutina cuyos días no se llamaran literalmente "Lunes".."Domingo" — es decir, las 4 plantillas incorporadas (`client/src/data/routineTemplates.js`, "Push"/"Upper A"/"Full Body A"...), el botón "Agregar día" (genera "Día N") y el ejemplo de JSON que la propia app mostraba (`"dayName": "Push"`). Todas esas rutinas mostraban "día de descanso" TODOS los días, en Inicio, Rutinas y el Atajo de iOS (`GET /api/shortcuts/next-set`). Además producía falsos positivos: `"Dominadas y remo"` → `"dom"` = Domingo.
- **Resolver único, duplicado con paridad** (mismo patrón que Smart Loading/plateau — ver Gotcha de duplicación abajo): `findRoutineDayForWeekday(days, weekday)` y `scheduledRestWeekdays(days)` en `server/src/logic.js` **y** `client/src/utils/routineDays.js`, con `routineDays.parity.test.js` corriendo los mismos fixtures por ambas copias. `0` (Domingo) es un valor válido — comparar siempre `!= null`, nunca truthiness.
- **Inferencia SOLO en escritura:** `inferWeekdayFromName(dayName)` (server, tokenizado — nunca `.slice(0,3)` sobre el nombre completo) corre en `POST /api/routines/import` y `PUT /api/routines/:id` vía `resolveIncomingWeekday(day)`, para que un JSON pegado con `"dayName": "Lunes - Torso"` siga funcionando sin que el usuario asigne nada a mano. `validateRoutineDayWeekdays` rechaza (400) duplicados o valores fuera de rango antes de guardar. La lectura nunca mira `dayName`.
- **UI:** `client/src/components/ui/WeekdayPicker.jsx` — fila de 7 chips (Lunes→Domingo) en `EditRoutine.jsx` e `Import.jsx` (pestaña Manual). Tocar un chip ya tomado por otro día se lo quita a ese otro día (con toast) en vez de permitir el duplicado; tocar el propio chip lo limpia. `addDay` asigna `firstFreeWeekday()` automáticamente. `DAY_NAME_SUGGESTIONS` de `EditRoutine.jsx` ya no sugiere nombres de día de la semana (enseñaba el modelo mental equivocado) — solo splits.
- **Plantillas y descanso programado:** las 4 plantillas de `routineTemplates.js` ahora llevan `weekday` explícito, contiguo desde el lunes, y **todo weekday restante recibe un día `isRestDay: true` explícito** (nunca queda un hueco) — necesario porque `scheduledRestWeekdays` (que alimenta la racha/heatmap en los 4 endpoints `stats/*`) solo cuenta días de descanso con weekday asignado, no "cualquier día sin rutina".
- **⚠ Cualquier `select` de Prisma que traiga `RoutineDay`** debe incluir `weekday` explícitamente — a diferencia de un `include`, un `select` que lo omita hace que el resolver vea "nada es hoy / nada es descanso" en silencio, sin error. Los 3 sitios que ya lo necesitan: `daySelect` de `GET /api/stats/home` y los `select` de `overview`/`progress-page`.
- **Migración de datos existentes:** `server/backfill-routine-weekday.mjs` (dry-run por defecto, `--apply` para escribir, idempotente) — infiere por nombre si puede (rutinas viejas tipo "Lunes: Torso" quedan intactas), si no asigna posicional contiguo desde el lunes por `order`. Rutinas `source:'ai'` y la papelera del sistema se saltan enteras a propósito.

## Current Version: 4.x (`package.json` 4.0.0; historial hasta 4.2.2 en `.agent/changelog.md`)

## Conventions
- Spanish UI, Spanish commit messages preferred
- Commits follow: `feat:`, `fix:`, `refactor:` prefixes
- Exercise history and PRs are tied by exercise ID — never delete exercises with logs (use archive system)
- **Tests automatizados:** `npm run test:client` (Vitest) y `npm run test:server` (`node --test`) desde la raíz. Las 4 suites de Diario (`server/src/modules/diary/**/*.test.js`) no estaban en el script `test` del server: ver `.agent/checklist-cero-bugs.md`. Los runners `server/test/run-*-integration.mjs` crean su propio PostgreSQL desechable.

## Entrenador inteligente (plateau, mesociclos, descarga adaptativa)
- **Plateau (UI v2.8.0):** fuente de verdad en servidor — `detectPlateauForExercise` sobre las últimas 10 sesiones por nombre de ejercicio (`GET /api/stats/plateaus`, y `plateauCount` en home). La copia cliente `detectPlateau(sessions)` en `exerciseName.js` sigue existiendo para tests/paridad y scripts; Progress ya no la usa para pintar dots. Al cruzar con PRs, claves en **minúsculas** (`pr.exerciseName.toLowerCase()`), no `canonicalExerciseKey` (los PRs se guardan en lowercase, no con la normalización completa).
- **Mesociclos:** modelo `RoutineBlock` (opcional por rutina — sin bloques, todo se comporta igual que antes). El bloque activo es el de `startedAt` no-nulo más reciente (calculado en lectura vía `getActiveBlock()`, sin `isActive` guardado que mantener). `phase` es un string libre (`accumulation`/`intensification`/`deload`/`custom`), no un enum de Prisma. CRUD en `POST/PUT/DELETE /api/routines/:id/blocks` + `POST .../blocks/:blockId/start`. UI en `EditRoutine.jsx` (crear/editar, guardado inmediato por bloque, no con el botón "Guardar" general) y `RoutineDetail.jsx` (ver + botón "Iniciar siguiente bloque").
- **Descarga adaptativa:** `getRoutinePhaseStatus(routine)` en `server/src/logic.js` es la **única** fuente de verdad para "¿en qué fase está esta rutina ahora mismo?" — devuelve `{ isDeload, source, phase }`; prioridad fija: cualquier bloque activo manda (su `.phase` tal cual), si no hay ninguno cae a `Routine.adaptiveDeloadUntil` (ventana de 7 días activada por `maybeEvaluateAdaptiveDeload`, que corre 1x/día vía `setInterval`, mismo patrón que `checkReengagementReminders` — este mecanismo standalone SOLO conoce `'deload'`, no hay forma de "acumular/intensificar automáticamente" sin un bloque configurado). Trigger adaptativo: volumen semanal `<85%` del anterior **y** `>=3` ejercicios de la rutina en plateau simultáneo — ambas señales a la vez, ninguna sola (números de primera aproximación, sin validar contra uso real).
- **`phase` ajusta la sugerencia** (`computeWorkoutSuggestion`, definido una sola vez en `packages/shared/` y re-exportado por `client/src/utils/smartLoading.js` y `server/src/logic.js`; usada por `Workout.jsx` y `/api/shortcuts/next-set`. Tras cambiar shared, regenerar y correr `npm run check:generated`): `adjustRepRangeForPhase(lo, hi, phase)` reduce el rango a la mitad en `intensification` (más peso, menos reps) o sube el techo 50% en `accumulation` (más reps antes de subir peso) — **sin tocar `Exercise.targetReps` guardado**, solo el rango usado para ESA sugerencia. La referencia de trabajo es `pickWorkReference` (ignora singles de tope y drop sets; sube de peso solo si TODAS las series al peso de trabajo tocan el techo). `resolveWeightIncrement` usa 5kg en Piernas / 2.5kg en el resto, e infiere piernas por nombre si `muscleGroup` viene vacío. `deload` además reduce el peso final ~10% (constante fija) tras aplicar la doble progresión normal. `custom`/sin fase activa: sin cambios, comportamiento idéntico a antes de esta feature. Aviso visible siempre en `Workout.jsx` vía el objeto `PHASE_BANNER` (`features/workouts/phaseBanner.js`) (banner + badge recoloreado, nunca un ajuste silencioso) — ojo con las clases de Tailwind ahí: deben quedar completas y literales en el código (`'bg-[var(--primary)]/10'`), nunca construidas con interpolación de string, porque el compilador de Tailwind no genera clases que no puede ver como texto literal.
- **Código compartido vs. duplicado:** desde la Fase 5, Smart Loading, plateau, Epley y las fechas CDMX viven una sola vez en `packages/shared/` (`@nexlift/shared`) y se compilan a `client/src/generated/` y `server/src/generated/` (no editar esos archivos a mano). Sigue duplicado a propósito el resolver de días de rutina (`client/src/utils/routineDays.js` y `server/src/logic.js`), cubierto por `routineDays.parity.test.js`.
