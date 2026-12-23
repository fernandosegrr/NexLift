# Checklist anti-regresión — NexLift (camino caliente)

Correr **antes de merge a `main`** si tocaste workouts, fechas, RIR, offline, smart loading, rutinas, creatina o Atajo.

## Automatizado (obligatorio — 383 tests ejecutados)

```bash
npm run test:client     # 254 tests en Vitest (18 archivos)
npm run test:server     # 107 tests en Node test runner (23 suites)
# Suites extra de Diario (22 tests) aún no incluidas en server/package.json "test":
node --test server/src/modules/diary/energyEngine.test.js server/src/modules/diary/phase3.test.js server/src/modules/diary/photoAnalysis.test.js server/src/modules/diary/catalog/catalog.test.js

npm run check:generated # 16 artefactos generados desde @nexlift/shared
npm run typecheck       # @nexlift/shared, client y nexlift-server
npm run check           # Nota: actualmente falla por falta de @zxing/browser@0.2.0 en client/package-lock.json
```

Si tocaste `smartLoading`, `hypertrophyLoading` o `logic`: verifica paridad cliente/servidor (`smartLoading.parity.test.js`, `hypertrophyLoading.test.js`, `routineDays.parity.test.js`) y regenera artefactos desde `@nexlift/shared`.

## Smoke manual gym (~5–10 min)

1. **Login** → Dashboard carga instantáneo con cache `sessionStorage` (sin pantalla blanca).
2. **Daily Check-in** → Marcar Creatina / Dieta / Cero calorías líquidas actualiza al instante con feedback optimista.
3. **Entrenar hoy** → Tarjetas de series visibles sin scroll eterno (series-first).
4. **Serie 1** → Completar con peso/reps → modal RIR → Serie 2 sugiere peso/reps (chip / auto-fill).
5. **Top Set al fallo** → Si Serie 1 se registra con RIR 0 → Serie 2 sugiere Back-off Set (-12.5% de peso).
6. **Guardar ejercicio** → Reabrir → series y RIR correctos, **sin** push fantasma de descanso.
7. **Última serie** → Notificación push de descanso menciona el **próximo ejercicio** en la rutina.
8. **Saltar ejercicio** → Terminar día parcial → resumen post-sesión con volumen coherente y PDF descargable.
9. **Offline** → Activar modo avión → guardar → badge "pendiente" y las series siguen en pantalla → reactivar red → llega solo, **un solo** log con la hora en que se guardó.
10. **Atajo de iOS** (o POST `/api/shortcuts/log-set`): Enviar RIR crudo 0–4 → en la PWA se visualiza el RIR correcto (no invertido).
11. **Noche CDMX (18:00 - 23:59)**: "Hoy" en dashboard/workout coincide exactamente con el día civil de México.
12. **Rutinas Manuales**: `WeekdayPicker` permite asignar días; Domingo (valor 0) se reconoce como día activo y no como descanso.

## Invariantes Críticas (nunca romper)

| # | Invariante | Justificación |
|---|------------|---------------|
| 1 | **Fechas CDMX:** "Hoy", filtros y días de la semana pasan siempre por helpers de `America/Mexico_City` (`mexicoCityDateStr`, `mexicoCityDayBounds`, etc.). | El contenedor corre en UTC; de noche CDMX agrupar por UTC desfasa los días. |
| 2 | **RIR Invertido:** `SetLog.rpe` en PostgreSQL = **`10 − RIR`**. El Atajo convierte con `convertShortcutRir(rawRir)`. | La app maneja RIR (0-4); la columna DB se llama rpe por herencia histórica. |
| 3 | **Validación RIR:** Serie con peso y reps > 0 **exige RIR obligatorio** en API y UI. | La autorregulación intra-sesión no puede calcular fatiga sin RIR. |
| 4 | **Regla de Carga:** Intra-sesión (`suggestNextSetFromToday`) **sí** puede bajar peso; inter-sesión (`computeWorkoutSuggestion`) **no** baja peso entre días. | Entre días aplica sobrecarga progresiva; dentro del día se autorregula la fatiga real. |
| 5 | **Atajo no fragmenta:** Atajo acumula en el mismo `WorkoutLog` de hoy si ya existe uno. | Evita generar múltiples sesiones fragmentadas para un mismo ejercicio en un día. |
| 6 | **Offline Queue Silenciosa:** `getQueue()` **nunca** notifica suscriptores en lecturas simples; solo mutaciones (`enqueueWrite`, `removeFromQueue`) notifican. | Evita ciclos de re-render y `RangeError: Maximum call stack size exceeded`. |
| 7 | **Modales con Portal:** Todo overlay `fixed inset-0` va dentro de `<Portal>`. | Las animaciones de Tailwind con `transform` romperían el viewport del modal con scroll. |
| 8 | **Paridad Cliente/Servidor:** Smart Loading, plateau, phases y rotaciones deben actualizarse en **ambos** lados. | Paridad validada automáticamente en suites de pruebas cruzadas. |
| 9 | **Weekday 0 (Domingo):** Comprobar siempre `weekday != null`, nunca truthiness (`if (day.weekday)`). | En JS `0` es falsey; evaluarlo por verdad descarta el Domingo en silencio. |
| 10 | **Creatina en 3 Etapas:** `evaluateCreatineReminderStage` evalúa base, +3h y 23:00; si `creatineTaken === true`, se anula. | Garantiza adherencia diaria sin spammear una vez tomada la dosis. |
| 11 | **Endpoints Agrupados:** `stats/home` y `stats/progress-page` deben preservar todas sus propiedades en la respuesta. | El frontend depende de estos objetos para pintar en un solo roundtrip. |
| 12 | **v4: SQL versionado y migraciones controladas.** Prohibido `db push`/reset sobre bases persistentes; preflight y ensayo desechable, migración separada del HTTP. | El procedimiento v3 está retirado; ver `docs/RELEASE-V4-RUNBOOK.md`. |
| 13 | **Diario y Catálogo MX:** valores nutricionales nulos (`null`) ≠ `0`; `100 ml` solo con densidad verificable; `CardioSession` con `activity: 'strength_burn'` se excluye del conteo de sesiones en tendencias; comida por defecto en horario CDMX. | Evita inventar calorías, doble conteo de gasto y desfases en iOS PWA. |
| 14 | **Liquid Glass / iOS PWA:** `.app-shell` usa `position: fixed; inset: 0` + `100lvh` en `standalone`; el calendario sticky del Diario no debe llevar doble `safe-area-inset-top`. | Evita la franja negra inferior en iOS y saltos de scroll. |
| 15 | **Artefactos `@nexlift/shared` sincronizados:** todo cambio en `packages/shared/src/` debe regenerar `client/src/generated/` y `server/src/generated/` y pasar `npm run check:generated`. | Mantiene una sola fuente de verdad para contratos y motor deportivo. |

## Protocolo ante Fallas

1. **No mergear a `main` ni desplegar.**
2. Crear un test de regresión automatizado que reproduzca el fallo en rojo **antes** de implementar el arreglo.
3. Corregir y verificar que los tests (`test:client`, `test:server`, suites de Diario), `check:generated` y `typecheck` queden en verde.
4. Documentar la causa raíz y el fix en `.agent/changelog.md` y actualizar `.agent/context.md`.
