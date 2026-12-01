# Fotos de comidas en el Diario

El panel **Registrar** incluye cámara, galería, catálogo y captura manual. La vista previa pide confirmación antes de compartir la imagen con OpenAI. El resultado estima ingredientes, preparación visible y porciones. En la revisión se pueden ajustar las cantidades, elegir el alimento del catálogo o aportar valores por peso de referencia. La confirmación guarda todos los ingredientes juntos con las mismas entradas y respaldos del Diario.

## Configuración del servidor

El escáner usa la clave `OPENAI_API_KEY` que ya utiliza NexLift. `NEXLIFT_DIARY_PHOTO_ENABLED=false` permite deshabilitar el análisis de fotos y `NEXLIFT_DIARY_PHOTO_MODEL` permite cambiar únicamente el modelo del escáner. El valor predeterminado es `gpt-6-luna`, con entrada de imagen y salidas estructuradas en Responses. [Ficha de GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

El navegador prepara un JPEG a partir de la foto seleccionada. El backend valida firma, formato, tamaño y dimensiones, y vuelve a codificar los píxeles para eliminar EXIF, GPS y otros metadatos. La imagen se procesa en memoria y se envía a Responses con `store: false`. El registro, la telemetría y los respaldos de NexLift excluyen la foto. La retención del proveedor depende de los controles aplicables a la cuenta de OpenAI. [Controles de datos de OpenAI](https://developers.openai.com/api/docs/guides/your-data)

La selección de archivos acepta JPG, PNG y WebP. También admite HEIC/HEIF cuando el navegador puede decodificarlo. El archivo original admite hasta 25 MB en el navegador y la imagen preparada, hasta 6 MB en la API. El borrador de revisión se conserva por cuenta, fecha y comida en la sesión de la pestaña. La confirmación necesita conexión y se puede reintentar con los mismos datos.

## Verificación local

```sh
npm run test:client
npm run test:server
npm run test:diary-photo --workspace nexlift-server
npm run build
node server/test/diary-browser.mjs phase2
```

El recorrido usa Edge a 390 × 844, PostgreSQL desechable, fotos públicas locales y respuestas predefinidas. El servidor de prueba inyecta proveedores simulados y bloquea red externa. Las capturas se guardan en [fase-2-capturas](fase-2-capturas). [Créditos de las fotos](../server/test/fixtures/meal-photos/README.md)

En iPhone físico quedan por comprobar la apertura de cámara y galería, permisos, fotos HEIC y sus orientaciones, y el regreso al borrador después de que Safari o la PWA instalada pasan a segundo plano.
