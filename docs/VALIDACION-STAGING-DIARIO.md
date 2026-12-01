# Validación de staging de NexLift

**1 de diciembre de 2026 · Candidata aprobada en el ensayo local. Build Linux de b868cac confirmado. Arranque en EasyPanel pendiente.**

## Enlace HTTPS y configuración

El enlace proporcionado sirve una aplicación NexLift por HTTPS. El 1 de diciembre, `GET /`, `GET /api/health` y `GET /api/ready` respondieron HTTP 200. La API indicó `ok` y `ready`, respectivamente. El service worker se identificó como `v4.0-availability-1` y la ruta `GET /api/diary/2026-12-01` devolvió 404. La candidata de Diario identifica su service worker como `v4.0-diary-activity-phase3`. Las consultas al enlace fueron de lectura. [Enlace HTTPS comprobado](https://postgres-nexlift.d6cr6o.easypanel.host/).

Se revisó la configuración documentada en el repositorio. Los dos Dockerfiles de release declaran `node deploy/release-http.mjs` como comando HTTP y `node deploy/release-migrate.mjs` como entrypoint del job separado. El build genera Prisma. El job valida la identidad desechable y ejecuta `prisma migrate deploy`. El healthcheck de la imagen ejecuta `node deploy/http-healthcheck.mjs` y exige HTTP 200 con estado `ready`.

| Uso | Variables por nombre |
| --- | --- |
| Runtime | `NODE_ENV`, `NEXLIFT_HTTP_TRANSPORT`, `NEXLIFT_RELEASE_MODE`, `NEXLIFT_REPLICAS`, `NEXLIFT_RELEASE_DATABASE_URL`, `JWT_SECRET` |
| Red y proxy | `PORT`, `NEXLIFT_BIND_HOST`, `NEXLIFT_TRUSTED_PROXY_CIDRS`, `CORS_ORIGIN` cuando corresponda |
| Job desechable | `NEXLIFT_RELEASE_MODE`, `NEXLIFT_RELEASE_DATABASE_URL`, `NEXLIFT_DISPOSABLE_MARKER` |
| Opciones sujetas al gate | `NEXLIFT_OFFLINE_SYNC_ENABLED`, `NEXLIFT_CONFLICT_RESOLUTION_ENABLED`, `NEXLIFT_WEB_SESSION_REHEARSAL`, `NEXLIFT_BACKUP_PRUNE_ENABLED` |

Queda pendiente revisar la configuración efectiva o una exportación redactada de EasyPanel. Debe mostrar el comando, el destino privado y rol de PostgreSQL, los nombres de variables, el puerto del upstream, la red del proxy, la sonda y el comportamiento de retirada de tráfico. La comprobación de PostgreSQL se debe ejecutar desde staging. La red universitaria bloquea la conexión directa desde el equipo del usuario. El job de ensayo exige loopback y marcadores de una base nueva, como en el arnés Docker con espacio de red compartido.

## Comandos y resultados de la candidata

| Comando | Resultado |
| --- | --- |
| `npm run test:release:diary` | Aprobado en Windows y PostgreSQL 18.4 desechable. La copia salió de un volcado de Fase 2 con fixtures. El job aplicó solo Fase 3 y el segundo pase dejó intactos los datos y el historial. |
| `node server/deploy/http-healthcheck.mjs` | Aprobado mediante el arnés, directo contra Express y contra el proxy de loopback en otro puerto. También respondió `/api/health` por el proxy. |
| `npm run test:release` | 9 pruebas aprobadas. |
| `npm run lint:release` | 14 archivos, sin errores ni advertencias. |
| `node server/test/diary-browser.mjs phase3-photo` | Aprobado en Edge con fotos y resultados simulados. |
| `node server/test/diary-browser.mjs phase3-training` | Aprobado en Edge para Diario, serie con temporizador y modo opaco. |
| `npm run test:release:docker` con `NEXLIFT_DOCKER_REHEARSAL` | Bloqueado en `docker info` porque el equipo carece de un motor Docker y WSL está ausente. La política de ejecución bloqueó el arranque de la VM Linux portátil. El ensayo Docker local queda pendiente. El build Linux de b868cac sí terminó en EasyPanel posteriormente. |

El arnés conserva las comidas, el registro de fuerza y su serie, la sesión de cardio y su tramo, el peso y las preferencias. Verifica Diario y Entrenamiento a través del proxy local, mantiene la meta al corregir duración y restaura un respaldo v8 con receta, comida guardada, datos de actividad y preferencias en una segunda cuenta sintética. También comprueba la recuperación de un dump completo en otra base vacía. **Cero llamadas a modelos reales y cero escrituras en producción.**

Con un motor Linux disponible, los comandos de build son:

```text
docker build -f Dockerfile.release --target runtime -t nexlift:staging-candidate .
docker build -f Dockerfile.release --target migration-job -t nexlift:staging-migration .
```

En el ensayo de despliegue, haz el volcado y la restauración inicial según el [procedimiento de actualización y recuperación](REVISION-FINAL-DIARIO.md). Ejecuta el job contra la copia desechable, repítelo y comprueba `/api/ready` desde la red del proxy de EasyPanel antes de habilitar el recorrido.

## Safari y PWA instalada

El recorrido con mocks queda verificado en Edge local. Para compartirlo en iPhone hace falta una URL HTTPS que sirva esta candidata con proveedores simulados. Repite en Safari y en la PWA instalada:

- Cámara trasera, permisos y salida manual.
- Código de barras de un envase real y alternativa escrita.
- Galería con fotos vertical y horizontal, incluida orientación HEIC si se ofrece.
- Teclado sobre porciones y macros, con la confirmación accesible.
- Dictado, permiso del micrófono y edición del texto.
- Borrador, fecha y comida al volver del segundo plano.
- Liquid Glass durante el scroll y cambio a superficies opacas.

## Pendientes para producción

Conciliar el esquema e historial de Prisma de la base real, aprobar el camino de migración persistente y completar la validación en iPhone. El acceso efectivo de la clave y proyecto a GPT‑6 Luna y la precisión en ingredientes y porciones siguen sin verificar.

## Seguimiento del despliegue en EasyPanel

El log del commit `b868cac` confirma que EasyPanel construyó la imagen Linux. El
proceso HTTP del 1 de diciembre registró tres `startup_failed` con el código
genérico `STARTUP_DEPENDENCY_FAILED`. En PostgreSQL desechable se reprodujo ese
mismo código al arrancar con una migración de Diario pendiente. La corrección
local registra `MIGRATIONS_PENDING` en el arranque y en el preflight. El log
original por sí solo no identifica la causa exacta de los tres intentos.

La imagen también conservaba la poda de todas las dependencias opcionales.
La corrección local copia los paquetes nativos de Sharp desde el builder Linux
y comprueba la generación de un JPEG antes de dar por terminada la imagen.

Para confirmar el historial, ejecutar esta consulta de solo lectura desde
EasyPanel contra la base que usa el servicio. Devuelve únicamente los nombres
de dos migraciones y si constan aplicadas.

```sql
BEGIN READ ONLY;
WITH required(migration_name) AS (
  VALUES ('202611300001_diary'), ('202611300002_diary_activity_quick')
)
SELECT r.migration_name, EXISTS (
  SELECT 1 FROM public._prisma_migrations AS p
  WHERE p.migration_name = r.migration_name
    AND p.finished_at IS NOT NULL AND p.rolled_back_at IS NULL
) AS applied
FROM required AS r;
COMMIT;
```

La consulta ejecutada en EasyPanel devolvió `false` para ambas migraciones.
El arnés local también reproduce el salto desde una base con Coach y sin Diario.
Restaura un volcado sintético en una base nueva, aplica las dos migraciones y
verifica que quedaron intactos usuarios, entrenamientos, cardio, peso y Coach.
Comprueba readiness y que el segundo pase del job no cambia el historial.

Para volver a desplegar falta verificar un respaldo restaurable de la base real
y aprobar el procedimiento de migración persistente. La consulta no cambia el
historial. El job ensayado se limita a bases desechables.

La consulta posterior desde el contenedor de NexLift confirmó PostgreSQL 17,
catálogo de Coach exacto y cuatro migraciones aplicadas. Tras la autorización,
se obtuvo un respaldo cifrado mediante snapshot de solo lectura. Una segunda
instancia de PostgreSQL 17 restauró las 23 tablas con huellas y esquema iguales.
En esa instancia se ejecutó dos veces el [plan persistente](REVISION-FINAL-DIARIO.md#expansión-persistente-de-diario-en-easypanel).
El primer pase preservó el historial anterior y las filas. El segundo confirmó
el catálogo listo sin volver a aplicar cambios. Se verificó el rol propietario
en la consola de PostgreSQL. La base activa seguía con cuatro migraciones al
cerrar el ensayo de recuperación.

La candidata con los paquetes nativos de Sharp pasó la comprobación Linux,
incluidos Docker, migración desechable, readiness, reinicio y cierre de Express y
Fastify. [Ejecución de GitHub Actions](https://github.com/fernandosegrr/NexLift/actions/runs/46681459040).
