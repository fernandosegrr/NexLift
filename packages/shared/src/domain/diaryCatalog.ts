// Canadian Nutrient File, Health Canada, 2015. FoodID and unmodified values per 100 g.
// The Spanish names and search aliases are from NexLift.
export const foodCatalogSource = 'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/canadian-nutrient-file-2015-download-files.html';
export const foods = ([
    [502555, 'Pechuga de pollo a la parrilla', 'pollo pechuga', 151, 30.54, 0, 3.17],
    [4523, 'Arroz blanco cocido', 'arroz blanco', 130, 2.69, 28.17, 0.28],
    [130, 'Huevo cocido', 'huevo duro', 141, 11.8, 1.85, 10.01],
    [4421, 'Avena seca', 'avena cereal', 389, 16.89, 66.27, 6.9],
    [1704, 'Plátano', 'banana banano', 89, 1.09, 22.84, 0.33],
    [1511, 'Aguacate', 'palta', 160, 2, 8.53, 14.66],
    [3997, 'Tortilla de maíz', 'tortillas', 218, 5.7, 44.64, 2.85],
    [3377, 'Frijol negro cocido', 'frijoles porotos', 132, 8.86, 23.71, 0.54],
    [502188, 'Yogur griego natural sin grasa', 'yogurt yogur', 58, 10.53, 3.21, 0.04],
    [61, 'Leche semidescremada 2 %', 'leche', 50, 3.3, 4.8, 1.98],
    [2375, 'Brócoli cocido', 'brocoli verduras', 35, 2.38, 7.18, 0.41],
    [2460, 'Jitomate', 'tomate rojo', 18, 0.88, 3.89, 0.2],
    [4464, 'Espagueti cocido', 'pasta spaghetti', 158, 5.8, 30.86, 0.93],
    [3131, 'Atún en agua escurrido', 'atun enlatado', 116, 25.51, 0, 0.82],
    [2536, 'Almendras tostadas', 'nueces frutos secos', 598, 20.96, 21.01, 52.54],
    [4067, 'Pan integral', 'pan trigo', 257, 10.7, 45.64, 3.03],
    [3183, 'Salmón al horno', 'salmon pescado', 206, 22.1, 0, 12.35],
    [1734, 'Piña', 'piña ananas', 50, 0.54, 13.12, 0.12],
    [1749, 'Fresa', 'fresas frutilla', 33, 0.67, 7.68, 0.3],
    [422, 'Aceite de oliva', 'aceite', 885, 0, 0, 100],
    [1722, 'Naranja', 'naranja fruta', 47, 0.94, 11.75, 0.12],
    [3393, 'Lentejas cocidas', 'lenteja', 116, 9.02, 20.13, 0.38],
    [2363, 'Pepino', 'pepino', 16, 0.65, 3.63, 0.11],
    [2422, 'Papa cocida sin piel', 'patata papa', 86, 1.71, 20.01, 0.1],
    [3399, 'Crema de cacahuate', 'mantequilla maní cacahuate', 598, 22.21, 22.31, 51.36],
    [1696, 'Manzana con cáscara', 'manzana', 52, 0.26, 13.81, 0.17],
    [1932, 'Lomo de cerdo asado', 'cerdo puerco', 144, 28.4, 0, 2.5],
    [1603, 'Mango', 'mango fruta', 60, 0.82, 14.98, 0.38],
    [1628, 'Papaya', 'papaya fruta', 43, 0.47, 10.82, 0.26],
    [120, 'Queso cottage 2 %', 'requesón queso', 81, 10.45, 4.76, 2.27],
] satisfies Array<[number, string, string, number, number, number, number]>).map(([id, name, aliases, kcal, protein, carbs, fat]) => ({
    foodKey: `cnf-2015:${id}`, name, aliases, baseGrams: 100, kcal, protein, carbs, fat,
}));

const normalize = (value: string): string => value.normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function findDiaryFoods(query: string): typeof foods {
    const words = normalize(query).split(/\s+/);
    return foods.filter(food => words.every(word => normalize(food.name + ' ' + food.aliases).includes(word)));
}
