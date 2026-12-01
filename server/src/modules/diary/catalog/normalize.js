// Normalización léxica para español de México: sin acentos, minúsculas,
// lematización ligera de plurales y sinónimos ortográficos frecuentes.

const IRREGULAR_SINGULARS = new Map([
    ['frijoles', 'frijol'],
    ['bisteces', 'bistec'],
    ['bistecs', 'bistec'],
    ['nueces', 'nuez'],
    ['arroces', 'arroz'],
    ['atunes', 'atun'],
    ['limones', 'limon'],
    ['camarones', 'camaron'],
    ['melones', 'melon'],
    ['nopales', 'nopal'],
    ['tamales', 'tamal'],
    ['panes', 'pan'],
    ['yogures', 'yogur'],
    ['yogurts', 'yogur'],
    ['yogurt', 'yogur'],
    ['yogurth', 'yogur'],
    ['yoghurt', 'yogur'],
    ['peces', 'pez'],
    ['maices', 'maiz'],
    ['salmones', 'salmon'],
    ['jamones', 'jamon'],
    ['filetes', 'filete'],
    ['chiles', 'chile'],
    ['tomates', 'tomate'],
    ['jitomates', 'jitomate'],
    ['elotes', 'elote'],
    ['chayotes', 'chayote'],
    ['aguacates', 'aguacate'],
    ['ejotes', 'ejote'],
    ['cacahuates', 'cacahuate'],
    ['camotes', 'camote'],
    ['bolillos', 'bolillo'],
    ['teleras', 'telera'],
    ['tortillas', 'tortilla'],
    ['tostadas', 'tostada'],
    ['milanesas', 'milanesa'],
    ['pechugas', 'pechuga'],
    ['chorizos', 'chorizo'],
    ['sandias', 'sandia'],
    ['fresas', 'fresa'],
    ['manzanas', 'manzana'],
    ['naranjas', 'naranja'],
    ['papayas', 'papaya'],
    ['guayabas', 'guayaba'],
    ['platanos', 'platano'],
    ['huevos', 'huevo'],
    ['claras', 'clara'],
    ['papas', 'papa'],
    ['cebollas', 'cebolla'],
    ['zanahorias', 'zanahoria'],
    ['calabacitas', 'calabacita'],
    ['espinacas', 'espinaca'],
    ['lentejas', 'lenteja'],
    ['garbanzos', 'garbanzo'],
    ['almendras', 'almendra'],
    ['quesos', 'queso'],
    ['leches', 'leche'],
    ['carnes', 'carne'],
    ['pescados', 'pescado'],
    ['pollos', 'pollo'],
    ['refritos', 'refrito'],
    ['cocidos', 'cocido'],
    ['cocidas', 'cocida'],
    ['crudos', 'crudo'],
    ['crudas', 'cruda'],
    ['asados', 'asado'],
    ['asadas', 'asada'],
    ['fritos', 'frito'],
    ['fritas', 'frita'],
    ['horneados', 'horneado'],
    ['horneadas', 'horneada'],
    ['hervidos', 'hervido'],
    ['hervidas', 'hervida'],
    ['enlatados', 'enlatado'],
    ['enlatadas', 'enlatada'],
    ['tostados', 'tostado'],
    ['empanizados', 'empanizado'],
    ['empanizadas', 'empanizada'],
]);

// Palabras funcionales ignoradas al tokenizar consultas (se conserva "sin" por "sin grasa / sin sal / sin piel")
const STOPWORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'al', 'a', 'en', 'con', 'y', 'o', 'por', 'para', 'un', 'una']);

export function foldText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

export function stemSpanishWord(word) {
    if (!word) return '';
    const mapped = IRREGULAR_SINGULARS.get(word);
    if (mapped) return mapped;
    if (word.length > 4 && word.endsWith('ces')) return word.slice(0, -3) + 'z';
    if (word.length > 5 && /[dlnrsz]es$/.test(word)) return word.slice(0, -2);
    if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('is')) {
        return word.slice(0, -1);
    }
    return word;
}

export function normalizeQueryTokens(query) {
    const folded = foldText(query);
    if (!folded) return [];
    const raw = folded.split(/\s+/).filter(Boolean);
    const filtered = raw.filter(word => !STOPWORDS.has(word) || raw.length === 1);
    const out = [];
    const seen = new Set();
    for (const word of filtered) {
        const stem = stemSpanishWord(word);
        if (stem && !seen.has(stem)) {
            seen.add(stem);
            out.push(stem);
        }
    }
    return out;
}

export function buildSearchIndex({ nameEs, aliases = [], nameOriginal = '', preparation = '', category = '' }) {
    const primaryFold = foldText([nameEs, ...aliases, preparation].filter(Boolean).join(' '));
    const fullFold = foldText([nameEs, ...aliases, nameOriginal, preparation, category].filter(Boolean).join(' '));
    const tokens = new Set();

    const addWords = (text, withPrefixes) => {
        for (const word of text.split(/\s+/).filter(Boolean)) {
            if (STOPWORDS.has(word)) continue;
            const stem = stemSpanishWord(word);
            if (word.length >= 2) tokens.add(word);
            if (stem.length >= 2) tokens.add(stem);
            if (withPrefixes && stem.length >= 3) {
                const maxPrefix = Math.min(stem.length, 10);
                for (let len = 3; len <= maxPrefix; len++) tokens.add(stem.slice(0, len));
            }
        }
    };

    addWords(primaryFold, true);
    addWords(foldText(nameOriginal), false);
    if (category) addWords(foldText(category), false);

    return {
        searchText: fullFold.slice(0, 1000),
        searchTokens: Array.from(tokens).sort(),
    };
}
