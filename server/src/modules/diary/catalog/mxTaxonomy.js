// Taxonomía y sinónimos curados de México mapeados a FDC IDs verificados de
// USDA FoodData Central (Foundation Foods 2026-10-29 y SR Legacy 2018-04, CC0 1.0).
// Nunca se inventan nutrientes: solo se traducen nombres, sinónimos, preparaciones
// y notas transparentes de referencia sobre los valores analíticos oficiales.

export const MX_CURATED_BY_FDC_ID = new Map([
    // --- 1. Tortilla de maíz y derivados ---
    [2758997, {
        nameEs: 'Tortilla de maíz',
        aliases: ['tortilla de maiz', 'tortillas de maiz', 'tortilla', 'tortillas', 'tortilla de maiz nixtamalizado'],
        preparation: 'lista para comer',
        popularityRank: 100,
    }],
    [175036, {
        nameEs: 'Tortilla de maíz (con porción por pieza)',
        aliases: ['tortilla de maiz', 'tortillas de maiz', 'tortilla', 'tortilla pieza'],
        preparation: 'lista para comer',
        popularityRank: 98,
    }],
    [173241, {
        nameEs: 'Tortilla de maíz sin sal añadida',
        aliases: ['tortilla de maiz sin sal', 'tortillas de maiz', 'tortilla'],
        preparation: 'lista para comer',
        popularityRank: 90,
    }],
    [169829, {
        nameEs: 'Tortilla de maíz azul',
        aliases: ['tortilla azul', 'tortilla de maiz azul', 'tortillas azules'],
        preparation: 'lista para comer',
        popularityRank: 84,
    }],
    [167525, {
        nameEs: 'Tostada de maíz',
        aliases: ['tostadas de maiz', 'tostada', 'tostadas'],
        preparation: 'horneada / tostada',
        popularityRank: 88,
    }],
    [167535, {
        nameEs: 'Tortilla de harina de trigo',
        aliases: ['tortilla de harina', 'tortillas de harina'],
        preparation: 'lista para comer',
        popularityRank: 92,
    }],

    // --- 2. Bolillo / pan blanco de corteza crujiente (referencia transparente USDA) ---
    [172795, {
        nameEs: 'Bolillo / pan blanco francés (pieza, ref. USDA)',
        aliases: ['bolillo', 'bolillos', 'telera', 'pan frances', 'pan blanco crujiente', 'birote'],
        preparation: 'horneado',
        popularityRank: 96,
        referenceNote: 'Referencia analítica USDA (Rolls, french; 1 pieza = 38 g). Ajusta el peso en gramos si tu bolillo de panadería es más grande (~60–75 g).',
    }],
    [175031, {
        nameEs: 'Bolillo grande / pan blanco de corteza dura (ref. USDA)',
        aliases: ['bolillo', 'bolillos', 'bolillo grande', 'birote', 'pan de corteza dura', 'telera'],
        preparation: 'horneado',
        popularityRank: 94,
        referenceNote: 'Referencia analítica USDA (Rolls, hard / kaiser; 1 pieza = 57 g), perfil cercano a bolillo tradicional mexicano.',
    }],
    [172675, {
        nameEs: 'Pan blanco francés / baguete (ref. USDA)',
        aliases: ['pan frances', 'baguette', 'bolillo', 'pan blanco'],
        preparation: 'horneado',
        popularityRank: 80,
    }],
    [172818, {
        nameEs: 'Pan de caja blanco',
        aliases: ['pan blanco', 'pan de caja', 'pan de molde'],
        preparation: 'horneado',
        popularityRank: 85,
    }],
    [172688, {
        nameEs: 'Pan de caja integral',
        aliases: ['pan integral', 'pan de trigo integral'],
        preparation: 'horneado',
        popularityRank: 88,
    }],

    // --- 3. Frijoles (refritos y cocidos) ---
    [167666, {
        nameEs: 'Frijoles refritos (estilo restaurante mexicano)',
        aliases: ['frijoles refritos', 'frijol refrito', 'frijoles refritos caseros'],
        preparation: 'cocido / refrito',
        popularityRank: 98,
    }],
    [2758984, {
        nameEs: 'Frijoles refritos bayos / pintos (enlatados)',
        aliases: ['frijoles refritos', 'frijol refrito', 'frijoles bayos refritos', 'frijoles pintos refritos'],
        preparation: 'enlatado / refrito',
        popularityRank: 95,
    }],
    [2758985, {
        nameEs: 'Frijoles refritos vegetarianos (sin manteca, enlatados)',
        aliases: ['frijoles refritos', 'frijoles refritos sin manteca', 'frijoles refritos vegetarianos'],
        preparation: 'enlatado / refrito',
        popularityRank: 92,
    }],
    [173735, {
        nameEs: 'Frijol negro cocido (hervido sin sal)',
        aliases: ['frijoles negros', 'frijol negro', 'frijoles de la olla', 'frijoles cocidos'],
        preparation: 'cocido',
        popularityRank: 96,
    }],
    [173734, {
        nameEs: 'Frijol negro crudo (seco)',
        aliases: ['frijoles negros crudos', 'frijol negro seco'],
        preparation: 'crudo',
        popularityRank: 80,
    }],
    [175200, {
        nameEs: 'Frijol pinto / bayo cocido (hervido sin sal)',
        aliases: ['frijoles pintos', 'frijoles bayos', 'frijoles de la olla', 'frijoles cocidos'],
        preparation: 'cocido',
        popularityRank: 94,
    }],
    [175199, {
        nameEs: 'Frijol pinto / bayo crudo (seco)',
        aliases: ['frijol pinto crudo', 'frijol bayo crudo', 'frijoles secos'],
        preparation: 'crudo',
        popularityRank: 78,
    }],

    // --- 4. Bistec de res / arrachera / carne molida ---
    [168649, {
        nameEs: 'Bistec de res magro (pulpa negra / top round), asado a la parrilla',
        aliases: ['bistec', 'bistec de res', 'bistec asado', 'bistec a la plancha', 'carne asada', 'pulpa negra'],
        preparation: 'asado',
        popularityRank: 99,
    }],
    [171757, {
        nameEs: 'Bistec de res magro (pulpa negra / top round), crudo',
        aliases: ['bistec', 'bistec de res', 'bistec crudo', 'carne de res cruda', 'pulpa negra cruda'],
        preparation: 'crudo',
        popularityRank: 95,
    }],
    [174774, {
        nameEs: 'Arrachera / falda de res magra, asada',
        aliases: ['arrachera', 'bistec arrachera', 'carne asada', 'falda de res'],
        preparation: 'asado',
        popularityRank: 92,
    }],
    [174776, {
        nameEs: 'Arrachera / falda de res magra, cruda',
        aliases: ['arrachera cruda', 'falda de res cruda', 'bistec crudo'],
        preparation: 'crudo',
        popularityRank: 86,
    }],
    [171793, {
        nameEs: 'Carne molida de res 90/10, cocida en sartén',
        aliases: ['carne molida', 'molida de res', 'picadillo res'],
        preparation: 'cocido',
        popularityRank: 92,
    }],
    [2514743, {
        nameEs: 'Carne molida de res 90/10, cruda',
        aliases: ['carne molida cruda', 'molida de res cruda'],
        preparation: 'crudo',
        popularityRank: 88,
    }],
    [2514744, {
        nameEs: 'Carne molida de res 80/20, cruda',
        aliases: ['carne molida 80 20', 'molida de res'],
        preparation: 'crudo',
        popularityRank: 84,
    }],

    // --- 5. Milanesa (res/ternera y pollo empanizado, ref. transparente USDA) ---
    [175271, {
        nameEs: 'Milanesa de res / ternera magra empanizada, frita en sartén (ref. USDA)',
        aliases: ['milanesa', 'milanesa de res', 'milanesa empanizada', 'milanesa frita', 'escalopa empanizada'],
        preparation: 'frito / empanizado',
        popularityRank: 96,
        referenceNote: 'Referencia analítica USDA (Veal top round, lean only, pan-fried, breaded). Para milanesa casera con cantidades exactas, puedes registrarla como receta.',
    }],
    [173819, {
        nameEs: 'Milanesa de res / ternera empanizada con grasa, frita en sartén (ref. USDA)',
        aliases: ['milanesa', 'milanesa de res', 'milanesa frita'],
        preparation: 'frito / empanizado',
        popularityRank: 90,
        referenceNote: 'Referencia analítica USDA (Veal top round, lean and fat, pan-fried, breaded).',
    }],
    [171514, {
        nameEs: 'Milanesa / tiras de pechuga de pollo empanizadas, cocidas (ref. USDA)',
        aliases: ['milanesa de pollo', 'milanesa', 'pechuga empanizada', 'pollo empanizado'],
        preparation: 'cocido / empanizado',
        popularityRank: 94,
        referenceNote: 'Referencia analítica USDA (Chicken breast tenders, breaded, cooked). Si la fríes con aceite adicional, registra el aceite aparte o como receta.',
    }],
    [171515, {
        nameEs: 'Milanesa / tiras de pechuga de pollo empanizadas, crudas (ref. USDA)',
        aliases: ['milanesa de pollo cruda', 'milanesa cruda', 'pollo empanizado crudo'],
        preparation: 'crudo / empanizado',
        popularityRank: 85,
        referenceNote: 'Referencia analítica USDA (Chicken breast tenders, breaded, uncooked).',
    }],

    // --- 6. Chorizo ---
    [746781, {
        nameEs: 'Chorizo de cerdo, frito en sartén',
        aliases: ['chorizo', 'chorizo de puerco', 'chorizo frito', 'chorizo cocido', 'longaniza'],
        preparation: 'frito',
        popularityRank: 98,
    }],
    [173859, {
        nameEs: 'Chorizo de cerdo, crudo',
        aliases: ['chorizo', 'chorizo crudo', 'chorizo de puerco crudo', 'longaniza cruda'],
        preparation: 'crudo',
        popularityRank: 93,
    }],

    // --- 7. Pechuga de pollo (asada, cocida, cruda) y muslo ---
    [171534, {
        nameEs: 'Pechuga de pollo sin piel ni hueso, asada a la parrilla',
        aliases: ['pechuga de pollo', 'pechuga asada', 'pollo asado', 'pechuga a la plancha', 'pollo'],
        preparation: 'asado',
        popularityRank: 100,
    }],
    [331960, {
        nameEs: 'Pechuga de pollo sin piel ni hueso, cocida / guisada',
        aliases: ['pechuga de pollo', 'pechuga cocida', 'pollo cocido', 'pechuga deshebrada'],
        preparation: 'cocido',
        popularityRank: 97,
    }],
    [2646170, {
        nameEs: 'Pechuga de pollo sin piel ni hueso, cruda',
        aliases: ['pechuga de pollo cruda', 'pechuga cruda', 'pollo crudo', 'pechuga de pollo'],
        preparation: 'crudo',
        popularityRank: 96,
    }],
    [171477, {
        nameEs: 'Pechuga de pollo sin piel, rostizada / al horno',
        aliases: ['pechuga rostizada', 'pollo rostizado', 'pechuga al horno', 'pechuga de pollo'],
        preparation: 'horneado',
        popularityRank: 91,
    }],
    [172388, {
        nameEs: 'Muslo de pollo sin piel, rostizado / asado',
        aliases: ['muslo de pollo', 'pollo muslo', 'pierna y muslo'],
        preparation: 'horneado',
        popularityRank: 88,
    }],

    // --- 8. Atún (agua, aceite, fresco) ---
    [334194, {
        nameEs: 'Atún claro en agua, enlatado y escurrido',
        aliases: ['atun', 'atun en agua', 'lata de atun', 'atun escurrido', 'atun enlatado'],
        preparation: 'enlatado',
        popularityRank: 100,
    }],
    [171986, {
        nameEs: 'Atún claro en agua sin sal, escurrido (SR Legacy)',
        aliases: ['atun en agua', 'atun sin sal', 'atun'],
        preparation: 'enlatado',
        popularityRank: 92,
    }],
    [173708, {
        nameEs: 'Atún claro en aceite, enlatado y escurrido',
        aliases: ['atun en aceite', 'atun', 'lata de atun en aceite'],
        preparation: 'enlatado',
        popularityRank: 94,
    }],
    [172006, {
        nameEs: 'Atún fresco (aleta amarilla), cocido a la plancha',
        aliases: ['atun fresco', 'medallon de atun', 'filete de atun', 'atun sellado'],
        preparation: 'asado',
        popularityRank: 88,
    }],

    // --- 9. Arroz (blanco e integral, cocido y crudo) ---
    [168878, {
        nameEs: 'Arroz blanco de grano largo, cocido',
        aliases: ['arroz cocido', 'arroz blanco cocido', 'arroz blanco', 'arroz'],
        preparation: 'cocido',
        popularityRank: 100,
    }],
    [168877, {
        nameEs: 'Arroz blanco de grano largo, crudo',
        aliases: ['arroz crudo', 'arroz blanco crudo', 'arroz seco'],
        preparation: 'crudo',
        popularityRank: 94,
    }],
    [169704, {
        nameEs: 'Arroz integral de grano largo, cocido',
        aliases: ['arroz integral cocido', 'arroz integral', 'arroz cocido'],
        preparation: 'cocido',
        popularityRank: 93,
    }],
    [169703, {
        nameEs: 'Arroz integral de grano largo, crudo',
        aliases: ['arroz integral crudo', 'arroz integral seco'],
        preparation: 'crudo',
        popularityRank: 85,
    }],

    // --- 10. Jitomate (tomate rojo) y tomate verde ---
    [170457, {
        nameEs: 'Jitomate rojo maduro, crudo',
        aliases: ['jitomate', 'jitomates', 'tomate rojo', 'jitomate bola', 'jitomate saladet', 'tomate'],
        preparation: 'crudo',
        popularityRank: 100,
    }],
    [2727582, {
        nameEs: 'Tomate verde / tomatillo, crudo',
        aliases: ['tomate verde', 'tomatillo', 'miltomate'],
        preparation: 'crudo',
        popularityRank: 90,
    }],

    // --- 11. Sandía (completa SR Legacy + parcial real Foundation para transparencia) ---
    [167765, {
        nameEs: 'Sandía, cruda',
        aliases: ['sandia', 'sandias', 'fruta sandia'],
        preparation: 'crudo',
        popularityRank: 100,
    }],
    [2747675, {
        nameEs: 'Sandía sin semilla (pulpa, datos analíticos parciales USDA Foundation)',
        aliases: ['sandia sin semilla', 'sandia'],
        preparation: 'crudo',
        popularityRank: 45,
        referenceNote: 'Registro USDA Foundation con análisis parcial (energía, carbohidratos y grasas no determinados en laboratorio). Usa "Sandía, cruda" para macros completos.',
    }],

    // --- 12. Yogur griego y yogur natural ---
    [330137, {
        nameEs: 'Yogur griego natural sin grasa (0%)',
        aliases: ['yogur griego', 'yogurt griego', 'yogur griego sin grasa', 'yogur griego natural', 'yogurt'],
        preparation: 'listo para comer',
        popularityRank: 100,
    }],
    [170903, {
        nameEs: 'Yogur griego natural bajo en grasa',
        aliases: ['yogur griego', 'yogurt griego', 'yogur griego bajo en grasa', 'yogur griego semidescremado'],
        preparation: 'listo para comer',
        popularityRank: 96,
    }],
    [2259794, {
        nameEs: 'Yogur griego natural entero',
        aliases: ['yogur griego', 'yogurt griego', 'yogur griego entero'],
        preparation: 'listo para comer',
        popularityRank: 95,
    }],
    [2259793, {
        nameEs: 'Yogur natural entero',
        aliases: ['yogur natural', 'yogurt natural'],
        preparation: 'listo para comer',
        popularityRank: 88,
    }],

    // --- Básicos cotidianos de México (alta frecuencia) ---
    [171287, { nameEs: 'Huevo entero fresco, crudo', aliases: ['huevo', 'huevo crudo', 'blanquillo'], preparation: 'crudo', popularityRank: 96 }],
    [173424, { nameEs: 'Huevo cocido (duro)', aliases: ['huevo cocido', 'huevo duro', 'huevo hervido', 'huevo'], preparation: 'cocido', popularityRank: 98 }],
    [172187, { nameEs: 'Huevo revuelto', aliases: ['huevo revuelto', 'huevos revueltos', 'huevo'], preparation: 'cocido', popularityRank: 95 }],
    [173423, { nameEs: 'Huevo estrellado / frito', aliases: ['huevo estrellado', 'huevo frito', 'huevos estrellados'], preparation: 'frito', popularityRank: 93 }],
    [747997, { nameEs: 'Clara de huevo fresca, cruda', aliases: ['clara de huevo', 'claras de huevo', 'claras'], preparation: 'crudo', popularityRank: 94 }],
    [173904, { nameEs: 'Avena en hojuelas, cruda / seca', aliases: ['avena', 'avena seca', 'avena cruda', 'hojuelas de avena'], preparation: 'seco', popularityRank: 98 }],
    [173905, { nameEs: 'Avena cocida con agua (sin sal)', aliases: ['avena cocida', 'avena con agua'], preparation: 'cocido', popularityRank: 92 }],
    [171705, { nameEs: 'Aguacate Hass, crudo', aliases: ['aguacate', 'aguacate hass', 'palta'], preparation: 'crudo', popularityRank: 99 }],
    [173944, { nameEs: 'Plátano, crudo', aliases: ['platano', 'platano tabasco', 'banana', 'banano'], preparation: 'crudo', popularityRank: 99 }],
    [1750341, { nameEs: 'Manzana gala con cáscara, cruda', aliases: ['manzana', 'manzana roja', 'manzana gala'], preparation: 'crudo', popularityRank: 95 }],
    [746771, { nameEs: 'Naranja, cruda', aliases: ['naranja', 'naranjas'], preparation: 'crudo', popularityRank: 94 }],
    [169926, { nameEs: 'Papaya, cruda', aliases: ['papaya', 'papaya maradol'], preparation: 'crudo', popularityRank: 95 }],
    [169910, { nameEs: 'Mango, crudo', aliases: ['mango', 'mango ataulfo', 'mango manila'], preparation: 'crudo', popularityRank: 95 }],
    [2346398, { nameEs: 'Piña, cruda', aliases: ['pina', 'pina fresca'], preparation: 'crudo', popularityRank: 94 }],
    [2346409, { nameEs: 'Fresa, cruda', aliases: ['fresa', 'fresas', 'frutilla'], preparation: 'crudo', popularityRank: 94 }],
    [173044, { nameEs: 'Guayaba, cruda', aliases: ['guayaba', 'guayabas'], preparation: 'crudo', popularityRank: 90 }],
    [746770, { nameEs: 'Melón cantaloupe / chino, crudo', aliases: ['melon', 'melon chino'], preparation: 'crudo', popularityRank: 90 }],
    [167750, { nameEs: 'Tuna (fruta de nopal), cruda', aliases: ['tuna', 'tunas', 'tuna verde'], preparation: 'crudo', popularityRank: 88 }],
    [168155, { nameEs: 'Limón verde mexicano, crudo', aliases: ['limon', 'limones', 'limon verde'], preparation: 'crudo', popularityRank: 92 }],
    [168571, { nameEs: 'Nopal, crudo', aliases: ['nopal', 'nopales', 'nopal crudo'], preparation: 'crudo', popularityRank: 92 }],
    [169388, { nameEs: 'Nopal cocido (sin sal)', aliases: ['nopales cocidos', 'nopal asado', 'nopales', 'nopal'], preparation: 'cocido', popularityRank: 94 }],
    [170402, { nameEs: 'Chayote, crudo', aliases: ['chayote', 'chayotes'], preparation: 'crudo', popularityRank: 88 }],
    [170403, { nameEs: 'Chayote cocido (hervido sin sal)', aliases: ['chayote cocido', 'chayote hervido', 'chayote'], preparation: 'cocido', popularityRank: 90 }],
    [169291, { nameEs: 'Calabacita / calabaza italiana, cruda', aliases: ['calabacita', 'calabacitas', 'calabaza', 'zucchini'], preparation: 'crudo', popularityRank: 92 }],
    [169292, { nameEs: 'Calabacita / calabaza italiana, cocida', aliases: ['calabacita cocida', 'calabacitas cocidas', 'calabacita'], preparation: 'cocido', popularityRank: 92 }],
    [170073, { nameEs: 'Jícama, cruda', aliases: ['jicama', 'jicamas'], preparation: 'crudo', popularityRank: 92 }],
    [747447, { nameEs: 'Brócoli, crudo', aliases: ['brocoli', 'brocoli crudo'], preparation: 'crudo', popularityRank: 92 }],
    [169967, { nameEs: 'Brócoli cocido (hervido sin sal)', aliases: ['brocoli cocido', 'brocoli al vapor', 'brocoli'], preparation: 'cocido', popularityRank: 95 }],
    [168462, { nameEs: 'Espinaca, cruda', aliases: ['espinaca', 'espinacas'], preparation: 'crudo', popularityRank: 92 }],
    [1104962, { nameEs: 'Cebolla blanca, cruda', aliases: ['cebolla', 'cebolla blanca'], preparation: 'crudo', popularityRank: 92 }],
    [2747661, { nameEs: 'Chile jalapeño, crudo', aliases: ['chile jalapeno', 'jalapeno', 'chile'], preparation: 'crudo', popularityRank: 90 }],
    [2747663, { nameEs: 'Chile serrano, crudo', aliases: ['chile serrano', 'serrano', 'chile'], preparation: 'crudo', popularityRank: 90 }],
    [2747662, { nameEs: 'Chile poblano, crudo', aliases: ['chile poblano', 'poblano', 'chile'], preparation: 'crudo', popularityRank: 88 }],
    [2346406, { nameEs: 'Pepino con cáscara, crudo', aliases: ['pepino', 'pepinos'], preparation: 'crudo', popularityRank: 94 }],
    [170393, { nameEs: 'Zanahoria, cruda', aliases: ['zanahoria', 'zanahorias'], preparation: 'crudo', popularityRank: 93 }],
    [170440, { nameEs: 'Papa cocida sin cáscara (sin sal)', aliases: ['papa cocida', 'papa hervida', 'papa', 'patata'], preparation: 'cocido', popularityRank: 95 }],
    [2346401, { nameEs: 'Papa cruda sin cáscara', aliases: ['papa cruda', 'papa', 'patata cruda'], preparation: 'crudo', popularityRank: 90 }],
    [168483, { nameEs: 'Camote horneado / cocido', aliases: ['camote', 'camote cocido', 'camote horneado', 'batata'], preparation: 'horneado', popularityRank: 93 }],
    [168482, { nameEs: 'Camote, crudo', aliases: ['camote crudo', 'camote'], preparation: 'crudo', popularityRank: 88 }],
    [2710826, { nameEs: 'Elote / maíz dulce en grano, crudo', aliases: ['elote', 'elotes', 'maiz dulce', 'granos de elote'], preparation: 'crudo', popularityRank: 90 }],
    [169997, { nameEs: 'Cilantro fresco, crudo', aliases: ['cilantro'], preparation: 'crudo', popularityRank: 88 }],
    [2346388, { nameEs: 'Lechuga iceberg / bola, cruda', aliases: ['lechuga', 'lechuga bola'], preparation: 'crudo', popularityRank: 90 }],
    [172421, { nameEs: 'Lentejas cocidas (hervidas sin sal)', aliases: ['lentejas', 'lenteja', 'lentejas cocidas'], preparation: 'cocido', popularityRank: 94 }],
    [172420, { nameEs: 'Lentejas crudas (secas)', aliases: ['lentejas crudas', 'lentejas secas'], preparation: 'crudo', popularityRank: 86 }],
    [173757, { nameEs: 'Garbanzo cocido (hervido sin sal)', aliases: ['garbanzo', 'garbanzos', 'garbanzos cocidos'], preparation: 'cocido', popularityRank: 92 }],
    [169737, { nameEs: 'Pasta / espagueti cocido (sin sal)', aliases: ['pasta cocida', 'espagueti cocido', 'espagueti', 'spaghetti', 'sopa de pasta'], preparation: 'cocido', popularityRank: 94 }],
    [2758998, { nameEs: 'Espagueti seco / crudo', aliases: ['espagueti crudo', 'pasta cruda', 'pasta seca'], preparation: 'crudo', popularityRank: 88 }],

    // --- Lácteos y quesos mexicanos ---
    [746782, { nameEs: 'Leche entera de vaca (3.25% grasa)', aliases: ['leche entera', 'leche', 'leche de vaca'], preparation: 'lista para beber', popularityRank: 96, forceLiquid: true }],
    [746778, { nameEs: 'Leche semidescremada (2% grasa)', aliases: ['leche semidescremada', 'leche 2%', 'leche'], preparation: 'lista para beber', popularityRank: 98, forceLiquid: true }],
    [746772, { nameEs: 'Leche baja en grasa (1%)', aliases: ['leche baja en grasa', 'leche light', 'leche 1%'], preparation: 'lista para beber', popularityRank: 90, forceLiquid: true }],
    [746776, { nameEs: 'Leche descremada (0% grasa)', aliases: ['leche descremada', 'leche sin grasa', 'leche light'], preparation: 'lista para beber', popularityRank: 92, forceLiquid: true }],
    [2647441, { nameEs: 'Queso Oaxaca (quesillo)', aliases: ['queso oaxaca', 'quesillo', 'queso de hebra', 'queso'], preparation: 'listo para comer', popularityRank: 98 }],
    [2647442, { nameEs: 'Queso fresco / panela (ref. USDA queso fresco)', aliases: ['queso fresco', 'queso panela', 'panela', 'queso blanco', 'queso'], preparation: 'listo para comer', popularityRank: 98 }],
    [2647443, { nameEs: 'Queso Cotija', aliases: ['queso cotija', 'cotija', 'queso anejo'], preparation: 'listo para comer', popularityRank: 92 }],
    [328841, { nameEs: 'Queso cottage bajo en grasa (2%)', aliases: ['queso cottage', 'cottage', 'requeson'], preparation: 'listo para comer', popularityRank: 95 }],
    [329370, { nameEs: 'Queso mozzarella semidescremado', aliases: ['queso mozzarella', 'mozzarella'], preparation: 'listo para comer', popularityRank: 90 }],
    [328637, { nameEs: 'Queso cheddar', aliases: ['queso cheddar', 'cheddar'], preparation: 'listo para comer', popularityRank: 88 }],

    // --- Otras proteínas, pescados y grasas ---
    [168240, { nameEs: 'Chuleta / lomo de cerdo magro, asado', aliases: ['chuleta de cerdo', 'lomo de cerdo', 'carne de puerco', 'cerdo asado'], preparation: 'asado', popularityRank: 92 }],
    [167829, { nameEs: 'Chuleta / lomo de cerdo magro, crudo', aliases: ['chuleta de cerdo cruda', 'lomo de cerdo crudo', 'cerdo crudo'], preparation: 'crudo', popularityRank: 86 }],
    [172941, { nameEs: 'Jamón / pechuga de pavo en rebanadas', aliases: ['jamon de pavo', 'pechuga de pavo', 'jamon'], preparation: 'listo para comer', popularityRank: 94 }],
    [332397, { nameEs: 'Jamón de cerdo bajo en grasa, rebanado', aliases: ['jamon de pierna', 'jamon de cerdo', 'jamon'], preparation: 'listo para comer', popularityRank: 90 }],
    [171998, { nameEs: 'Salmón del Atlántico, cocido al horno / plancha', aliases: ['salmon', 'salmon al horno', 'salmon cocido', 'pescado'], preparation: 'horneado', popularityRank: 95 }],
    [2684441, { nameEs: 'Salmón del Atlántico, crudo', aliases: ['salmon crudo', 'salmon'], preparation: 'crudo', popularityRank: 90 }],
    [175177, { nameEs: 'Filete de tilapia / mojarra, cocido', aliases: ['tilapia', 'mojarra', 'filete de pescado', 'pescado blanco'], preparation: 'cocido', popularityRank: 94 }],
    [175176, { nameEs: 'Filete de tilapia / mojarra, crudo', aliases: ['tilapia cruda', 'mojarra cruda', 'pescado crudo'], preparation: 'crudo', popularityRank: 88 }],
    [171971, { nameEs: 'Camarón cocido (hervido / al vapor)', aliases: ['camaron', 'camarones', 'camaron cocido'], preparation: 'cocido', popularityRank: 93 }],
    [2684443, { nameEs: 'Camarón, crudo', aliases: ['camaron crudo', 'camarones crudos'], preparation: 'crudo', popularityRank: 87 }],
    [748608, { nameEs: 'Aceite de oliva extra virgen', aliases: ['aceite de oliva', 'aceite', 'aceite de oliva extra virgen'], preparation: 'líquido', popularityRank: 96, forceLiquid: true }],
    [2346393, { nameEs: 'Almendras naturales, crudas', aliases: ['almendras', 'almendra', 'frutos secos'], preparation: 'crudo', popularityRank: 94 }],
    [323294, { nameEs: 'Almendras tostadas con sal', aliases: ['almendras tostadas', 'almendras'], preparation: 'tostado', popularityRank: 93 }],
    [172430, { nameEs: 'Cacahuate natural, crudo', aliases: ['cacahuate', 'cacahuates', 'mani'], preparation: 'crudo', popularityRank: 92 }],
    [172459, { nameEs: 'Crema de cacahuate suave', aliases: ['crema de cacahuate', 'mantequilla de mani', 'mantequilla de cacahuate'], preparation: 'lista para comer', popularityRank: 95 }],
    [170554, { nameEs: 'Semillas de chía, secas', aliases: ['chia', 'semillas de chia'], preparation: 'seco', popularityRank: 90 }],
    [173410, { nameEs: 'Mantequilla con sal', aliases: ['mantequilla'], preparation: 'lista para comer', popularityRank: 90 }],
    [170859, { nameEs: 'Crema para batir / crema espesa', aliases: ['crema', 'crema de leche', 'crema acida'], preparation: 'líquido', popularityRank: 85 }],
    [169640, { nameEs: 'Miel de abeja', aliases: ['miel', 'miel de abeja'], preparation: 'lista para comer', popularityRank: 92 }],
    [746784, { nameEs: 'Azúcar blanca granulada', aliases: ['azucar', 'azucar blanca', 'azucar refinada'], preparation: 'seco', popularityRank: 90 }],
    [170273, { nameEs: 'Chocolate amargo (70–85% cacao)', aliases: ['chocolate amargo', 'chocolate oscuro', 'cacao'], preparation: 'listo para comer', popularityRank: 88 }],
    [173177, { nameEs: 'Proteína de suero aislada (Whey Isolate)', aliases: ['proteina whey', 'whey protein', 'proteina en polvo', 'suero de leche'], preparation: 'en polvo', popularityRank: 94 }],
    [173647, { nameEs: 'Agua natural potable', aliases: ['agua', 'agua natural', 'agua simple'], preparation: 'líquido', popularityRank: 95, forceLiquid: true }],
    [169098, { nameEs: 'Jugo de naranja natural', aliases: ['jugo de naranja', 'zumo de naranja'], preparation: 'líquido', popularityRank: 93, forceLiquid: true }],
    [171890, { nameEs: 'Café negro preparado (americano)', aliases: ['cafe', 'cafe negro', 'cafe americano'], preparation: 'líquido', popularityRank: 94, forceLiquid: true }],
]);

// Traducción estructural de preparaciones y vocabulario básico de USDA (inglés -> español)
// para mejorar la legibilidad de los ~8,100 registros no curados manualmente, conservando siempre nameOriginal.
const PREP_PATTERNS = [
    [/\b(raw|uncooked|unprepared)\b/i, 'crudo'],
    [/\b(grilled|charbroiled|broiled)\b/i, 'asado'],
    [/\b(pan-fried|deep-fried|fried|sauteed)\b/i, 'frito'],
    [/\b(baked|roasted)\b/i, 'horneado'],
    [/\b(boiled|poached)\b/i, 'hervido'],
    [/\b(steamed)\b/i, 'al vapor'],
    [/\b(braised|stewed|simmered)\b/i, 'estofado'],
    [/\b(cooked|heated|reheated|microwaved)\b/i, 'cocido'],
    [/\b(canned)\b/i, 'enlatado'],
    [/\b(frozen)\b/i, 'congelado'],
    [/\b(dried|dehydrated|dry)\b/i, 'seco'],
    [/\b(toasted)\b/i, 'tostado'],
    [/\b(smoked)\b/i, 'ahumado'],
    [/\b(breaded|battered)\b/i, 'empanizado'],
    [/\b(ready-to-eat|ready-to-serve|prepared)\b/i, 'listo para comer'],
];

const LIQUID_CATEGORY_RE = /^(beverages|soups, sauces, and gravies|fats and oils)$/i;
const LIQUID_NAME_RE = /\b(milk|juice|water|coffee|tea|soda|cola|beer|wine|broth|beverage|drink|smoothie|shake|nectar|lemonade|horchata|atole|kefir|buttermilk|oil,)\b/i;
const SOLID_OVERRIDE_RE = /\b(powder|dry|mix|concentrate|frozen|condensed|evaporated|butter|cheese|solid|crackers|chips|bar|cake|cookie|bread|cereal|soup,\s*dry)\b/i;

const UNIT_TRANSLATIONS = new Map([
    ['cup', 'taza'],
    ['cups', 'tazas'],
    ['tbsp', 'cda'],
    ['tablespoon', 'cda'],
    ['tsp', 'cdita'],
    ['teaspoon', 'cdita'],
    ['slice', 'rebanada'],
    ['piece', 'pieza'],
    ['pieces', 'piezas'],
    ['medium', 'pieza mediana'],
    ['large', 'pieza grande'],
    ['small', 'pieza chica'],
    ['whole', 'pieza entera'],
    ['tortilla', 'tortilla'],
    ['roll', 'pieza'],
    ['steak', 'filete'],
    ['breast', 'pechuga'],
    ['fillet', 'filete'],
    ['can', 'lata'],
    ['container', 'envase'],
    ['serving', 'porción'],
    ['link', 'pieza'],
    ['oz', 'oz'],
    ['fl oz', 'oz líq.'],
    ['each', 'pieza'],
    ['unit', 'unidad'],
    ['package', 'paquete'],
    ['bottle', 'botella'],
    ['glass', 'vaso'],
    ['egg', 'huevo'],
    ['patty', 'pieza'],
]);

const HEAD_TRANSLATIONS = [
    [/^Chicken,/i, 'Pollo,'],
    [/^Beef,/i, 'Res,'],
    [/^Pork,/i, 'Cerdo,'],
    [/^Turkey,/i, 'Pavo,'],
    [/^Fish,/i, 'Pescado,'],
    [/^Crustaceans,/i, 'Mariscos,'],
    [/^Milk,/i, 'Leche,'],
    [/^Cheese,/i, 'Queso,'],
    [/^Yogurt,/i, 'Yogur,'],
    [/^Egg,/i, 'Huevo,'],
    [/^Eggs,/i, 'Huevos,'],
    [/^Bread,/i, 'Pan,'],
    [/^Rolls,/i, 'Panecillos,'],
    [/^Rice,/i, 'Arroz,'],
    [/^Pasta,/i, 'Pasta,'],
    [/^Beans,/i, 'Frijoles,'],
    [/^Lentils,/i, 'Lentejas,'],
    [/^Potatoes,/i, 'Papas,'],
    [/^Tomatoes,/i, 'Jitomate,'],
    [/^Onions,/i, 'Cebolla,'],
    [/^Peppers,/i, 'Chiles / pimientos,'],
    [/^Apples,/i, 'Manzana,'],
    [/^Bananas,/i, 'Plátano,'],
    [/^Oranges,/i, 'Naranja,'],
    [/^Strawberries,/i, 'Fresa,'],
    [/^Watermelon,/i, 'Sandía,'],
    [/^Avocados,/i, 'Aguacate,'],
    [/^Corn,/i, 'Maíz / elote,'],
    [/^Oats,/i, 'Avena,'],
    [/^Oil,/i, 'Aceite,'],
    [/^Butter,/i, 'Mantequilla,'],
    [/^Nuts,/i, 'Nueces / frutos secos,'],
    [/^Seeds,/i, 'Semillas,'],
    [/^Beverages,/i, 'Bebida,'],
    [/^Soup,/i, 'Sopa,'],
    [/^Sauce,/i, 'Salsa,'],
    [/^Sausage,/i, 'Embutido / salchicha,'],
    [/^Tortillas?,/i, 'Tortilla,'],
    [/^Cereals?,/i, 'Cereal,'],
    [/^Snacks?,/i, 'Botana,'],
    [/^Sweets?,/i, 'Dulce,'],
    [/^Spices,/i, 'Especia,'],
    [/^Fast foods,/i, 'Comida rápida,'],
    [/^Restaurant,/i, 'Restaurante,'],
];

const CLAUSE_TRANSLATIONS = [
    [/\braw\b/gi, 'crudo'],
    [/\buncooked\b/gi, 'crudo'],
    [/\bcooked\b/gi, 'cocido'],
    [/\bgrilled\b/gi, 'asado'],
    [/\bbroiled\b/gi, 'asado'],
    [/\broasted\b/gi, 'rostizado'],
    [/\bbaked\b/gi, 'horneado'],
    [/\bboiled\b/gi, 'hervido'],
    [/\bsteamed\b/gi, 'al vapor'],
    [/\bbraised\b/gi, 'estofado'],
    [/\bpan-fried\b/gi, 'frito en sartén'],
    [/\bfried\b/gi, 'frito'],
    [/\bbreaded\b/gi, 'empanizado'],
    [/\bcanned\b/gi, 'enlatado'],
    [/\bdrained solids\b/gi, 'escurrido'],
    [/\bdrained\b/gi, 'escurrido'],
    [/\bwithout salt\b/gi, 'sin sal'],
    [/\bwith salt\b/gi, 'con sal'],
    [/\bskinless\b/gi, 'sin piel'],
    [/\bboneless\b/gi, 'sin hueso'],
    [/\bmeat only\b/gi, 'solo carne'],
    [/\bnonfat\b/gi, 'sin grasa'],
    [/\blowfat\b/gi, 'bajo en grasa'],
    [/\bwhole milk\b/gi, 'leche entera'],
    [/\bfrozen\b/gi, 'congelado'],
    [/\bdried\b/gi, 'seco'],
    [/\btoasted\b/gi, 'tostado'],
    [/\bplain\b/gi, 'natural'],
    [/\bunsweetened\b/gi, 'sin azúcar'],
    [/\bsweetened\b/gi, 'endulzado'],
    [/\bwhite\b/gi, 'blanco'],
    [/\bblack\b/gi, 'negro'],
    [/\bred\b/gi, 'rojo'],
    [/\bgreen\b/gi, 'verde'],
    [/\byellow\b/gi, 'amarillo'],
    [/\bbreast\b/gi, 'pechuga'],
    [/\bthigh\b/gi, 'muslo'],
    [/\bground\b/gi, 'molida'],
    [/\bsteak\b/gi, 'bistec'],
    [/\bwater\b/gi, 'agua'],
];

export function inferPreparation(description = '') {
    for (const [re, label] of PREP_PATTERNS) {
        if (re.test(description)) return label;
    }
    return null;
}

export function isLikelyLiquid(description = '', category = '', forceLiquid = false) {
    if (forceLiquid) return true;
    if (SOLID_OVERRIDE_RE.test(description)) return false;
    return LIQUID_NAME_RE.test(description) || (LIQUID_CATEGORY_RE.test(category) && /\b(fluid|liquid|brewed|juice|milk|drink|water|broth|oil)\b/i.test(description));
}

export function translateUsdaName(description = '') {
    let text = String(description).replace(/\s+/g, ' ').trim();
    for (const [re, rep] of HEAD_TRANSLATIONS) {
        if (re.test(text)) {
            text = text.replace(re, rep);
            break;
        }
    }
    for (const [re, rep] of CLAUSE_TRANSLATIONS) {
        text = text.replace(re, rep);
    }
    return text.slice(0, 140);
}

export function translatePortionLabel(amount, rawLabel, gramWeight, mlVolume = null) {
    const qty = Number.isFinite(amount) && amount > 0 ? amount : 1;
    const cleanRaw = String(rawLabel || '').replace(/\s+/g, ' ').trim();
    const firstWord = cleanRaw.toLowerCase().split(/[\s,(]+/)[0];
    const mapped = UNIT_TRANSLATIONS.get(firstWord);
    const unitPart = mapped
        ? (cleanRaw.toLowerCase() === firstWord ? mapped : `${mapped} (${cleanRaw})`)
        : (cleanRaw || 'porción');
    const qtyText = Number.isInteger(qty) ? String(qty) : String(Number(qty.toFixed(2)));
    const weightText = mlVolume != null
        ? `${Math.round(mlVolume)} ml`
        : `${Number(gramWeight.toFixed(1))} g`;
    return `${qtyText} ${unitPart} (${weightText})`.slice(0, 110);
}
