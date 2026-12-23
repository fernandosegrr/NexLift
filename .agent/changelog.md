# NexLift — Changelog Histórico

> Historial completo de versiones, movido desde `context.md` (8 Jul 2026) para mantener el contexto principal en un tamaño legible de una sola pasada.
> Las reglas vivas del proyecto están en `.agent/context.md` — este archivo es solo historia.

### Sin publicar — división de la pantalla de entrenamiento
- `Workout.jsx` pasa de 2054 a 739 líneas; hooks y componentes en `client/src/features/workouts/`. Sin cambios de comportamiento.
- 17 pruebas nuevas del flujo: registrar serie, RIR, guardar y sesión parcial.

### Sin publicar — CI y dependencias
- CI en cada push y pull request, sin despliegue; incluye la entrega única del guardado sin señal.
- Dependencias vulnerables actualizadas sin `--force`. Quedan 4 avisos altos en la herramienta de Prisma, que solo corrige Prisma 8.
- `npm run check` vuelve a pasar; `npm run locks:sync` genera los lockfiles de `client/` y `server/`.

### Sin publicar — fotos privadas
**FIX — Las fotos corporales dejan de tener URL pública.**
- Subida `authenticated` y entrega con enlaces firmados de corta duración (`GET /api/photos/:kind/:id`).
- Se quita el respaldo a Catbox; sin Cloudinary la subida responde 503.
- `server/deploy/migrate-photos.mjs` migra las fotos existentes (simula por defecto). Las copias que ya estén en Catbox siguen siendo públicas.
- La referencia documentaba `photoBase64` en `POST /api/body/log`; el código lee `photo`.

### Sin publicar — guardado sin señal
**FIX — Lo guardado sin conexión llega al servidor, una sola vez y con su fecha.**
- Antes el reintento solo consultaba y dejaba el registro bloqueado.
- Nueva ruta `POST /api/workouts/sync`, idempotente, sin migración.
- Los registros atorados en teléfonos se conservan; los que nunca salieron se envían solos y los dudosos con un botón.
- El formulario muestra lo que aún está en cola.

### Auditoría (22 Diciembre 2026) — documentación alineada con el código
Contradicciones encontradas entre la documentación y el código de `19cfc6e`; en todas manda el código:
- `context.md` ordenaba `prisma db push` y decía que no había migraciones ni `packages/shared`. Hay 7 migraciones y `@nexlift/shared`.
- `database-schema.md` hablaba de 17 modelos; hay 27.
- `CLAUDE.md` decía que el release arranca "sin DDL": `release-http.mjs` aplica la migración del catálogo si falta.
- `CLAUDE.md` listaba `DATABASE_URL` como variable de producción; el release usa `NEXLIFT_RELEASE_DATABASE_URL` y otras obligatorias.
- `CLAUDE.md` decía que Smart Loading se duplica en cliente y servidor; vive una vez en `packages/shared`.
- `context.md` describía un reintento offline que convierte a `PUT`; el código solo consultaba y bloqueaba.
- `context.md` decía que las fotos son "autenticadas"; `photos.js` las subía públicas (se corrige en la fase de fotos).

### v4.2.2 (7 Diciembre 2026) - **Current**
**FEAT/FIX (`19cfc6e`) — Auditoría integral de Diario, recomendaciones de entrenamiento, constancia 365 días y estadísticas.**

*   **Constancia y calendario CDMX (`Dashboard.jsx`, `Progress.jsx`, `server/src/modules/training/routes.js`):**
    - Corrige el modal de **Constancia 365 días** y el cálculo de racha real en día civil `America/Mexico_City`.
    - Alinea consultas Prisma en `/api/stats/home` y `/api/stats/*` (`CardioSession.activity`, `DiaryEntry` / `DiaryPreferences`).
*   **Diario y motor energético (`energyEngine.js`, `activity.js`, `products.js`, `diary/routes.js`, `CalorieWizard.jsx`, `DiarySheet.jsx`, `MealReview.jsx`, `NutritionTrends.jsx`, `energyHelpers.ts`):**
    - Añade soporte de **TDEE adaptativo (EWMA)**, refinamiento del perfil juvenil/DRI, manejo de `100ml` en `_100g` de Open Food Facts, inclinación en caminadora y ajustes de escáner/fotos/registro rápido.
    - Refina la clasificación biomecánica (ej. Press francés como aislamiento).
*   **Entrenamiento, Smart Loading y seguridad de recarga (`Workout.jsx`, `SetCard.tsx`, `useRestTimer.ts`, `hypertrophyLoading.ts`, `EditSession.jsx`, `EditRoutine.jsx`, `BodyTracking.jsx`, `NewGoal.jsx`, `api.js`, `offlineQueue.js`):**
    - Refina motor V2 de hipertrofia (`@nexlift/shared/src/domain/training/hypertrophyLoading.ts` y artefactos generados en `client/src/generated/` y `server/src/generated/`).
    - Mejora seguridad al recargar `Workout.jsx`, manejo de temporizador de descanso, cola offline y reportes de errores/toasts.
    - Añade `server/src/modules/exercises/routes.js` (configuración de músculo y carga por ejercicio).
*   **Auditoría de seguridad y pruebas (`scripts/audit-backend.mjs`, `server/audit/security/API-MATRIX.md`, `api-inventory.json`, `scripts/fixtures/phase9/security-statements.json`):**
    - Actualiza el inventario/matriz de seguridad de la API y pruebas (`hypertrophyLoading.test.js`, `energyEngine.test.js`, `smart-loading.test.mjs`).

### v4.2.1 (2 Diciembre 2026)
**FIX — Pulido móvil iOS PWA, comida por hora en Diario, Liquid Glass inmediato en calendario y recalibración del gasto calórico de entrenamiento.**

*   **FIX — Franja negra inferior en PWA iOS (`index.html`, `index.css`, `shell.css`, `Layout.jsx`):**
    - `.app-shell` pasa a `position: fixed; inset: 0;` con override `height: 100lvh` en modo `standalone` (`@media (display-mode: standalone)` + `data-standalone="true"`), eliminando el recorte de ~62pt causado por `100dvh` con `black-translucent` + `viewport-fit=cover`.
    - `.app-nav` anclada dentro de `.app-shell` con `--nav-bottom: max(12px, calc(env(safe-area-inset-bottom, 0px) - 6px))` y recuperación automática de `window.scrollTo(0, 0)` al cerrar el teclado o reanudar la app.
*   **FIX — Comida por defecto según hora del día (`energyHelpers.ts`, `Diary.jsx`, `DiarySheet.jsx`):**
    - El botón flotante `+ Registrar` usa `defaultMealForTime()` en horario de Ciudad de México (`05:00–11:59` Desayuno, `12:00–17:59` Comida, `18:00–04:59` Cena) en lugar de fijar siempre Desayuno.
    - Nuevo selector rápido de 4 pastillas (`Desayuno` · `Comida` · `Cena` · `Colaciones`) en la pantalla inicial de `Registrar`, propagando la comida seleccionada a cámara, galería, catálogo, código de barras y dictado.
*   **FIX — Calendario pegajoso con Liquid Glass inmediato (`Diary.jsx`, `diary.css`, `shell.css`):**
    - Movido el `padding-top` del contenedor con scroll (`.app-main`) al wrapper interno (`.app-content`) en Diario y Entreno para eliminar el doble `safe-area-inset-top` en `position: sticky`.
    - Estado `stuck` geométrico (`cardRect.top < calRect.bottom`) activa `.diary-calendar-glass` al primer píxel de scroll y elimina el fondo negro opaco `var(--bg-dark)`.
*   **FIX — Recalibración biomecánica de calorías por entrenamiento (`energyEngine.js`, `activity.js`, `ActivitySection.jsx`, `energyProvider.js`):**
    - Recalibrado contra calorimetría indirecta (Scott 2011, Robergs 2007, Benito 2016, Compendium 2024): trabajo mecánico concéntrico+excéntrico, vía anaeróbica, recuperación FC/VO2 entre series escalada por RIR, series de aproximación y EPOC.
    - Corrección de `pull[\s-]?over` como compuesto de torso y detección automática de ejercicios unilaterales (`bayesian`, `unilateral`, `búlgara`, `zancada`, etc.) cuando se registran reps por lado.
    - Los guardados previos biomecánicos obsoletos ya no sobrescriben el cálculo actualizado y muestran botón rápido `Actualizar a X kcal`.

### v4.2.0 (2 Diciembre 2026)
**FEATURE — Diario inteligente: cuestionario animado de calorías con IA, investigación de gasto por repetición según peso y registro de caminatas (km + min).**

*   **FEATURE — Cuestionario animado de estimación calórica (`CalorieWizard.jsx` + `wizard.css`):**
    - Detección automática al volver a entrar a `/diary` para usuarios con historial previo de alimentos y sin meta configurada (con opción de cerrar sin bloquear y CTA persistente en Resumen y Preferencias).
    - Prellenado inteligente desde la cuenta: último peso y % grasa de `BodyLog`, estatura inferida por IMC, edad de `User.birthDate` y días/semana de la rutina activa.
    - Motor fisiológico (`server/src/modules/diary/energyEngine.js`) con Mifflin-St Jeor, Katch-McArdle y NASEM DRI 2023 para adultos (19+) y adolescentes (14–18 años, con tope seguro de déficit y pisos metabólicos), más capa IA opcional (`energyProvider.js`, OpenAI JSON Schema con clamping de seguridad y fallback determinista).
    - Persistencia cero-migración en `DiaryPreferences.energyProfile` (JSONB), 100% retrocompatible con backup v9 y preflight v4.
*   **FEATURE — Balance dinámico en Resumen del Diario:**
    - Indicador inmediato de estado (`Te quedan X kcal` / `En tu meta diaria` / `Te pasaste por X kcal`), barra de progreso por color y desglose `Meta base + Actividad hoy = Meta de hoy` (sin doble conteo respecto a días de descanso).
*   **FEATURE — Investigación de calorías por repetición en entrenamiento (`WorkoutBurnSheet`):**
    - Clasificación biomecánica en 4 niveles (compuesto pierna, compuesto torso, máquina tren inferior, aislamiento) usando trabajo mecánico (peso + fracción corporal + ROM), tiempo bajo tensión, intensidad (`10 - RIR`) y recuperación/EPOC para calcular `kcal/rep` y total por ejercicio desde `WorkoutLog` + `SetLog`.
    - Botón **Analizar con IA** (`POST /api/diary/:date/activity/workout-research`), edición manual de kcal y aplicación en 1 toque al presupuesto diario (`PUT /api/diary/:date/activity/strength-burn`, persistido en `CardioSession` `activity: 'strength_burn'` excluido del conteo de sesiones en tendencias).
*   **FEATURE — Registro de caminatas en Pasos (`WalkStepsSheet` + `energyHelpers.ts` en TypeScript):**
    - Permite registrar distancia (`km` o `m`) y duración (ej. *1 km en 15 min*) con vista previa en vivo de velocidad, ritmo, pasos estimados y calorías ACSM (`POST /api/diary/:date/activity/walk` y `DELETE /api/diary/:date/activity/cardio/:id`), sumando a `DiaryDay.steps` y al gasto activo del día.
    - Nuevo módulo TypeScript tipado `client/src/features/diary/energyHelpers.ts` siguiendo la migración gradual JS → TS.

### v3.0.0 (17 Octubre 2026)
**MAJOR RELEASE — Creatina escalonada, Daily Check-in de hábitos, endpoints agrupados de ultra-bajo roundtrip, importación web de backups y auditoría camino caliente.**

*   **FEATURE — Recordatorios escalonados de Creatina (Web Push CDMX):**
    - Configurable en Configuración → Cuenta (toggle + hora personalizada, default 16:00 CDMX).
    - 3 etapas evaluadas cada 10 min en background (`checkCreatineReminders` con `evaluateCreatineReminderStage` de `logic.js`):
      - Etapa 1 (hora base, ej. 16:00): *"⚡ Hora de tu creatina (5g). Márcala en NexLift."*
      - Etapa 2 (+3 horas): *"⏳ Pasaron 3 horas y aún no registras tu creatina de hoy."*
      - Etapa 3 (23:00 CDMX): *"🚨 Última llamada (11 PM): No te vayas a dormir sin tomar tus 5g de creatina."*
    - Endpoints: `PUT /api/push/creatine-reminder` (configura), `POST /api/push/test-creatine` (prueba inmediata).
    - Persiste en `User`: `creatineReminderEnabled`, `creatineReminderTime`, `lastCreatineReminderDate`, `lastCreatineReminderStage`.
*   **FEATURE — Daily Check-in (Hábitos de Adherencia en Dashboard & BodyLog):**
    - Tres toggles interactivos con actualización optimista en el Dashboard:
      1. Creatina tomada hoy (5g) — al marcarla anula las etapas push pendientes del día.
      2. Dieta cumplida (déficit calórico respetado).
      3. Cero calorías líquidas (cero refrescos azucarados / jugos).
    - Persistidos en `BodyLog` (`creatineTaken`, `dietCompliant`, `zeroLiquidCalories`).
    - Endpoints dedicados: `GET /api/body/checkin` y `PUT /api/body/checkin`.
*   **PERF — Endpoints Agrupados (1 solo round-trip por vista):**
    - `GET /api/stats/home`: unifica en un solo request KPIs del dashboard, consistencia CDMX, rutina activa (con días y ejercicios), PRs del mes, conteo de plateaus y check-in del día.
    - `GET /api/stats/progress-page`: unifica en un solo request KPIs de progreso, consistencia anual, PRs con clasificación de fuerza y distribución muscular, eliminando 5 llamadas HTTP paralelas y la descarga de 120 sesiones de historial.
    - `GET /api/stats/plateaus`: cálculo centralizado en PostgreSQL de ejercicios estancados sobre ventana de 10 sesiones.
*   **FEATURE — Importación web de backup JSON:**
    - Nuevo endpoint `POST /api/backup/import` con normalización automática de datos legacy (`normalizeBackupBodyLog`), permitiendo restaurar el historial completo directamente desde la interfaz de Configuración.
*   **AUDITORÍA & LIMPIEZA DE CÓDIGO (Cero Bugs):**
    - Poda de código muerto: eliminación de `Cardio.jsx` y `AchievementsStrip.jsx` para aligerar el bundle de la app y enfocar el camino caliente en fuerza, mesociclos y adherencia diaria.
    - Service Worker actualizado a `v3.0.0-creatine-push` con gestión de cache y soporte de tags push específicos.
    - `Dockerfile` con `npx prisma db push --skip-generate` automático en cada inicio del contenedor.
    - 180 tests automatizados en verde (104 backend en `logic.test.js` + `aiRoutineService.test.js`, 76 frontend en Vitest).

### v2.9.1 (25 Julio 2026)
**FIX CRÍTICO — día de la semana explícito en rutinas manuales.** Reportado en producción: la rutina activa mostraba "día de descanso" en cualquier día de la semana.

*   **Causa:** "qué toca hoy" comparaba `dayName` contra el nombre del día de semana normalizado a 3 letras (`normalizeDay`). Fallaba en silencio para cualquier rutina no nombrada literalmente "Lunes".."Domingo" — las 4 plantillas incorporadas, "Agregar día" (genera "Día N") y el propio ejemplo de JSON de la app. Falsos positivos también: `"Dominadas y remo"` → "dom" = Domingo.
*   **Fix:** `RoutineDay.weekday` (`Int?`, 0=Domingo..6=Sábado) explícito y asignado por el usuario (`WeekdayPicker.jsx`, 7 chips) — `dayName` pasa a ser decorativo. Resolver único (`findRoutineDayForWeekday`/`scheduledRestWeekdays`) duplicado con paridad en `server/src/logic.js` y `client/src/utils/routineDays.js`. Inferencia por nombre (`inferWeekdayFromName`, tokenizado) SOLO en escritura (import/PUT), nunca en lectura.
*   **Alcance del fix:** Dashboard, Rutinas, Detalle de rutina, editor (`EditRoutine`/`Import`), Atajo de iOS (`/api/shortcuts/next-set`), y los 4 endpoints que alimentan racha/heatmap (`stats/home|overview|consistency|progress-page`) — sus días de descanso programados vuelven a contar.
*   **Plantillas:** las 4 ahora llevan `weekday` contiguo desde el lunes + un día `isRestDay` explícito en cada weekday restante (nunca dejan hueco).
*   **Migración:** `server/backfill-routine-weekday.mjs` (dry-run/`--apply`) corrido contra producción — 27 días asignados en 4 rutinas, 0 sin poder asignar.
*   **Tests:** server 93 (+22), client 75 (+12, incluye `routineDays.parity.test.js`). Ver Gotcha #14 en `context.md`.

### v2.9.0 (14 Julio 2026)
**FEATURE — Cardio por tramos** (sección propia, no un ejercicio de pesas).

*   Modelos `CardioSession` + `CardioSegment` (activity, min, inclinación, velocidad opcional).
*   API `GET/POST /api/cardio`, `PUT/DELETE /api/cardio/:id`.
*   UI `/cardio`: armar tramos (default 10@12 → 5@3 → 10@12), historial, minutos de la semana.
*   Racha/heatmap incluyen días con cardio. Smart Loading / volumen kg sin tocar.
*   Entradas: Dashboard, Progreso, Perfil. Backup incluye `cardioSessions`.

### v2.8.2 (14 Julio 2026)
Objetivo **0 bugs en camino caliente** (fechas, RIR, validación, tests, checklist).

*   **FIX CRÍTICO — `getTodayName`:** usaba `date.getDay()` (zona del contenedor UTC). Tras las 18:00 CDMX el Atajo/`next-set` podía resolver el **día de la semana equivocado**. Ahora = `dayOfWeekFromDateStr(mexicoCityDateStr(...))`. Tests de ventana gym 18–23:59 CDMX.
*   **FIX — history dateFrom/dateTo:** `setHours(23,59,59)` local del server → `parseCdmxDateRangeQuery` con bounds CDMX.
*   **Validación única testeada:** `sanitizeSets` / `sanitizeWorkoutLogBody` / `sanitizeShortcutLogSet` en `logic.js`. RIR obligatorio en series con trabajo; Atajo exige RIR 0–4 crudo y convierte a 10-RIR.
*   **UI:** Workout + EditSession bloquean guardar sin RIR; EditSession con botones RIR.
*   **Tests:** server 71, client 57 (dates CDMX, offline anti-notify, sanitize, intra). Checklist `.agent/checklist-cero-bugs.md`.

### v2.8.1 (14 Julio 2026)
Pase de auditoría UI (todo el paquete de mejoras de producto visual/a11y).

*   **Workout series-first:** coach/sugerencia/calentamiento en `<details>` debajo; note del ejercicio como callout 💡; timer con safe-area sobre bottom nav; RIR con targets ≥40px y highlight si falta.
*   **Layout:** header de logo oculto en `/workout/*`; nav 4 tabs (Cuerpo en Perfil/Progreso); touch targets ≥44–52px.
*   **Tokens OLED:** `#0a0a0a` / `#141414`; preferir `var(--primary)`; viewport permite zoom.
*   **Auth/Perfil/Progress:** Login con focus primary + targets; Perfil sin hardcode “Creador”; accesos Cuerpo/Config; Progress tabs scrollables + link Cuerpo.
*   **Build OK**, tests 52 client en verde.

### v2.8.0 (14 Julio 2026)
Origen: tras el resumen post-sesión / saltar ejercicio (v2.7.x), el usuario pidió (1) el resto de la pista de **velocidad** (no backups) y (2) un coach que sugiera **por serie**, recalculando con lo de hoy y RIR obligatorio, pudiendo bajar peso.

*   **FEATURE — Autorregulación intra-sesión:** `suggestNextSetFromToday` (cliente `smartLoading.js` + server `logic.js`, tests de paridad). Entrada = todas las series completadas **hoy** con RIR; salida = peso/reps de la siguiente. RIR 0 o reps bajo el rango → **baja 1 incremento**; fatiga acumulada → mantiene; cómodo → mantiene. S1 sigue siendo el Smart Loading entre sesiones (`computeWorkoutSuggestion`).
*   **UI — RIR como pregunta + chip chico:** al marcar ✓ sin RIR, modal "¿Cuántas te quedaban en la recámara?" (0 al fallo / 1 / 2 / 3+). Chip `✨ kg×reps` en la serie siguiente; auto-relleno solo si la fila está vacía. Atajo `next-set` reutiliza la misma lógica si ya hay series de hoy con RIR.
*   **PERF — Ventana de 10 sesiones:** constante `HISTORY_SESSIONS_WINDOW = 10` en history por ejercicio, next-set y agrupación de plateau. Progress history 120 (gráficas/PDF), no 200+ solo para dots de plateau.
*   **PERF — Plateau server-side:** `GET /api/stats/plateaus` (`plateaued[]` en minúsculas, `plateauCount`). Progress y home dejan de depender de bajar todo el history para estancamiento.
*   **PERF — Cache HTTP + índices:** `setPrivateCache` en GETs de lectura; índices Prisma `WorkoutLog[exerciseId,date]`, `SetLog[workoutLogId]`, `RoutineDay[routineId]`, `Routine[userId,isActive]`, etc. (`prisma db push`).
*   **Verificado:** `npm test` client (52) + server (60) en verde; schema sincronizado con la DB remota.

### v2.7.1 (13 Julio 2026)
Origen: auditoría de producto sección por sección (lógica de entrenamiento + UI, menos foco en seguridad), con la cuenta real: Sugerencias → Workout → Dashboard → Rutinas → Import/EditRoutine → Progress → PDF → Goals + PDF de sesión → Body → Perfil/Configuración. Cada bloque se revisó y se corrigió al cerrarlo.

*   **FIX CRÍTICO — Smart Loading (cliente + servidor, con paridad):** la referencia de trabajo anclaba mal (tope/mínimos vs serie de trabajo real). `pickWorkReference` / lógica alineada en `client/src/utils/smartLoading.js` y `server/src/logic.js`: ancla a la serie de trabajo más fuerte (1RM estimado), usa las **mejores** reps a ese peso (todas las series top), incremento piernas solo si `muscleGroup === 'Piernas'` (vacío/`legs` ya no se confunde), deload ~0.9 tras la doble progresión. Tests de paridad ampliados.
*   **FIX — Fechas en el cliente (mismo patrón CDMX que el server):** nuevo `client/src/utils/dates.js` (`mexicoCityDateStr`, `mexicoCityDayOfWeek`, `mexicoCityTodayName`, `mexicoCityLastNDays`). Historial de Settings, Body, ExportReport y dashboards dejan de agrupar con `toLocaleDateString` del device / `toISOString` UTC que fallan de noche o en otra zona.
*   **FIX — Grupos musculares en español canónico:** nuevo `client/src/utils/muscleGroup.js` (`toSpanishMuscleGroup`, `MUSCLE_OPTIONS` compartidas). Import, EditRoutine, Progress, Goals, Settings y `MuscleIcon` normalizan `legs`→`Piernas` etc. para no romper el +5 kg de piernas ni buckets de UI.
*   **FEATURE — PDF de una sesión:** `client/src/utils/sessionPdf.js` + puntos de entrada en Workout (ejercicio completado), EditSession y Settings → Historial (además del PDF de periodo en ExportReport). Filtros de periodo del PDF revisados para no perder días por zona.
*   **FIX — Racha / health / stats:** streak y ventanas de "hoy" consolidadas con helpers CDMX; `GET /api/health` no filtra por usernames hardcodeados de forma confusa; overview/consistency ya paralelos desde v2.6.1, sin regresión.
*   **UI/UX por sección (resumen):**
    - **Workout:** sugerencia, banner de fase, calentamiento, chip de objetivo, timer, sesiones parciales — alineados con la lógica corregida.
    - **Dashboard / Routines / Import / EditRoutine:** estados vacíos, rutina IA, activación, edición de bloques y músculos.
    - **Progress / Goals:** plateau con clave canónica, orden/confirmaciones de goals, aterrizaje de tabs, `goalPlanner` reusado.
    - **Body:** validación, fotos, deltas con color (bajar peso/grasa = bueno; subir músculo = bueno), fechas CDMX.
    - **Perfil / Settings:** avatar (validación tamaño/tipo, reset input), chips teléfono/cumpleaños, "Mediciones"; perfil con validación server-side; músculos con Antebrazos + normalización; historial con filtros Aplicar/Limpiar, load-more coherente, RIR visible, modal borrar con `relative`; export JSON v2.7.0+ fecha CDMX; push/tabs a11y; errores API en español.
*   **API:** mensajes de error ES en updateProfile/avatar/muscle/deleteSession; `PUT /auth/profile` valida nombre, permite limpiar teléfono/fecha, birthDate anclado a mediodía UTC.
*   **Verificado:** `npm test` cliente (48) + server en verde en el flujo de la pasada; build de producción OK.

### v2.7.0 (9 Julio 2026)
Origen: backlog de 13 ideas de producto generado leyendo el código real (no lluvia de ideas genérica), del cual el usuario eligió 3 para construir en esta pasada: calculadora de porcentajes, objetivo visible en el entrenamiento, y una idea discutida en conversación (rutina diaria asistida por IA). Se armó un plan detallado (UI + mecánica, con exploración de código propia) antes de tocar código, aprobado explícitamente antes de implementar.

*   **FEATURE — Calculadora de calentamiento:** panel `<details>` en `Workout.jsx` con rampa 40/60/80% del peso base + tabla libre "peso @ X%", reusando `estimate1RM`/`roundWeight` ya existentes. 100% informativo, cero cambios de schema.
*   **FEATURE — Objetivo visible en el entrenamiento:** chip "Objetivo: Xkg × Y — semana Z" en `Workout.jsx` cuando el ejercicio actual coincide con un `Goal` activo no alcanzado, sin fusionarse con Smart Loading. Requirió extraer la lógica de periodización de `GoalCard.jsx` (antes inline) a `client/src/utils/goalPlanner.js` (`generatePeriodizedPlan`, `computeGoalPrediction`, `computeGoalProgress`, `filterVisibleWeeks`, `getCurrentGoalTarget`) — `GoalCard.jsx` refactorizado para usarlas, comportamiento idéntico verificado en vivo.
*   **FEATURE — Rutina diaria con IA:** cuestionario corto (`AiRoutineSetup.jsx`, nuevo modelo `TrainingProfile`) y la app decide qué entrenar cada día — el peso/reps sigue siendo 100% Smart Loading. Mismo patrón que `exerciseAgent.js`: IA opcional (`server/src/services/aiRoutineAgent.js`, gated en `OPENAI_API_KEY`) con fallback 100% determinista (`server/src/data/splitTemplates.js` + `exerciseCatalog.js`). Nuevos endpoints `POST /api/ai-routine/setup`, `GET /api/ai-routine/today`, `POST /api/ai-routine/reshuffle/:routineDayId`. `Routine.source`/`RoutineDay.splitLabel` nuevos (no rompen rutinas existentes). Ver Gotchas #12/#13 en `context.md` para el detalle técnico completo (continuidad de historial por nombre exacto, mitigación de crecimiento sin límite, fix del Atajo de iOS, bug de duplicación en el reshuffle).
*   **3 hallazgos/bugs reales encontrados y corregidos durante la construcción (no en teoría):** (1) `groupHistoryByExercise()` habría devuelto un Map vacío en silencio si se hubiera reusado tal cual para el chip de Objetivo — el endpoint de historial por ejercicio no incluye la relación `exercise` que esa función necesita; resuelto derivando el shape localmente. (2) El catálogo servidor de ejercicios debía usar `muscleGroup` en español, no heredar los ids en inglés del catálogo cliente, o el redondeo a 5kg de piernas quedaría sin efecto para ejercicios generados por IA. (3) El reshuffle ("cambia los ejercicios de hoy") duplicaba ejercicios la primera vez que se probó — regeneraba TODOS los slots del split en vez de solo los removidos; corregido antes de darlo por bueno.
*   **Verificado en vivo end-to-end** con usuarios y rutinas 100% sintéticos (borrados después de cada prueba): las 3 features probadas en el navegador con `preview_*` — matemática de la calculadora confirmada a mano, chip de objetivo con valores exactos esperados, flujo completo del cuestionario IA hasta `/workout/:dayId`, Dashboard y Routines con la rama IA renderizando correctamente, Atajo de iOS funcionando contra una rutina IA activa, y reshuffle preservando series ya registradas sin duplicar grupos musculares tras el fix. 52 tests automatizados en verde (`server/src/logic.test.js` + nuevo `aiRoutineService.test.js`, 6 tests nuevos para la rotación/cuota del split).

### v2.6.2 (9 Julio 2026)
Origen: P5 de `.agent/plan-mejoras-app.md` (opcional, marcada como "requiere semanas de datos") — los umbrales del entrenador inteligente (declive <85%, ≥3 plateaus, ±50% de rango, -10% en descarga) siguen siendo "primera aproximación, sin validar contra uso real" desde v2.4.0. Esta fase instala la recolección; no valida ni cambia nada todavía.

*   **FEATURE — Instrumentación de calibración:** nuevo modelo `SuggestionLog` (`exerciseId`, `date`, `suggestedWeight`, `suggestedReps`, `phase`, `source`). Se escribe una fila fire-and-forget cada vez que `GET /api/shortcuts/next-set` calcula una sugerencia (`source: 'shortcut'`) y cada vez que el usuario toca la insignia "SUGERIDO" en `Workout.jsx` (`source: 'client'`, vía nuevo `POST /api/suggestions/log`). Ninguna de las dos escrituras puede bloquear ni tumbar el flujo real si falla.
*   **FEATURE — Script de análisis `server/analyze-suggestions.mjs`:** solo lectura, sin dependencias nuevas. Para cada sugerencia registrada, busca el `WorkoutLog` real del mismo ejercicio en el mismo día calendario CDMX (usando los helpers de `server/src/logic.js`, no una fecha de cliente) y compara contra la serie de trabajo real, agrupando por ejercicio+fase: cuántas sugerencias, cuántas con dato real, cuántas se siguieron al pie de la letra, delta promedio de peso, RIR promedio real.
*   **Verificado en vivo** con datos sintéticos (usuario/rutina/ejercicio de prueba, borrados después): una sugerencia del Atajo + una aplicada en la UI + un `WorkoutLog` real guardado ese mismo día con el peso/reps exactos sugeridos → el script reporta correctamente 2/2 "siguió la sugerencia", delta de peso +0.0kg.
*   **Explícitamente NO se tocó ninguna constante** de `adjustRepRangeForPhase` ni de la descarga adaptativa — eso queda como decisión del usuario, con este reporte en la mano, después de semanas de datos reales.

### v2.6.1 (9 Julio 2026)
Origen: P4 de `.agent/plan-mejoras-app.md` — "medir primero, optimizar después", con la instrucción explícita de aplicar solo fixes de bajo riesgo y reportar números antes/después.

*   **MEDICIÓN (solo lectura, contra la cuenta real de fernando.segrr — 281 WorkoutLogs, 794 SetLogs):** `getWorkoutHistory(500)` (Dashboard/Progress) pesa 246.7KB para 281 items — bajo el umbral de 500KB del plan, pero sin límite de crecimiento a futuro. `GET /api/routines`: 20.4KB. Los tiempos absolutos (~500-994ms) están inflados por la latencia dev-machine→VPS remoto — no representativos de prod (mismo VPS ahí), pero la comparación relativa antes/después de un fix sí es válida.
*   **FIX (bajo riesgo, mecánico, cero cambio de comportamiento) — paralelización de queries independientes:** `GET /api/stats/overview` (7 queries) y `GET /api/stats/consistency` (3 queries) corrían en `await` secuencial pese a no depender entre sí — cambiadas a `Promise.all`. Medido contra datos reales: **994ms → 522ms (~47% menos)** en `/api/stats/overview`. Verificado con datos sintéticos que streak, `weeklyVolume` y días de descanso automáticos siguen calculando igual.
*   **AUDITORÍA (sin cambios de código):** build de producción confirma que el code-splitting sigue efectivo — recharts/jsPDF/html2canvas quedan en chunks separados, cargados solo al visitar Progress/ExportReport. Chunk inicial: 292.92KB raw / 91.69KB gzip (línea base v2.0.0: ~272KB raw — crecimiento ~8% razonable tras varias features). Lighthouse contra el build de producción (página de login, sin sesión): Performance 83 móvil / 100 desktop, Best Practices 100, SEO 92, Accessibility 68 (la categoría "PWA" ya no existe en Lighthouse stock desde v9+).
*   **Encontrado pero NO corregido (fuera de alcance, documentado para después):** accesibilidad (botones sin `aria-label`, viewport bloquea pinch-zoom, touch targets pequeños — cambiar el viewport es una decisión de producto, no solo técnica) y un N+1 en `DELETE /api/routines/:id` (endpoint raro/de bajo tráfico, no uno de los "calientes" que pedía el plan).

### v2.6.0 (9 Julio 2026)
Origen: P3 de `.agent/plan-mejoras-app.md` — la fase más delicada del plan según su propia documentación. La PWA cachea assets pero registrar series sin señal fallaba, y los gyms (sótanos) son exactamente donde hay mala cobertura.

*   **FEATURE — Registro offline con cola de sincronización:** alcance acotado a `POST /api/workouts/log`, `PUT /api/workouts/:logId`, `POST /api/workouts/log-rest` (nada de fotos/goals/rutinas). Nuevo `client/src/services/offlineQueue.js` (storage puro en `localStorage`, expiración 48h, pub/sub) + cambios en `client/src/services/api.js`: `safeFetch` ahora marca `err.isNetworkError` para distinguir un fallo de red real de un 4xx/5xx; `logWorkout`/`updateWorkoutSession`/`logRestDay` encolan en ese caso y devuelven `{ queued: true }` en vez de perder el registro. `Workout.jsx` muestra un badge "Guardado local — pendiente de sincronizar" en el ejercicio afectado (sin bloquear el avance al siguiente); `Dashboard.jsx`/`EditSession.jsx` ajustados para no revertir su UI optimista ni fingir un guardado exitoso cuando el resultado viene encolado. `replayOfflineQueue()` corre al abrir la app y en el evento `online`.
*   **FIX (anti-duplicados) — nuevo endpoint `GET /api/workouts/today-log`:** antes de reintentar un `logWorkout` encolado (el POST original pudo haber llegado aunque la respuesta se perdiera), se revisa si ya existe un log de hoy para convertir a `PUT` en vez de crear uno nuevo.
*   **2 bugs reales encontrados y corregidos verificando esto en el navegador (no en teoría):**
    - **Stack overflow confirmado en vivo:** `getQueue()` notificaba a los suscriptores en cada simple lectura (para persistir la poda de expirados) — el badge de `Workout.jsx` se suscribe con un callback que vuelve a leer la cola, formando un ciclo infinito hasta reventar el stack. Fix: la poda ahora se persiste silenciosa; solo mutaciones reales notifican. Test de regresión agregado.
    - **Mismo patrón de bug de zona horaria que este proyecto ya resolvió 3 veces:** la primera versión de la reconciliación anti-duplicados mandaba una fecha calculada en el navegador contra el endpoint genérico de historial (que filtra con UTC ingenuo) — fallaba justo en la ventana de 6pm-medianoche CDMX (horario de gym) y creaba un `WorkoutLog` duplicado. Reproducido en vivo con un log real a las 20:49 CDMX. Fix: el nuevo endpoint dedicado calcula "hoy" con los helpers CDMX del servidor; el cliente ya no manda ninguna fecha.
*   **Verificado en vivo end-to-end** con un usuario y ejercicios 100% sintéticos (borrados después de cada prueba): offline real (servidor detenido, luego fetch interceptado por endpoint específico) → guardar → badge visible → recargar la página → sigue pendiente → volver "online" → sincroniza solo, exactamente 1 `WorkoutLog` correcto. Escenario "respuesta perdida" (log ya existente en el server + item encolado para el mismo ejercicio) → el replay hace `PUT` y NO duplica. Item con datos inválidos (peso negativo, rechazado por el server) → se descarta de la cola sin reintentar infinito y sin crear datos corruptos.

### v2.5.1 (9 Julio 2026)
Origen: P2 de `.agent/plan-mejoras-app.md` — `scheduleRestReminder` vivía solo en memoria (`setTimeout`+`Map`), así que cualquier redeploy/reinicio del contenedor a mitad de un descanso perdía el push en silencio; con deploys frecuentes en EasyPanel pasaba en la práctica.

*   **FEATURE — Recordatorios de descanso persistentes:** nuevo modelo `PendingReminder` (`userId`, `exerciseId`, `fireAt`, `nextExerciseName`, `@@unique([userId, exerciseId])`). `scheduleRestReminder` hace `upsert` de esta fila además de agendar el `setTimeout` de siempre (mismo unique que ya deduplicaba en memoria). Nueva `restorePendingReminders()`, llamada una vez al arrancar (`startServer()`, tras `prisma.$connect()`): recordatorios futuros se reagendan con el tiempo restante exacto; vencidos hace <5 min se disparan de inmediato; más viejos se descartan sin avisar. El disparo real (`firePendingReminder`) quedó centralizado para no duplicar la lógica de "enviar push + limpiar" entre el `setTimeout` normal y la recuperación al arrancar.
*   **Verificado en vivo** con un usuario y ejercicios 100% sintéticos (borrados después de cada prueba): (1) recordatorio de 20s → reinicio real del proceso a mitad del descanso → log `"1 reagendado(s)"` → dispara a la hora correcta y limpia la fila; (2) dos llamadas seguidas al mismo ejercicio → una sola fila en DB (mismo id, datos de la más reciente) — dedup intacto; (3) fila insertada a mano con `fireAt` de hace 10 minutos → reinicio → log `"1 descartado(s) por viejos"`, fila borrada, nada disparado.

### v2.5.0 (9 Julio 2026)
Origen: P0 y P1 de `.agent/plan-mejoras-app.md` (plan de mejoras técnicas, no reportado por el usuario) — el riesgo #1 identificado era la ausencia total de backups automáticos (un solo VPS, sin migraciones, sin réplicas, 265+ sesiones reales irreemplazables) y la ausencia total de tests (evidenciada por el propio historial: el bug de zona horaria se "arregló" 3 veces, el RIR quedó invertido, las sugerencias llegaron a proponer bajar peso).

*   **FEATURE — Backup automático diario a Cloudinary:** job diario (~04:00 CDMX, mismo patrón `setInterval` que `checkReengagementReminders`) exporta rutinas+workoutLogs+bodyLogs+personalRecords+goals+restLogs de cada usuario a JSON y lo sube a Cloudinary (`server/src/services/backupService.js`) como recurso `raw`+`type: 'authenticated'` — **no público**, a diferencia de las fotos, porque el JSON incluye datos personales de composición corporal — en `nexlift-backups/`, con retención de los 14 más recientes. Deliberadamente NO incluye `passwordHash`/`securityAnswerHash`. No-op sin credenciales de Cloudinary (mismo criterio que `uploadPhoto()`/VAPID). Nuevos campos `User.lastBackupAt`/`lastBackupError` (persistidos, no solo en memoria, para sobrevivir un redeploy) expuestos en `GET /api/health`. Nuevo `POST /api/backup/run` (autenticado) fuerza una corrida para el usuario del token.
*   **FEATURE — Restauración documentada y probada:** `server/restore-backup.mjs` (dry-run por defecto, `--apply` para escribir, mismo patrón que `fix-shortcut-rir.mjs`) reconstruye rutinas/días/ejercicios/bloques/logs/sets/PRs/bodyLogs/goals/restLogs preservando los ids originales vía `upsert`, remapeando solo `userId` al usuario destino (que debe existir ya en la DB). Documentado en la sección "Backup y restauración" de `README.md`, incluyendo el complemento recomendado (no automatizado) de un `pg_dump` por cron a nivel VPS.
*   **FEATURE — Primera suite de tests automatizados del proyecto:** funciones puras extraídas literalmente (cortar/pegar, cero reescrituras) a `server/src/logic.js` (helpers CDMX, `adjustRepRangeForPhase`, `computeWorkoutSuggestion`, `detectPlateauForExercise`, `getRoutinePhaseStatus`, `getActiveBlock`/`currentWeekInBlock`, `convertShortcutRir`) y `client/src/utils/smartLoading.js` (`adjustRepRangeForPhase`), con 75 tests en total: `server/src/logic.test.js` (`node --test`, sin dependencias nuevas), `client/src/utils/exerciseName.test.js` (vitest, nueva devDependency del cliente), y `client/src/utils/smartLoading.parity.test.js` — este último importa la copia cliente Y la copia servidor de `adjustRepRangeForPhase` en el mismo test (cruzando de `client/` a `server/src/logic.js`, ambos módulos ES planos sin DOM ni Prisma) para detectar si un futuro fix se aplica de un lado y se olvida del otro; mismo tratamiento para plateau, documentando que la diferencia de agrupación (nombre canónico vs id de ejercicio) es deliberada, no un bug.
*   **Verificado en vivo:** P0 probado de punta a punta con un usuario y datos 100% sintéticos (nunca contra la cuenta real) — backup manual, verificación del contenido descargado vía URL firmada, estrés de retención (16 backups → poda a 14, borra los 2 más viejos), y ciclo completo de restore (seed → backup → borrado total → restore dry-run → restore `--apply` con ids originales confirmados → segundo `--apply` idempotente sin errores) — todo el rastro (Cloudinary + DB) limpiado después de cada prueba. P1 verificado corriendo las 75 tests en verde y con un smoke test manual en el navegador (usuario sintético, sesión previa de 100kg×12 RIR2 → sugerencia visible "102.5 kg / 8 reps", idéntica a la esperada antes de la extracción) antes de limpiar los datos de prueba.

### v2.4.1 (7 Julio 2026)
Origen: 3 fricciones reales reportadas por el usuario tras usar el Atajo de iOS y el sistema de descanso/notificaciones de v2.1-v2.3 en entrenamientos reales, más 1 encontrada durante la verificación en vivo de esos mismos fixes (mismo sistema, no reportada).

*   **FIX — Atajo de iOS bloqueaba agregar series a mano tras registrar 1 sola:** `Workout.jsx` (`checkCompletedExercises`/`loadExerciseData`) trataba "existe un log de hoy" como "ejercicio completo", sin comparar contra `Exercise.targetSets` — como el Atajo registra 1 serie a la vez, esto bloqueaba el resto del ejercicio con solo 1/N series hechas. Ahora se reconcilia: si `sets.length < targetSets`, se muestran las series ya guardadas (editables) + filas vacías para las restantes. Al guardar, usa `PUT /api/workouts/:logId` (reemplaza todas las series de ESE log, mismo endpoint que `EditSession.jsx`) en vez de `POST /api/workouts/log` (que siempre crea un log nuevo) — evita fragmentar el día en 2 `WorkoutLog` para el mismo ejercicio.
*   **FIX — RIR no se reflejaba en series registradas por el Atajo:** confirmado con capturas reales del Atajo del usuario — pregunta "RIR?" (crudo, 0-4) y lo manda bajo el nombre `rpe`, pero el resto de la app guarda ahí `10 - RIR`, no el valor crudo. `POST /api/shortcuts/log-set` ahora aplica esa misma conversión antes de guardar. Corrección retroactiva de series ya guardadas mal: `server/fix-shortcut-rir.mjs` (dry-run por defecto; identifica candidatos por `rpe <= 6`, rango que el flujo manual nunca produce).
*   **FIX — Notificación de descanso no distinguía cambio de ejercicio:** `scheduleRestReminder` siempre mencionaba el ejercicio ACTUAL, incluso cuando la serie recién completada era la última de ese ejercicio y lo que seguía era otro distinto. `Workout.jsx` ahora detecta si fue la última serie y, de ser así, manda el nombre del ejercicio SIGUIENTE (`nextExerciseName`) al backend para componer el texto correcto.
*   **FIX — Doble notificación al completar 2+ series de golpe:** `scheduleRestReminder` no tenía ninguna deduplicación — cada llamada agendaba un `setTimeout` 100% independiente, así que registrar varias series olvidadas de golpe mandaba un push por cada una (el `tag` del service worker solo deduplica la notificación VISIBLE, no evita que el servidor mande varias). Nuevo `Map` en memoria (`pendingRestReminders`, clave `userId:exerciseId`) cancela cualquier recordatorio pendiente de la misma clave antes de agendar uno nuevo.
*   **FIX — Aviso fantasma solo por cargar/revisitar un ejercicio ya guardado hoy (encontrado en vivo, no reportado):** el mismo mecanismo de detección "¿una serie se acaba de completar?" (comparación contra `prevSetsSnapshotRef`) se disparaba también al simplemente CARGAR un ejercicio con series ya completadas (desde el historial de hoy o desde `localStorage`), porque el snapshot no se sincronizaba con esos datos precargados — confirmado en vivo viendo un POST a `/api/workouts/rest-reminder` dispararse sin ninguna interacción real. Ahora `loadExerciseData` sincroniza `prevSetsSnapshotRef` en la misma pasada que `setSets(...)` en sus 3 ramas con datos preexistentes.
*   **Verificado en vivo contra la cuenta real de producción:** simulación del Atajo (`POST /api/shortcuts/log-set` con RIR crudo) contra un ejercicio real sin log hoy, confirmando en el navegador las 3 filas (no 1), el RIR correcto resaltado, edición habilitada, guardado vía PUT y exactamente 1 `WorkoutLog` final (sin fragmentación); ráfaga de 3 completados de serie casi simultáneos confirmando el dedup del servidor (`cancelledPrevious: false → true → true`) y el `nextExerciseName` correcto en la última; recarga de página confirmando la ausencia del aviso fantasma tras el fix (antes disparaba, después no). Dato de prueba (pesos de 1kg, claramente falsos) borrado inmediatamente después de cada verificación; PR real del ejercicio (100kg) confirmado sin alterar.

### v2.4.0 (6 Julio 2026)
Origen: las 3 fases del roadmap "entrenador inteligente" (plateau, mesociclos, descarga adaptativa), construidas juntas en una sola pasada por decisión explícita del usuario, en vez de una a la vez como sugería el roadmap original.

*   **FEATURE — Detección de plateau:** `detectPlateau()` (nuevo, `client/src/utils/exerciseName.js`) marca un ejercicio si su mejor 1RM estimado no mejoró entre la mitad antigua y la mitad reciente de sus últimas 4-6 sesiones. Badge "Estancado" en `PRCard` de Progress (tabs General y Músculos) y tarjeta agregada en Dashboard. 100% cliente, sin endpoint nuevo — reutiliza el patrón de `GoalSection.jsx` (`getWorkoutHistory(500)` + `groupHistoryByExercise`). Gotcha encontrado y resuelto: `PersonalRecord.exerciseName` se guarda solo en minúsculas, así que el cruce con el historial agrupado usa `canonicalExerciseKey`, no un match de string crudo.
*   **FEATURE — Mesociclos:** nuevo modelo `RoutineBlock` (opcional por rutina), con CRUD completo (`server/src/index.js`) y UI en `EditRoutine.jsx` (crear/editar/reordenar, guardado inmediato por bloque) y `RoutineDetail.jsx` (ver bloques, "Semana N de M", botón "Iniciar siguiente bloque"). Bloque activo = el de `startedAt` no-nulo más reciente, sin necesidad de mantener un flag `isActive` aparte.
*   **FEATURE — Descarga adaptativa:** combina volumen semanal a la baja (<85% de la semana anterior) con varios ejercicios en plateau simultáneo (>=3) para activar una reducción automática (~10%) del peso sugerido, en los dos algoritmos de Smart Loading (cliente y servidor) a la vez. `getRoutinePhaseStatus()` es la única fuente de verdad de "¿está esto en descarga?", con prioridad fija entre un bloque de fase `deload` y el mecanismo adaptativo standalone (`Routine.adaptiveDeloadUntil`). Aviso visible en `Workout.jsx` (banner + badge recoloreado), nunca un ajuste silencioso.
*   **Verificado end-to-end** contra la cuenta real de producción: badges de plateau con datos reales (4 ejercicios detectados), CRUD completo de bloques (crear, iniciar, avance de semana, reordenar, borrar — con limpieza de los bloques de prueba después), multiplicador de descarga confirmado en ambos algoritmos de sugerencia con overrides temporales de código (nunca datos permanentes), y el flujo real end-to-end (escritura directa de `adaptiveDeloadUntil`, revertida después) confirmando que el banner aparece sin ningún override.

### v2.3.0 (6 Julio 2026)
Origen: 4 problemas de experiencia real reportados por el usuario (scroll que salta, foto de progreso que no se guarda, timer de descanso entre ejercicios en vez de series, notificaciones que se apilan), investigados y corregidos uno por uno con verificación en vivo contra la cuenta de producción.

*   **FIX CRÍTICO — Scroll salta al inicio al abrir modales:** causa raíz no era la sospechada inicialmente (ni scroll-anchoring del navegador, ni `autoFocus`): las animaciones de entrada (`animate-fade-in`/`slide-up`/`scale-in`, `index.css`) usan `transform` con `animation-fill-mode: forwards`, que deja el elemento marcado como transformado para siempre (aunque visualmente sea idéntico a `transform: none`) — y **cualquier ancestro con un `transform` computado distinto de `none` se convierte en el containing block de sus descendientes `position: fixed`**, sacándolos de "fijo al viewport". Confirmado midiendo en vivo el `getBoundingClientRect()` de un modal roto (aparecía cientos de píxeles fuera de pantalla). Nuevo componente `client/src/components/ui/Portal.jsx` (`createPortal` a `document.body`) aplicado en los 10 overlays `fixed inset-0` de la app (BodyTracking, Routines, Profile, AchievementsStrip, Progress, ExerciseLibrary, RoutineTemplateSelector, Workout, Settings, Import). También corregido `Workout.jsx` `goToExercise()`: llamaba `window.scrollTo()`, que nunca hacía nada porque `<main>` (no `window`) es el contenedor real con scroll (ver Layout.jsx).
*   **FIX — Foto de progreso se guardaba "vacía" sin avisar:** si la subida a Catbox fallaba, el backend igual creaba el registro (`photoUrl: null`) y respondía éxito — confirmado con un registro real encontrado en producción, fechado el mismo día del reporte, completamente vacío. Ahora `POST /api/body/log` distingue dos casos: si la foto era el único dato y falla, responde error (502) sin crear el registro; si había más datos (peso, métricas), los guarda igual y marca `photoFailed: true` para que el frontend avise sin perder lo demás. Se añadió timeout (15s) y 3 reintentos a la subida.
*   **FEATURE — Migración de fotos a Cloudinary:** `uploadPhoto()` (nuevo, sustituye las 3 llamadas directas a `uploadBase64ToCatbox`) usa Cloudinary si está configurado (`CLOUDINARY_CLOUD_NAME`/`API_KEY`/`API_SECRET`), con fallback a Catbox si no. Script `server/migrate-catbox-to-cloudinary.mjs` migró el avatar y las 4 fotos de progreso existentes de la cuenta real, verificadas cargando correctamente tras el cambio.
*   **FIX CRÍTICO — Timer de descanso entre EJERCICIOS en vez de SERIES:** `restTimer.start()` solo se llamaba una vez en todo `Workout.jsx`, dentro de `handlePrimaryAction()` (botón "Guardar", que junta TODAS las series de un ejercicio en una sola llamada a la API) — estructuralmente nunca podía ser "entre series" porque no existía ningún disparo a nivel de serie individual. Se agregó detección de la transición "serie no completada → completada" vía un único `useEffect` que compara `sets` contra un snapshot del render anterior (intentarlo leyendo una variable seteada dentro del updater de `setSets(prev => ...)` justo después de llamarlo NO funciona — React difiere la ejecución de ese updater a la fase de render, así que esa variable seguiría en su valor inicial; encontrado y corregido durante la verificación en vivo). Nuevo endpoint `POST /api/workouts/rest-reminder` (solo programa el push, sin tocar `WorkoutLog`/`SetLog`) para no tener que rediseñar cómo se persisten los datos.
*   **FIX — Timer se quedaba congelado tras segundo plano:** `useRestTimer` decrementaba un contador simple vía `setInterval` — los navegadores móviles pausan esos timers en background, así que no reflejaba el tiempo real transcurrido al volver. Reescrito para basarse en un timestamp absoluto (`Date.now() + segundos`), recalculado en cada tick y también en `visibilitychange`/`focus`/`pageshow`. Verificado simulando 60s de background (adelantando `Date.now()`): el countdown saltó correctamente en vez de seguir congelado.
*   **FIX — Notificaciones push se apilaban/aparecían viejas:** `sw.js` no tenía `tag` en `showNotification()`. Agregado `tag: rest-${exerciseId}` + `renotify: true` para que un aviso nuevo del mismo ejercicio reemplace al anterior (con nueva alerta) en vez de acumularse — más necesario aún ahora que los avisos son por serie en vez de por ejercicio.
*   **Verificado end-to-end** contra la cuenta real de producción: scroll en los modales de BodyTracking y Routines (con cancelación explícita del modal de borrar rutina activa, sin tocar el dato real), ciclo completo de guardar-y-borrar una serie de prueba para confirmar el timer y la ausencia de duplicados en push, subida de foto fallida (imagen inválida, sin crear registro) y exitosa (imagen sintética, no del usuario), y la migración de las 5 fotos reales a Cloudinary. Todos los registros de prueba se limpiaron después (confirmado explícitamente con el usuario antes de cada borrado sobre datos reales).

### v2.2.0 (3 Julio 2026)
Origen: auditoría completa de código (solo lectura) seguida de una corrección exhaustiva, y luego una auditoría de experiencia real usando la cuenta de producción con datos reales (265 sesiones).

*   **FIX CRÍTICO — Zona horaria (UTC vs. Ciudad de México), causa raíz compartida:** el contenedor corre en UTC pero la app es de un solo usuario, siempre en CDMX (UTC-6). Los fixes de v2.1.0 (Atajos iOS) solo cerraron dos síntomas puntuales; el mismo patrón seguía vivo en **5 sitios**: la racha y el heatmap (`stats/overview`, `stats/consistency` agrupaban por día vía `.toISOString()`, siempre UTC), la ventana de "hoy" de los endpoints de Atajos (`resolveTargetDate`/`startOfDay`/`endOfDay` seguían usando accesores locales del contenedor en el camino de `?date=` explícito), y el filtro por día de semana del historial. Todo se centralizó en helpers nuevos y compartidos en `server/src/index.js`: `mexicoCityDateStr`, `mexicoCityDayBounds`, `mexicoCityHour`, `dayOfWeekFromDateStr`. Cualquier código nuevo que agrupe/filtre por día debe usarlos — no repetir el patrón viejo.
*   **SECURITY (auditoría completa):**
    - Recuperación de contraseña (`POST /api/auth/recover/verify`) ahora tiene un segundo límite por **cuenta objetivo** (5 intentos/30min), no solo por IP — antes alguien con IPs rotativas podía forzar-bruta la respuesta de seguridad contra el único username sin cooldown de cuenta.
    - `PUT /api/auth/security-question` ahora **exige la contraseña actual** (igual que cambiar contraseña) — antes un JWT robado alcanzaba para reescribir en silencio el único mecanismo de recuperación de la cuenta.
    - **Revocación de sesión vía `User.tokenVersion`:** cambiar contraseña o pregunta de seguridad lo incrementa, invalidando todos los JWT emitidos antes (`authMiddleware` lo verifica en cada request contra el DB). Antes un token filtrado (365 días de vida) seguía siendo válido aunque se "arreglara" la cuenta. Ambas rutas devuelven un `token` nuevo en la respuesta para no cerrar la sesión de quien hizo el cambio legítimo.
    - `cors()` ya no refleja cualquier `Origin` — bloqueado a same-origin en producción salvo que se configure `CORS_ORIGIN`.
    - `rateLimit()` ganó soporte de `keyFn` (límite por cuenta, no solo IP/ruta) y un tope de tamaño de emergencia en el Map en memoria.
    - Subida de imágenes a Catbox ahora valida que el contenido decodificado sea realmente una imagen (firma de bytes) y que la URL de respuesta tenga el formato esperado — antes se confiaba a ciegas en ambos.
    - `helmet()` agregado (cabeceras de seguridad estándar; CSP desactivada a propósito, rompía los assets de este build de Vite). `jwt.verify` ahora fija `algorithms: ['HS256']`. Longitud mínima de contraseña (8) aplicada server-side en registro/cambio/recuperación.
*   **INTEGRIDAD DE DATOS:**
    - `WorkoutLog.exercise` ahora declara `onDelete: Restrict` explícito en el schema (antes dependía del default implícito de Postgres — un `onDelete: Cascade` "corrector" bien intencionado se habría llevado el historial).
    - `PUT` y `DELETE /api/routines/:id` envueltos en `prisma.$transaction` — antes una rutina grande podía quedar parcialmente actualizada si algo fallaba a la mitad.
    - Fallback de `targetSets` (`|| 3`) aplicado consistentemente en los 3 caminos de escritura del editor de rutinas — antes 2 de 3 podían persistir `NaN` y romper en silencio la detección de "día completo".
    - `recalcPRForExercise` ahora ordena los logs por fecha ascendente — antes un empate exacto de 1RM estimado podía hacer que la fecha del PR "saltara" entre recálculos según el orden arbitrario de Postgres.
    - Nuevos índices (`WorkoutLog.exerciseId/date`, `Exercise.routineDayId/name`) en columnas de alto tráfico sin ninguno antes.
    - Validación de rango en métricas de `/api/body` y `/api/body/log` (antes un `NaN` o un valor absurdo se guardaba tal cual).
*   **DEPENDENCIAS:** `jspdf` y `react-router-dom` actualizados vía `npm audit fix` (tenían CVEs crítica y altas respectivamente) — 0 vulnerabilidades en cliente y servidor.
*   **FEATURE — Recordatorio de re-enganche:** `checkReengagementReminders` (revisa cada 30 min) infiere la hora habitual de gym del usuario (moda de la hora del día en sus últimas ~40 sesiones reales) y, si lleva 3+ días sin registrar actividad, manda un push "¿No vas a entrenar hoy?" a esa hora — máximo uno por día (`User.lastReengagementNotifiedAt`). No-op sin VAPID configurado, mismo criterio que `scheduleRestReminder` (con quien ahora comparte el helper `sendPushToUser`).
*   **FIX — Fricciones de experiencia real (encontradas usando la app con la cuenta de producción, no solo leyendo código):**
    - La insignia "SUGERIDO" en `Workout.jsx` no rellenaba el set al tocarla — el handler existía pero sobrescribía las 3 series en vez de solo la primera vacía. Ahora rellena solo la primera serie sin peso/reps, sin pisar lo que ya escribiste.
    - Las medallas de `AchievementsStrip.jsx` invitaban a "tocar para ver cómo conseguirla" pero no abrían nada. Ahora abren un modal con ícono, descripción, progreso real y estado de desbloqueo.
    - Temporizador de descanso visual agregado en `Workout.jsx` (respaldo de la notificación push, poco fiable en iOS Safari/PWA) — **se corrigió en la primera verificación**: se cancelaba solo al avanzar de ejercicio, que pasa ~300ms después de guardar una serie por el auto-avance; el descanso real sigue corriendo aunque cambie la vista, así que ya no se cancela ahí.
    - `POST /api/goals` ahora rechaza (409) un objetivo duplicado exacto (mismo ejercicio+peso+reps, no cumplido) — se encontró un caso real de dos objetivos idénticos en la cuenta de producción sin ningún aviso.
*   **FRONTEND (auditoría):** manejo de fallos de red centralizado en `services/api.js` (`safeFetch`, antes solo un método de ~41 tenía try/catch de red), `logout()` revoca la suscripción push del dispositivo, `Dashboard.jsx` ahora muestra errores (antes era la única pantalla sin toasts), doble-submit corregido en el tab Manual de `Import.jsx`, caché local de `Workout.jsx` invalidado tras editar una sesión desde `EditSession.jsx`, `GoalModal.jsx` (código muerto, fórmula 1RM duplicada y desincronizada) eliminado, y una decena de fixes menores (`BodyTracking.jsx` mostraba siempre "(30d)" aunque el dato más cercano fuera de hace meses, truncado de texto seguro para emojis en `ExportReport.jsx`, `EditRoutine.jsx` usa toasts en vez de `alert()`, trims de input en Login/Register/ForgotPassword).
*   **Verificado end-to-end** contra la cuenta real de producción: login, una sesión de entreno completa (registro y borrado de series de prueba), racha/heatmap, progreso, cuerpo, configuración, el modal de logros, el 409 de objetivo duplicado y el temporizador de descanso sobreviviendo el cambio de ejercicio.

### v2.1.0 (2 Julio 2026)
*   **FEATURE — Atajo de iOS (Shortcuts):** Nuevos endpoints `GET /api/shortcuts/next-set` (resuelve rutina activa → día de hoy [mismo criterio de nombre de día que el Dashboard] → próximo ejercicio sin completar → sugerencia de Smart Loading, todo en JSON plano sin anidar) y `POST /api/shortcuts/log-set` (registra UNA serie; agrupa en el `WorkoutLog` de hoy si ya existe uno para ese ejercicio, en vez de fragmentar). Auth: el mismo Bearer JWT de siempre (365 días), sin mecanismo nuevo — se obtiene una vez con `POST /api/auth/login` y se pega en el Atajo. El algoritmo de Smart Loading (doble progresión + RIR) y la lógica de "qué día toca" (antes solo en `Workout.jsx`/`Dashboard.jsx`) se portaron al backend como funciones puras.
*   **FEATURE — Notificaciones Web Push (recordatorio de descanso):** Nuevo modelo `PushSubscription`. Al registrar una serie (vía PWA o el Atajo) se agenda un recordatorio (`restSeconds` del ejercicio, 90s por defecto) que envía una notificación push real cuando expira — funciona con la PWA en segundo plano, incluyendo iOS 16.4+ (solo si la app está añadida a la pantalla de inicio, no en pestaña de Safari). Service worker (`sw.js`) con listeners `push`/`notificationclick`. Toggle en Configuración → Cuenta. Timer en memoria (no persistente): no sobrevive a un reinicio del servidor a mitad del descanso — aceptado dado el tamaño del proyecto. Variables opcionales `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT`; sin ellas la función queda en no-op.
*   **FIX CRÍTICO — Objetivos marcaban "cumplido" prematuramente:** `GoalCard.jsx` comparaba el 1RM (Epley) del mejor set de las últimas 3 sesiones contra la meta, sin importar cuántas reps tenía ese set. Una serie submáxima de muchas reps (p. ej. 100kg×7) podía superar por extrapolación una meta exigente a pocas reps (p. ej. 120kg×1) aunque el usuario nunca hubiera probado nada cerca de ese peso a esas reps — confirmado contra datos reales de producción (un caso real: 100kg×7 daba una estimación de 123.3kg superando una meta de 120kg×1, mientras el máximo real probado — 115kg×1 a RPE 10, el mismo día — quedaba descartado por dar un Epley "menor"). Nueva función `bestOneRepMaxForTarget` (en `utils/exerciseName.js`, cliente y servidor): solo cuentan series con reps ≤ target+1. El backend (`GET /api/goals`) ahora calcula y persiste `achievedAt` de forma independiente y autoritativa (nunca confía en un flag del cliente); es una puerta de un solo sentido, como un PR. El checklist manual de semanas sigue sin poder forzar "cumplido" por sí solo.
*   **FEATURE — Deduplicación de ejercicios vía LLM (`ExerciseAgentService`):** Al importar una rutina JSON (y al añadir un ejercicio nuevo a un día existente), `server/src/services/exerciseAgent.js` hace UNA sola llamada a OpenAI (gpt-4o-mini) por operación para clasificar cada ejercicio entrante contra el catálogo existente del usuario (incluye archivados), evitando duplicados como "Press Banca" / "press de banca" / "Bench Press". Conservador por diseño (nunca fusiona variantes de equipamiento distintas). Sin `OPENAI_API_KEY`, o si la llamada falla/da JSON inválido, cae automáticamente al matching determinista existente (`canonicalExerciseKey`) sin romper el import — un elemento malformado en la respuesta del LLM solo afecta a ese elemento, no a todo el lote.
*   **CHORE:** `server/.env.example` (no existía) documentando todas las variables. Documentado que el schema de Prisma se sincroniza con `db push` (no hay `migrations/`; `migrate dev` pide resetear todo el schema).

### v2.0.1 (29 May 2026)
*   **CONSOLIDACIÓN DE EJERCICIOS (`utils/exerciseName.js`):** Nuevo módulo que identifica el "mismo" ejercicio aunque su nombre varíe entre rutinas (abreviaturas "elev."→"elevaciones", plurales, prefijos de orden "A1.", tildes y **sufijos de grupo muscular entre paréntesis** como "(bíceps)"). Conservador: NO fusiona variantes de equipamiento legítimas ("press inclinado (mancuernas)" ≠ "(hammer o smith)"). Funciones: `canonicalExerciseKey`, `normalizeExerciseName`, `groupHistoryByExercise`, `best1RMRecent`, `epley1RM`.
*   **FIX — Objetivos no mostraban todos los ejercicios:** `NewGoal` construía la lista solo desde la 1ª copia de cada ejercicio en las rutinas (a veces con `muscleGroup` null → invisible al filtrar por músculo). Ahora consolida rutinas + catálogo (`/exercises`, incluye archivados) + historial, resolviendo el grupo muscular con el primer valor no-nulo de cualquier copia. Filtro de músculo case-insensitive + **buscador global** + orden por nº de sesiones.
*   **FIX — "Faltan datos de fuerza inicial" con historial:** El conteo de sesiones de `NewGoal` y el emparejado de `GoalSection`/`GoalCard` ahora usan la misma clave canónica, así un objetivo encuentra su historial pese a variantes del nombre (p. ej. "curl martillo (bíceps)" hereda el historial de "curl martillo"). Además, al crear un objetivo con historial se **persiste un snapshot de `currentOneRepMax`** (mejor 1RM de las últimas 3 sesiones) como respaldo: la tarjeta nunca vuelve a quedarse sin fuerza inicial aunque falle el emparejado de display.
*   **FIX — Sugerencias de Workout (Smart Loading):** El algoritmo tomaba el peso máximo absoluto (un single de tope) como peso de trabajo y el **mínimo** de reps, sugiriendo a veces **bajar** el peso (ej.: tras 120×8/120×7 sugería 117.5×8). Ahora la referencia es la **serie de trabajo más fuerte** (mayor 1RM estimado), usa las **mejores** reps a ese peso (no penaliza la fatiga entre series) y nunca propone bajar la carga. Redondeo de peso sensato (mantiene la rejilla del incremento en barras; medio kilo en poleas/placas con valores no redondos). `aplicar sugerencia` ahora rellena también el lado derecho en unilateral.
*   **UI — Logros (Dashboard):** Rediseño de `AchievementsStrip`: cada medalla muestra **nombre + estado/progreso** (no solo un emoji con tooltip, que no funciona en móvil). Tarjeta de detalle del logro seleccionado (o el próximo a conseguir por defecto) con barra de progreso; toca una medalla para ver cómo desbloquearla.

### v2.0.0 (28 May 2026)
*   **PWA REAL:** Añadido service worker (`client/public/sw.js`) → la app es instalable y funciona offline (assets cache-first, navegación network-first con shell offline, API network-first con respaldo). Registrado en `main.jsx` (solo producción).
*   **PERF:** Code-splitting con `React.lazy`/`Suspense` de las rutas pesadas. El bundle inicial bajó de ~876 KB a ~272 KB (jsPDF/html2canvas y recharts se cargan solo al abrir sus pantallas).
*   **FEATURE — Logros y rachas:** Sistema de logros derivado de las stats reales (`utils/achievements.js` + `components/AchievementsStrip.jsx`), con medallas, progreso al siguiente logro y notificación al desbloquear. Integrado en el Dashboard.
*   **FEATURE — Estándares de fuerza:** Nueva pestaña "Fuerza" en Progreso con calculadora de 1RM (Epley) y nivel por ejercicio (Principiante→Élite) según múltiplo de 1RM sobre el peso corporal (`data/strengthStandards.js` + `utils/strength.js`).
*   **UI:** Dashboard enriquecido (logros + volumen semanal). `background_color` del manifest alineado a OLED.

### v1.9.9 (28 May 2026)
*   **BACKEND ÚNICO:** Eliminados `api/` (serverless de Vercel), `vercel.json` y `shared/` (código muerto). Ahora hay un solo backend (`server/src/index.js`) y un solo `schema.prisma`. Deploy en VPS con Docker/EasyPanel; `Dockerfile` ajustado.
*   **SECURITY:** El server no arranca en producción sin `JWT_SECRET` (antes usaba un secreto por defecto público → tokens falsificables). Rate limiting en `login`/`register`/`recover`. `trust proxy` para IP real tras EasyPanel. Validación server-side de peso/reps (0-2000 kg / 0-1000 reps).
*   **PRs CORRECTOS:** Los récords se recalculan desde los logs reales al crear/editar/eliminar sesiones (antes quedaban récords fantasma al editar a la baja o borrar). El recálculo considera el lado unilateral.
*   **FRONTEND (auditoría):** Manejo central de 401 (logout+redirect), `JSON.parse` seguro y sin logout ante caídas de red en AuthContext, ruta catch-all, fugas de blob URL corregidas (Profile/BodyTracking), `border-3` inexistente → `border-2`, IDs de plantillas rotos remapeados (14 tipos), propagación de `muscleGroup`/`isUnilateral`, race condition del historial de Settings, fechas UTC del PDF, IDs de Toast únicos, emoji corrupto en MuscleIcon, `--bg-body` inexistente → `--bg-dark`.
*   **`/body/log`:** acepta registros con solo composición corporal (sin peso/foto).

### v1.9.8 (28 May 2026)
*   **DATA INTEGRITY (PROD):** El backend serverless (`api/index.js`) ahora archiva ejercicios con historial al editar/eliminar rutinas (antes los borraba en duro → crash P2003 y pérdida de logs). Añadido `GET /routines/trash` y exclusión de la rutina-papelera en `GET /routines`.
*   **DATA INTEGRITY:** El backup JSON (Settings) ahora incluye `weightRight`, `repsRight`, `rpe` (RIR) e `isUnilateral`/`restSeconds` (antes se perdían).
*   **AI REMOVED:** Eliminada la sugerencia vía GPT-4o-mini y el endpoint `/api/ai/suggest`. Sustituida por cálculo local de **peso y reps** (doble progresión + autorregulación por RIR sobre la última sesión completa).
*   **UNILATERAL:** Mejor marca previa, sugerencia, detección de PR, modal de historial, historial de Settings y reporte PDF ahora consideran/ muestran el lado derecho (lado débil para cálculos). Corregido el `memo` de SetCard que congelaba el input de peso derecho.
*   **GOALS:** Tope de progresión escalado al 2.5% del 1RM (antes 1kg/sem fijo, irreal en piernas), sin inflar planes cortos a 12 semanas, y 1RM actual robusto (mejor de las últimas 3 sesiones) coherente entre barra de progreso y semanas completadas. Sesiones agrupadas por fecha local (no UTC).

### v1.9.6 (29 Mar 2026)
*   **FEATURE:** Soporte de ejercicios unilaterales en Workout (inputs IZQ/DER separados).
*   **AI:** Sugerencia de carga vía GPT-4o-mini analizando historial con RIR.
*   **FIX:** Alineación correcta del calendario heatmap (semanas empiezan en lunes).
*   **FIX:** Streak ya cuenta días de descanso programados automáticamente.
*   **FEATURE:** Historial ilimitado en Configuración con filtros (búsqueda, rango de fechas, día de semana).
*   **FIX:** PDFs incluyen datos de RIR por serie y columna 1RM estimado en tabla de PRs.
*   **GOALS:** Progreso automático desde historial real (1RM vs proyección por semana).
*   **API:** Endpoint `PUT /api/workouts/fix-weights` para corrección masiva de pesos en DB.

### v1.9.5 (28 Ene 2026)

*   **DATA INTEGRITY:** Implementación de "Papelera de Historial" (Smart Archive). Los ejercicios con logs ya no se eliminan al editar rutinas; se mueven a una rutina de sistema oculta para proteger los datos.
*   **SMART RESTORE:** Lógica automatizada en el backend que detecta si un ejercicio nuevo (o renombrado) ya existe en la papelera. Si coincide el nombre (insensible a mayúsculas), restaura el ejercicio original preservando su ID único y todo su historial.
*   **FIX:** Corregidos errores 500 (P2003) al intentar eliminar ejercicios que tenían registros vinculados.
*   **UI:** Nueva sección "Papelera de Historial" integrada en **Configuración > Historial**, permitiendo acceso y gestión de ejercicios archivados.

### v1.9.4 (13 Ene 2026)
*   **CORE FIX:** Corrección en `GoalCard.jsx` para normalizar el input manual de 1RM con la fórmula de Epley, evitando "easy mode" accidental.
*   **ALGORITMO:** Suavizado (Smoothing) de la curva de intensidad en la fase de fuerza (0.75-0.85) para conectar fluidamente con el Peaking.
*   **DOCS:** Restauración masiva de documentación detallada en `context.md`.

### v1.9.3 (12 Ene 2026)
*   **UI:** Rediseño total de la página de Configuración (`Settings.jsx`). Tabs, animaciones y mejor UX.
*   **FEATURE:** Nueva herramienta de "Clasificación Muscular" en Settings.
*   **FEATURE:** Exportación de Backup completo (JSON) desde el cliente.
*   **SECURITY:** Implementada pregunta de seguridad y recuperación de contraseña sin email.

### v1.9.2 (11 Ene 2026)
*   **PDF:** Mejora en el motor de reportes. Añadida sección de "Detalle Diario" con comparativas de volumen.
*   **DATA:** Extensión del modelo `BodyLog` para soportar métricas de bioimpedancia (agua, hueso, etc.).

### v1.9.0 (Ene 2026)
*   **MAJOR:** Lanzamiento del sistema de **Goals** (Objetivos).
*   **ALGO:** Implementación inicial del motor de periodización ondulatoria.

### v1.8.x (Dic 2025)
*   Migración a PostgreSQL + Prisma.
*   Sistema Multi-usuario (Auth JWT).

