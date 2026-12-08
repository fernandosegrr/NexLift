# Matriz API de Fase 9

Generada por `node scripts/audit-backend.mjs` desde las rutas ejecutables. El JSON adjunto contiene campos, validadores, expresiones de respuesta, guards ordenados, consultas/escrituras Prisma, dependencias y consumidores por endpoint. Los contratos delegados se enlazan por archivo; no se infieren tipos que el runtime no garantiza. No existen rutas administrativas, PDF ni descargas de binarios en el backend recibido; el backup es JSON y los PDF se generan en cliente. HEAD y OPTIONS son implícitos.

| Método | Ruta | Dominio | Auth | Límites | Fuente |
| --- | --- | --- | --- | --- | --- |
| POST | /api/auth/web-session | auth | JWT | 12/15min | server/src/modules/auth/routes.js:18 |
| GET | /api/auth/web-session | auth | JWT | — | server/src/modules/auth/routes.js:19 |
| DELETE | /api/auth/web-session | auth | JWT | — | server/src/modules/auth/routes.js:20 |
| POST | /api/auth/register | auth | Pública | 12/15min | server/src/modules/auth/routes.js:21 |
| POST | /api/auth/login | auth | Pública | 12/15min + 30/30min | server/src/modules/auth/routes.js:95 |
| GET | /api/auth/me | auth | JWT | — | server/src/modules/auth/routes.js:137 |
| PUT | /api/auth/profile | auth | JWT | — | server/src/modules/auth/routes.js:156 |
| PUT | /api/auth/password | auth | JWT | 8/15min | server/src/modules/auth/routes.js:195 |
| POST | /api/auth/recover/question | auth | Pública | 12/15min + 5/30min | server/src/modules/auth/routes.js:224 |
| POST | /api/auth/recover/verify | auth | Pública | 12/15min + 5/30min + 5/30min | server/src/modules/auth/routes.js:240 |
| PUT | /api/auth/security-question | auth | JWT | 8/15min | server/src/modules/auth/routes.js:267 |
| POST | /api/auth/avatar | auth | JWT | 12/15min + 12/15min | server/src/modules/auth/routes.js:293 |
| POST | /api/routines/import | routines | JWT | 12/15min + 12/15min | server/src/modules/routines/routes.js:14 |
| GET | /api/routines | routines | JWT | — | server/src/modules/routines/routes.js:16 |
| GET | /api/routines/trash | routines | JWT | — | server/src/modules/routines/routes.js:48 |
| GET | /api/routines/active | routines | JWT | — | server/src/modules/routines/routes.js:72 |
| GET | /api/routines/:id | routines | JWT | — | server/src/modules/routines/routes.js:102 |
| DELETE | /api/routines/:id | routines | JWT | — | server/src/modules/routines/routes.js:137 |
| PUT | /api/routines/:id | routines | JWT | — | server/src/modules/routines/routes.js:191 |
| PUT | /api/routines/:id/activate | routines | JWT | — | server/src/modules/routines/routes.js:193 |
| GET | /api/routines/:id/blocks | mesocycles | JWT | — | server/src/modules/mesocycles/routes.js:6 |
| POST | /api/routines/:id/blocks | mesocycles | JWT | — | server/src/modules/mesocycles/routes.js:24 |
| PUT | /api/routines/:id/blocks/:blockId | mesocycles | JWT | — | server/src/modules/mesocycles/routes.js:53 |
| DELETE | /api/routines/:id/blocks/:blockId | mesocycles | JWT | — | server/src/modules/mesocycles/routes.js:86 |
| POST | /api/routines/:id/blocks/:blockId/start | mesocycles | JWT | — | server/src/modules/mesocycles/routes.js:106 |
| GET | /api/exercises | exercises | JWT | — | server/src/modules/exercises/routes.js:4 |
| PUT | /api/exercises/:id/muscle | exercises | JWT | — | server/src/modules/exercises/routes.js:28 |
| GET | /api/exercises/load-configs | exercises | JWT | — | server/src/modules/exercises/routes.js:66 |
| PUT | /api/exercises/:id/load-config | exercises | JWT | — | server/src/modules/exercises/routes.js:110 |
| POST | /api/ai-routine/setup | ai | JWT | 12/15min + 12/15min | server/src/modules/ai/routes.js:13 |
| GET | /api/ai-routine/today | ai | JWT | — | server/src/modules/ai/routes.js:48 |
| POST | /api/ai-routine/reshuffle/:routineDayId | ai | JWT | 12/15min + 12/15min | server/src/modules/ai/routes.js:64 |
| GET | /api/workouts/today-log | workouts | JWT | — | server/src/modules/workouts/routes.js:9 |
| POST | /api/workouts/log | workouts | JWT | — | server/src/modules/workouts/routes.js:32 |
| POST | /api/workouts/rest-reminder | workouts | JWT | — | server/src/modules/workouts/routes.js:34 |
| DELETE | /api/workouts/rest-reminder | workouts | JWT | — | server/src/modules/workouts/routes.js:55 |
| POST | /api/workouts/log-rest | workouts | JWT | — | server/src/modules/workouts/routes.js:70 |
| GET | /api/workouts/history | workouts | JWT | — | server/src/modules/workouts/routes.js:86 |
| PUT | /api/workouts/fix-weights | workouts | JWT | — | server/src/modules/workouts/routes.js:167 |
| GET | /api/workouts/exercise/:exerciseId/history | workouts | JWT | — | server/src/modules/workouts/routes.js:169 |
| GET | /api/workouts/:logId | workouts | JWT | — | server/src/modules/workouts/routes.js:216 |
| PUT | /api/workouts/:logId | workouts | JWT | — | server/src/modules/workouts/routes.js:238 |
| DELETE | /api/workouts/:logId | workouts | JWT | — | server/src/modules/workouts/routes.js:240 |
| GET | /api/v1/workout-capabilities | operations | JWT | — | server/src/modules/operations/routes.js |
| POST | /api/v1/workout-operations | operations | JWT | — | server/src/modules/operations/routes.js |
| GET | /api/v1/workout-operations/:operationId | operations | JWT | — | server/src/modules/operations/routes.js |
| GET | /api/v1/workout-sessions/:logId | operations | JWT | — | server/src/modules/operations/routes.js |
| GET | /api/shortcuts/next-set | shortcuts | JWT | — | server/src/modules/shortcuts/routes.js:14 |
| POST | /api/shortcuts/log-set | shortcuts | JWT | — | server/src/modules/shortcuts/routes.js:200 |
| POST | /api/suggestions/log | shortcuts | JWT | — | server/src/modules/shortcuts/routes.js:202 |
| GET | /api/push/vapid-public-key | notifications | JWT | — | server/src/modules/notifications/routes.js:5 |
| POST | /api/push/subscribe | notifications | JWT | 30/15min + 30/15min | server/src/modules/notifications/routes.js:9 |
| DELETE | /api/push/subscribe | notifications | JWT | 30/15min + 30/15min | server/src/modules/notifications/routes.js:31 |
| PUT | /api/push/creatine-reminder | notifications | JWT | — | server/src/modules/notifications/routes.js:45 |
| POST | /api/push/test-creatine | notifications | JWT | 6/15min + 6/15min | server/src/modules/notifications/routes.js:74 |
| GET | /api/stats/routine/:id | training | JWT | — | server/src/modules/training/routes.js:15 |
| GET | /api/stats/overview | training | JWT | — | server/src/modules/training/routes.js:80 |
| GET | /api/stats/consistency | training | JWT | — | server/src/modules/training/routes.js:193 |
| GET | /api/stats/progress/:exerciseName | training | JWT | — | server/src/modules/training/routes.js:251 |
| GET | /api/stats/prs | training | JWT | — | server/src/modules/training/routes.js:322 |
| GET | /api/stats/home | training | JWT | — | server/src/modules/training/routes.js:347 |
| GET | /api/stats/plateaus | training | JWT | — | server/src/modules/training/routes.js:670 |
| GET | /api/stats/progress-page | training | JWT | — | server/src/modules/training/routes.js:731 |
| GET | /api/body/logs | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:6 |
| GET | /api/body/checkin | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:45 |
| PUT | /api/body/checkin | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:54 |
| POST | /api/body/log | bodyTracking | JWT | 60/15min + 60/15min | server/src/modules/bodyTracking/routes.js:64 |
| GET | /api/body | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:164 |
| GET | /api/body/photos | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:197 |
| POST | /api/body | bodyTracking | JWT | 60/15min + 60/15min | server/src/modules/bodyTracking/routes.js:234 |
| PUT | /api/body/logs/:id | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:281 |
| DELETE | /api/body/logs/:id | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:313 |
| GET | /api/body/latest | bodyTracking | JWT | — | server/src/modules/bodyTracking/routes.js:328 |
| GET | /api/goals | goals | JWT | — | server/src/modules/goals/routes.js:7 |
| POST | /api/goals | goals | JWT | — | server/src/modules/goals/routes.js:50 |
| PUT | /api/goals/:id/weeks | goals | JWT | — | server/src/modules/goals/routes.js:109 |
| DELETE | /api/goals/:id | goals | JWT | — | server/src/modules/goals/routes.js:143 |
| POST | /api/backup/run | backups | JWT | 6/15min + 6/15min | server/src/modules/backups/routes.js:6 |
| GET | /api/backup/export | backups | JWT | 12/15min + 12/15min | server/src/modules/backups/routes.js:20 |
| POST | /api/backup/import | backups | JWT | 6/15min + 6/15min | server/src/modules/backups/routes.js:22 |
| GET | /api/backup/status | backups | JWT | — | server/src/modules/backups/routes.js:24 |
| GET | /api/diary/foods | diary | JWT | — | server/src/modules/diary/routes.js:170 |
| GET | /api/diary/foods/:foodKey | diary | JWT | — | server/src/modules/diary/routes.js:178 |
| GET | /api/diary/catalog/meta | diary | JWT | — | server/src/modules/diary/routes.js:184 |
| GET | /api/diary/:date | diary | JWT | — | server/src/modules/diary/routes.js:196 |
| GET | /api/diary/:date/trends | diary | JWT | — | server/src/modules/diary/routes.js:199 |
| POST | /api/diary/:date/energy-estimate | diary | JWT | 20/15min + 20/15min | server/src/modules/diary/routes.js:202 |
| POST | /api/diary/:date/activity/workout-research | diary | JWT | 20/15min + 20/15min | server/src/modules/diary/routes.js:208 |
| PUT | /api/diary/:date/activity/strength-burn | diary | JWT | 45/15min + 45/15min | server/src/modules/diary/routes.js:213 |
| POST | /api/diary/:date/activity/walk | diary | JWT | 45/15min + 45/15min | server/src/modules/diary/routes.js:218 |
| DELETE | /api/diary/:date/activity/cardio/:id | diary | JWT | — | server/src/modules/diary/routes.js:224 |
| PUT | /api/diary/:date/activity/:type/:id | diary | JWT | — | server/src/modules/diary/routes.js:230 |
| PUT | /api/diary/:date/preferences | diary | JWT | — | server/src/modules/diary/routes.js:235 |
| PUT | /api/diary/:date/day | diary | JWT | — | server/src/modules/diary/routes.js:241 |
| PUT | /api/diary/:date/creatine | diary | JWT | — | server/src/modules/diary/routes.js:251 |
| POST | /api/diary/:date/photo-analysis | diary | JWT | 12/15min + 12/15min | server/src/modules/diary/routes.js:258 |
| POST | /api/diary/:date/barcode | diary | JWT | 45/15min + 45/15min | server/src/modules/diary/routes.js:265 |
| GET | /api/diary/:date/templates | diary | JWT | — | server/src/modules/diary/routes.js:267 |
| POST | /api/diary/:date/templates | diary | JWT | — | server/src/modules/diary/routes.js:270 |
| DELETE | /api/diary/:date/templates/:id | diary | JWT | — | server/src/modules/diary/routes.js:287 |
| POST | /api/diary/:date/meal | diary | JWT | — | server/src/modules/diary/routes.js:290 |
| POST | /api/diary/:date/entries | diary | JWT | — | server/src/modules/diary/routes.js:305 |
| POST | /api/diary/:date/copy-previous | diary | JWT | — | server/src/modules/diary/routes.js:316 |
| PUT | /api/diary/:date/entries/:entryId | diary | JWT | — | server/src/modules/diary/routes.js:354 |
| PUT | /api/diary/:date/entries/:entryId/portion | diary | JWT | — | server/src/modules/diary/routes.js:397 |
| DELETE | /api/diary/:date/entries/:entryId | diary | JWT | — | server/src/modules/diary/routes.js:419 |
| GET | /api/health | health | Pública | — | server/src/app/createApp.ts |
| GET | /api/ready | health | Pública | — | server/src/app/createApp.ts |
