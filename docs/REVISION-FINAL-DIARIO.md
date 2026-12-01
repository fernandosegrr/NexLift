# Revisión de actualización y recuperación de Diario

## Camino de arranque y migración

El `Dockerfile` raíz y `Dockerfile.release` coinciden. Su target final `runtime` inicia `node deploy/release-http.mjs` en `/app/server`. Ese proceso exige que coincidan catálogo, historial de Prisma y journal de operaciones antes de iniciar HTTP. El healthcheck consulta `/api/ready`. La etapa de build ejecuta `npm run db:generate` para generar el cliente Prisma con `server/prisma/schema.prisma`.

El target separado `migration-job` ejecuta `node deploy/release-migrate.mjs` como su entrypoint. El equivalente local es `npm run release:migrate:disposable`. Tras validar nombre, dirección y marcadores de la base de ensayo, el script copia Prisma a un directorio temporal y ejecuta:

```text
node node_modules/prisma/build/index.js migrate deploy --schema <copia-aislada>/prisma/schema.prisma
```

Usa Prisma **6.19.3** y pasa una `DATABASE_URL` explícita al subproceso a partir de `NEXLIFT_RELEASE_DATABASE_URL`. La migración `202611300002_diary_activity_quick` es el paso que añade duración, procedencia nutricional, perfil de referencia y la tabla de recetas y comidas guardadas. El historial existente queda intacto. El arranque y el healthcheck solo validan. El job versionado rechaza el modo persistente y las migraciones previas conservan sus barreras de ensayo.

En el primer ensayo, la migración terminó y el arranque posterior rechazó el esquema por comparar contra el catálogo anterior a Coach y Diario. La corrección compone el catálogo declarado con las extensiones exactas que corresponden al cliente generado. El arranque, preflight y contexto Docker usan esa referencia. El ensayo confirma que se siguen rechazando una migración pendiente y un índice ajeno al catálogo.

Esta revisión inspeccionó el repositorio local y ejecutó el job, Prisma y Express en Windows con PostgreSQL 18.4 desechable. La imagen declara Node 24.22.1. El ensayo local usó Node 24.22.0. El contenedor Linux y la configuración efectiva de EasyPanel quedan pendientes de verificación.

## Actualización y recuperación

1. Para un ensayo local, compila la revisión y ejecuta el arnés. Crea un clúster TCP local nuevo, reconstruye Fase 2, carga fixtures, vuelca a un archivo privado y restaura en una segunda base vacía. Ejecuta el mismo entrypoint de migración que declara Docker sobre esa copia.

   ```text
   npm run db:generate
   npm run build
   npm run test:release
   npm run test:release:diary
   ```

2. Para decidir una actualización persistente, concilia primero el catálogo y los checksums reales con la revisión que está desplegada. Obtén un respaldo integral privado y conserva la revisión de arranque y recuperación que le corresponda. Verifica que el respaldo se restaure en una base nueva y comprueba comidas, rutinas, series, preferencias, pasos y conteos. El [runbook de release](RELEASE-V4-RUNBOOK.md) cubre roles, espacio, configuración y el procedimiento de adopción de la baseline. Ese procedimiento sigue pendiente de aprobación y ensayo con una copia autorizada.
3. Una vez aprobado un camino de migración para el entorno persistente, detén o congela las escrituras para la ventana de actualización. Ejecuta el job aprobado una vez. Exige `release:preflight -- current`, `/api/ready` y un smoke de Diario, Entrenamiento y respaldos antes de devolver tráfico. El arnés local compara el contenido de las tablas de Fase 2 y el historial, y confirma que volver a invocar el job deja el mismo estado.
4. Si falla la migración o la validación, conserva base, archivo e historial para diagnóstico y mantén la escritura en pausa. Para recuperar el punto anterior, restaura el respaldo previo en **una base nueva vacía** y verifica el arranque con su revisión compatible antes de cambiar el destino. Una reversión de imagen por sí sola deja el esquema migrado. Si se aceptaron escrituras tras la actualización, consérvalas y concílialas antes del cambio de destino.
5. El dump completo y el respaldo portable tienen fines distintos. Para el dump completo usa `release-recovery.mjs system-dump` y `system-restore` con `NEXLIFT_RECOVERY_DATABASE_URL`, la misma revisión de esquema y un directorio privado. El arnés confirma checksums, historial y restauración Fase 3 en una base vacía. El portable v8 recupera el contenido de una cuenta. Usa primero `/api/backup/import?dryRun=true`. Para reproducir edades y estimaciones en una cuenta destino con otro perfil, revisa también `restoreProfile=true`; el peso, los pasos y los registros de fuerza y cardio se importan con sus datos deportivos.

   Antes de cada comando, proporciona por separado el destino autorizado mediante `NEXLIFT_RECOVERY_DATABASE_URL`. Para `system-dump`, apunta al origen. Para `system-restore`, apunta a una base vacía y conserva el directorio del respaldo. El dump contiene datos sensibles y debe mantenerse cifrado.

   ```text
   node server/deploy/release-recovery.mjs system-dump <directorio-absoluto-privado> --acknowledge-sensitive
   node server/deploy/release-recovery.mjs system-restore <directorio-absoluto-privado> --acknowledge-sensitive
   ```

### Expansión persistente de Diario en EasyPanel

El procedimiento específico parte del catálogo exacto de Coach y las cuatro migraciones anteriores. Los dos SQL originales y el job desechable conservan sus guardas. El plan persistente usa el DDL de las dos revisiones comprobadas por SHA-256, bloquea escrituras concurrentes en las tablas de NexLift durante la transacción y verifica catálogo, historial y huellas de las filas antes de confirmar. El segundo pase comprueba el estado completo y deja el historial intacto.

1. Genera el plan desde el código revisado con su cliente Prisma de Fase 3. Transfiere el plan, ambos scripts y solo la clave pública RSA al administrador del contenedor PostgreSQL. Conserva de forma separada y privada la clave de recuperación.

   ```sh
   node server/deploy/diary-upgrade-plan.mjs > diary-plan.sql
   ```

2. En el contenedor PostgreSQL 17, ejecuta el respaldo con la identidad conciliada del origen. El script usa un snapshot de solo lectura y restaura el dump descifrado en otro clúster sin escucha TCP. Compara esquema y filas de todas las tablas. Ensaya allí el plan dos veces y guarda la prueba vinculada a su SHA-256.

   ```sh
   bash diary-backup-verify.sh "$CLUSTER_ID" recovery-key.public.pem diary-plan.sql
   ```

3. Prepara la imagen nueva y la ventana de cambio. La imagen anterior reconoce un historial de cuatro migraciones y su readiness deja de aprobar al expandir el esquema. Durante el cambio, valida el archivo cifrado y su prueba de restauración con el runner persistente. Después confirma el arranque, `/api/ready` desde el proxy y la versión servida.

   ```sh
   bash diary-apply-verified.sh "$CLUSTER_ID" "$ARCHIVE_NAME" diary-plan.sql
   ```

El archivo queda bajo `PGDATA/nexlift-recovery-diary.*` con permisos privados. Contiene `source.dump.enc`, `key.enc` y sus checksums. Si es necesario recuperar, conserva los archivos, descifra `key.enc` con RSA-OAEP SHA-256 en un entorno privado y usa la frase obtenida con `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000`. Comprueba `archive.sha256` antes de `pg_restore --exit-on-error --single-transaction` en un clúster nuevo. Para repetir la comprobación en una instancia aislada puedes usar `--no-owner --no-privileges`. Para usar esa instancia como destino real, concilia roles, propiedad y permisos antes de conectar el servicio. Conserva cualquier escritura posterior al respaldo para conciliarla antes del cambio de destino.

## Comprobado con datos sintéticos

- Fase 2 → Fase 3 conservó dos entradas de comida, un registro de fuerza con su serie, una sesión de cardio con su tramo, el peso, las preferencias, el día y el acuse de una entrada. También se comprobó el historial anterior y un segundo pase del job.
- En el arranque Express de release, la misma sesión de fuerza siguió apareciendo una sola vez después de editar su duración dos veces y repetir la última corrección. La meta siguió en 2,200 kcal, la referencia diaria se conservó y la sesión de 30 minutos pasó a 138 kcal estimadas.
- El respaldo v8 restauró una receta, una comida guardada, entradas confirmadas, pasos, peso, creatina, meta, perfil de referencia, duración de fuerza y tramos de cardio. El Diario de destino reprodujo las estimaciones de la cuenta de origen. También se verificó una recuperación PostgreSQL completa por separado.
- Los recorridos Edge de Diario cubren EAN‑13 generado, catálogo y dictado simulados, fotos de prueba, teclado emulado, recuperación del borrador tras recarga y pérdida de conexión, transparencia al desplazar y modo opaco. Se usaron proveedores bloqueados o simulados. Hubo cero llamadas a modelos reales.

## Lista breve para iPhone

Usar datos de prueba en un origen HTTPS de confianza. Repetir cada punto en Safari y en la PWA instalada.

- [ ] Cámara trasera. Abrir «Tomar foto», confirmar el encuadre y comprobar una denegación de permiso y la salida manual.
- [ ] Código de barras. Leer el EAN de un envase real, verificar los dígitos y la opción de escribirlos o capturar la etiqueta.
- [ ] Galería y orientación. Seleccionar una foto vertical y otra horizontal. Verificar giro y vista previa, incluido HEIC si el dispositivo lo entrega.
- [ ] Dictado. Comprobar permiso del micrófono, transcripción en español de México, edición del texto y alternativa manual.
- [ ] Teclado. Editar cantidad y macros al final del panel. Confirmar que el campo y la acción quedan accesibles al abrir y cerrar el teclado.
- [ ] Borrador. Ir a segundo plano con cambios sin confirmar, volver, comprobar porciones, fecha y comida, y confirmar una sola vez.
- [ ] Liquid Glass. Desplazar Diario con contenido claro y oscuro bajo la barra y abrir «Registrar». Repetir con «Reducir transparencia» en Apariencia.

## GPT‑6 Luna

Queda sin verificar que la clave y el proyecto efectivos tengan acceso a GPT‑6 Luna. La precisión del modelo en ingredientes y porciones también queda sin medir. Las respuestas simuladas solo verifican la integración y la revisión editable.
