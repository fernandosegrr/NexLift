# Actividad y registro rápido en NexLift

## Diario y Progreso

- Diario usa el ID de cada registro de fuerza y cada sesión de cardio dentro del día civil de Ciudad de México. El historial de fuerza guarda un registro por ejercicio. La duración se refiere a ese ejercicio. En cardio, una corrección de duración se reparte proporcionalmente entre sus tramos. Una sesión sin los datos necesarios figura como «Sin datos». Los pasos se guardan como indicador de movimiento.
- La ingesta procede de alimentos confirmados. La meta manual, el gasto de referencia y el gasto estimado por sesión se muestran por separado. Editar actividad conserva la meta. En Diario → Personalizar diario se puede habilitar la referencia diaria con la estatura, una ecuación y el nivel habitual de actividad. También requiere una fecha de nacimiento en el perfil y el peso de Cuerpo en la fecha consultada o el último anterior.
- La referencia diaria usa DRI 2023 para personas de 19 años en adelante. La estimación por sesión usa los Compendios 2024 de adultos y mayores de 60 años con sus respectivas bases de oxígeno. Fuerza usa resistencia de referencia, bicicleta usa la referencia estacionaria y la caminadora requiere velocidad e inclinación compatible con la referencia. El valor es una estimación bruta de la sesión. Los menores de 19 años usan el modo informativo con registros, sesiones y pasos. [Ecuaciones DRI 2023](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html) · [Compendio de adultos](https://pacompendium.com/adult-compendium/) · [Compendio de mayores de 60](https://pacompendium.com/older-adult-compendium/).
- Progreso → Nutrición muestra cada semana de lunes a domingo. Un guion representa un día sin registros para la métrica y un punto indica un cero registrado. Al tocar un día se muestran los datos disponibles, incluidos minutos, pasos y macros. La fecha del registro de peso puede consultarse sin imputar peso a días vacíos.

## Registrar

- Código de barras permite leer con cámara o escribir el GTIN del envase. El lector ZXing se descarga al solicitar la cámara y decodifica dentro del navegador. Para buscar, el servidor envía únicamente el código a Open Food Facts. Si el catálogo no tiene valores completos por peso, la captura por etiqueta queda disponible. Para una etiqueta expresada por volumen se necesita el equivalente en gramos de la referencia. La entrada conserva la base nutricional, la fuente y, cuando está disponible, el código. [API de productos de Open Food Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/v2/products/get-product-by-code/) · [ZXing Browser](https://github.com/zxing-js/browser).
- Varios alimentos, foto, código, guardadas y dictado conducen a una revisión de porciones. Una confirmación guarda hasta 12 alimentos en la comida y fecha elegidas. Los reintentos de una confirmación usan el mismo identificador. El navegador conserva el borrador sin imágenes en la sesión de la pestaña.
- Una comida guardada conserva la lista completa. Una receta puede rendir varias porciones y al repetirla se propone una porción editable. Ambas conservan los valores nutricionales que se usaron al guardarlas.
- Dictado solicita voz en español de México si el navegador ofrece esa función. La transcripción se puede editar antes de pasar a la revisión. Admite cantidades y expresiones como «150 g de arroz blanco; 2 piezas de tortilla de maíz». Para piezas y tazas, el usuario completa el peso por unidad. El navegador puede usar su propio servicio de voz. También se puede escribir la lista o usar captura manual. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API).

## Esquema y configuración

- La migración aditiva `202611300002_diary_activity_quick` añade `WorkoutLog.durationMin`, `DiaryEntry.source`, `DiaryEntry.barcode`, `DiaryPreferences.energyProfile` y `DiaryMealTemplate`. La duración de cardio utiliza los tramos existentes.
- El respaldo portátil v8 incluye esos campos y las comidas guardadas. Se pueden restaurar v4–v7 y los formatos legacy ya admitidos. Al restaurar un respaldo anterior se mantienen las extensiones que el archivo antiguo no conocía.
- `NEXLIFT_DIARY_PRODUCTS_ENABLED=false` desactiva la consulta externa y deja disponible la etiqueta. La consulta está disponible por defecto sin clave. Las pruebas inyectan un catálogo simulado y bloquean el tráfico externo, incluso si hay credenciales en la máquina.

## Verificación local

```text
npm run db:generate
npm run test:client
npm run test:frontend
npm run test:server
npm run test:backend
npm run test:diary-quick --workspace nexlift-server
npm run test:diary-photo --workspace nexlift-server
npm run build
npm run check:bundle
node server/test/diary-browser.mjs phase3
node server/test/diary-browser.mjs phase3-photo
node server/test/diary-browser.mjs phase3-training
```

Los recorridos usan Edge y PostgreSQL desechable. Se revisa un EAN-13 generado
como flujo de video, productos simulados, una transcripción simulada y fotos
de prueba con respuestas simuladas. Las capturas se guardan en
[fase-3-capturas](fase-3-capturas/). Cámara trasera, permisos, dictado, galería,
teclado y comportamiento en segundo plano requieren Safari y la PWA instalada
en un iPhone físico.
