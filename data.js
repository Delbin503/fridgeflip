// FridgeFlip — curated knowledge base
// Allergen list follows the US "major food allergens" (FDA). Every recipe here is a
// team-curated starter recipe: check quantities and add your own source before the demo.

const ALLERGENS = [
  { id: 'milk', label: 'Milk' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'fish', label: 'Fish' },
  { id: 'shellfish', label: 'Shellfish' },
  { id: 'treenuts', label: 'Tree nuts' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'wheat', label: 'Wheat / gluten' },
  { id: 'soybeans', label: 'Soy' },
  { id: 'sesame', label: 'Sesame' },
];

const EQUIPMENT = [
  { id: 'stove', label: 'Stovetop' },
  { id: 'microwave', label: 'Microwave' },
  { id: 'rice_cooker', label: 'Rice cooker' },
  { id: 'oven', label: 'Oven' },
  { id: 'kettle', label: 'Kettle' },
];

// unit: the canonical unit every quantity is stored in.
// allergens: always contains. mayContain: brand-dependent, flag for label check.
// tags: meat | pork | seafood | egg | dairy | animal (used for diet filters)
const INGREDIENTS = {
  rice:          { name: 'Rice (uncooked)', unit: 'g', aliases: ['rice', 'jasmine rice', 'white rice'] },
  pasta:         { name: 'Pasta', unit: 'g', allergens: ['wheat'], mayContain: ['eggs'], aliases: ['spaghetti', 'penne', 'macaroni', 'noodles'] },
  instant_noodles: { name: 'Instant noodles', unit: 'packs', allergens: ['wheat'], mayContain: ['soybeans', 'eggs', 'sesame', 'fish', 'shellfish'], note: 'Seasoning sachets vary a lot by brand.', aliases: ['ramen', 'mama', 'maggi', 'cup noodles'] },
  bread:         { name: 'Bread', unit: 'slices', allergens: ['wheat'], mayContain: ['milk', 'sesame', 'soybeans', 'eggs'], aliases: ['toast', 'sandwich bread'] },
  tortilla:      { name: 'Tortillas', unit: 'pcs', allergens: ['wheat'], aliases: ['wraps', 'tortilla wraps'] },
  oats:          { name: 'Rolled oats', unit: 'g', mayContain: ['wheat'], note: 'Often processed alongside wheat.', aliases: ['oats', 'oatmeal'] },
  flour:         { name: 'Flour', unit: 'g', allergens: ['wheat'], aliases: ['plain flour', 'all-purpose flour'] },

  egg:           { name: 'Eggs', unit: 'pcs', allergens: ['eggs'], tags: ['egg'], aliases: ['egg'] },
  milk:          { name: 'Milk', unit: 'ml', allergens: ['milk'], tags: ['dairy'] },
  butter:        { name: 'Butter', unit: 'g', allergens: ['milk'], tags: ['dairy'] },
  cheese:        { name: 'Cheese', unit: 'g', allergens: ['milk'], tags: ['dairy'], aliases: ['cheddar', 'mozzarella'] },
  yogurt:        { name: 'Plain yogurt', unit: 'g', allergens: ['milk'], tags: ['dairy'], aliases: ['yoghurt'] },

  chicken:       { name: 'Chicken', unit: 'g', tags: ['meat'], aliases: ['chicken breast', 'chicken thigh'] },
  pork_mince:    { name: 'Minced pork', unit: 'g', tags: ['meat', 'pork'], aliases: ['pork', 'ground pork', 'pork mince'] },
  beef_mince:    { name: 'Minced beef', unit: 'g', tags: ['meat'], aliases: ['beef', 'ground beef', 'beef mince'] },
  sausage:       { name: 'Sausages', unit: 'pcs', tags: ['meat', 'pork'], mayContain: ['wheat', 'milk', 'soybeans'], note: 'Many sausages contain pork, fillers and binders — check the pack.', aliases: ['hot dog', 'hotdog'] },
  tuna_can:      { name: 'Canned tuna', unit: 'cans', allergens: ['fish'], tags: ['seafood'], aliases: ['tuna'] },
  shrimp:        { name: 'Shrimp', unit: 'g', allergens: ['shellfish'], tags: ['seafood'], aliases: ['prawns', 'prawn'] },
  tofu:          { name: 'Tofu', unit: 'g', allergens: ['soybeans'], aliases: ['bean curd'] },

  chickpeas_can: { name: 'Canned chickpeas', unit: 'cans', aliases: ['chickpeas', 'garbanzo'] },
  beans_can:     { name: 'Canned beans', unit: 'cans', aliases: ['beans', 'kidney beans', 'black beans', 'baked beans'] },
  lentils:       { name: 'Red lentils', unit: 'g', aliases: ['lentils', 'dal', 'dhal'] },

  onion:         { name: 'Onion', unit: 'pcs' },
  garlic:        { name: 'Garlic', unit: 'cloves' },
  ginger:        { name: 'Ginger', unit: 'g' },
  tomato:        { name: 'Tomato', unit: 'pcs', aliases: ['tomatoes'] },
  tomato_can:    { name: 'Canned tomatoes', unit: 'cans', aliases: ['tinned tomatoes', 'chopped tomatoes'] },
  potato:        { name: 'Potato', unit: 'pcs', aliases: ['potatoes'] },
  carrot:        { name: 'Carrot', unit: 'pcs' },
  cabbage:       { name: 'Cabbage', unit: 'g' },
  spinach:       { name: 'Spinach', unit: 'g', aliases: ['greens', 'morning glory', 'bok choy', 'pak choi'] },
  bell_pepper:   { name: 'Bell pepper', unit: 'pcs', aliases: ['capsicum', 'bell peppers', 'red pepper', 'green pepper'] },
  broccoli:      { name: 'Broccoli', unit: 'g' },
  mushroom:      { name: 'Mushrooms', unit: 'g', aliases: ['mushroom'] },
  spring_onion:  { name: 'Spring onion', unit: 'stalks', aliases: ['green onion', 'scallion', 'scallions'] },
  cucumber:      { name: 'Cucumber', unit: 'pcs' },
  lettuce:       { name: 'Lettuce', unit: 'g' },
  frozen_veg:    { name: 'Frozen mixed vegetables', unit: 'g', aliases: ['frozen veg', 'mixed veg', 'frozen vegetables'] },
  corn_can:      { name: 'Canned corn', unit: 'cans', aliases: ['corn', 'sweetcorn'] },
  banana:        { name: 'Banana', unit: 'pcs', aliases: ['bananas'] },
  lime:          { name: 'Lime', unit: 'pcs', aliases: ['lemon'] },
  chili:         { name: 'Fresh chili', unit: 'pcs', aliases: ['chilli', 'chilies', 'chillies'] },

  soy_sauce:     { name: 'Soy sauce', unit: 'ml', allergens: ['soybeans', 'wheat'] },
  oyster_sauce:  { name: 'Oyster sauce', unit: 'ml', allergens: ['shellfish'], tags: ['seafood'], mayContain: ['wheat', 'soybeans'] },
  fish_sauce:    { name: 'Fish sauce', unit: 'ml', allergens: ['fish'], tags: ['seafood'] },
  sesame_oil:    { name: 'Sesame oil', unit: 'ml', allergens: ['sesame'] },
  peanut_butter: { name: 'Peanut butter', unit: 'g', allergens: ['peanuts'] },
  curry_powder:  { name: 'Curry powder', unit: 'g', mayContain: ['wheat'], note: 'Some blends contain mustard or wheat flour.' },
  curry_paste:   { name: 'Curry paste', unit: 'g', mayContain: ['shellfish', 'fish'], note: 'Thai pastes often contain shrimp paste or fish sauce.', aliases: ['green curry paste', 'red curry paste'] },
  coconut_milk:  { name: 'Coconut milk', unit: 'ml', note: 'Some people with tree-nut allergy also avoid coconut — check with your doctor.' },
  honey:         { name: 'Honey', unit: 'g', tags: ['animal'] },
  sugar:         { name: 'Sugar', unit: 'g' },
  mayo:          { name: 'Mayonnaise', unit: 'g', allergens: ['eggs'], tags: ['egg'], aliases: ['mayo'] },
  stock_cube:    { name: 'Stock cube', unit: 'pcs', mayContain: ['wheat', 'milk', 'soybeans'], note: 'Check whether it is vegetable- or meat-based.', aliases: ['bouillon', 'stock'] },
  pasta_sauce:   { name: 'Jarred pasta sauce', unit: 'g', mayContain: ['milk'], aliases: ['tomato sauce', 'marinara'] },
};

// Basics everyone is assumed to have; listed on each recipe but never on a shopping list.
const BASICS = ['salt', 'pepper', 'cooking oil', 'water'];

const i = (id, qty, optional = false) => ({ id, qty, optional });

const RECIPES = [
  {
    id: 'egg-fried-rice', name: 'Egg fried rice', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('rice', 150), i('egg', 2), i('frozen_veg', 150), i('soy_sauce', 20), i('garlic', 2), i('spring_onion', 2, true)],
    steps: ['Cook the rice and let it cool (day-old rice works best).', 'Fry garlic in oil, add frozen veg for 3 minutes.', 'Push to one side, scramble the eggs, then mix everything with the rice.', 'Season with soy sauce; top with spring onion.'],
  },
  {
    id: 'tomato-egg', name: 'Tomato & egg stir-fry', servings: 2, time: 15, equipment: ['stove'],
    ingredients: [i('egg', 4), i('tomato', 3), i('sugar', 5), i('spring_onion', 1, true), i('rice', 150, true)],
    steps: ['Beat eggs with a pinch of salt; scramble until just set and remove.', 'Fry chopped tomatoes until soft and saucy, add sugar and salt.', 'Return the eggs, stir, and serve over rice.'],
  },
  {
    id: 'chicken-curry', name: 'Chicken & potato curry', servings: 2, time: 40, equipment: ['stove'],
    ingredients: [i('chicken', 300), i('onion', 1), i('potato', 2), i('curry_powder', 15), i('coconut_milk', 200), i('garlic', 2), i('rice', 150)],
    steps: ['Cook the rice.', 'Fry onion and garlic until soft, add curry powder for 30 seconds.', 'Add chicken pieces and brown, then cubed potato and coconut milk.', 'Simmer 20–25 minutes until potato is tender. Season and serve.'],
  },
  {
    id: 'tomato-spaghetti', name: 'Simple tomato spaghetti', servings: 2, time: 25, equipment: ['stove'],
    ingredients: [i('pasta', 200), i('tomato_can', 1), i('onion', 1), i('garlic', 3), i('cheese', 30, true)],
    steps: ['Boil pasta in salted water.', 'Fry onion and garlic, add canned tomatoes and simmer 10 minutes.', 'Toss pasta with sauce; add cheese on top if using.'],
  },
  {
    id: 'tuna-mayo-bowl', name: 'Tuna mayo rice bowl', servings: 1, time: 15, equipment: ['rice_cooker'],
    ingredients: [i('rice', 80), i('tuna_can', 1), i('mayo', 20), i('soy_sauce', 5), i('cucumber', 0.5, true), i('spring_onion', 1, true)],
    steps: ['Cook the rice.', 'Mix drained tuna with mayo and soy sauce.', 'Spoon over rice; add sliced cucumber and spring onion.'],
  },
  {
    id: 'upgraded-noodles', name: 'Upgraded instant noodles', servings: 1, time: 10, equipment: ['stove'],
    ingredients: [i('instant_noodles', 1), i('egg', 1), i('spinach', 50), i('spring_onion', 1, true)],
    steps: ['Boil noodles as packet directs.', 'Add spinach for the last minute and crack in the egg; cover 1–2 minutes.', 'Stir in seasoning and top with spring onion.'],
  },
  {
    id: 'veg-omelette', name: 'Vegetable omelette', servings: 1, time: 10, equipment: ['stove'],
    ingredients: [i('egg', 3), i('bell_pepper', 0.5), i('onion', 0.5), i('milk', 20, true), i('cheese', 20, true)],
    steps: ['Soften diced onion and pepper in a pan.', 'Beat eggs with milk, salt and pepper; pour over the veg.', 'Cook until almost set, add cheese, fold and serve.'],
  },
  {
    id: 'chickpea-curry', name: 'Chickpea & spinach curry', servings: 2, time: 30, equipment: ['stove'],
    ingredients: [i('chickpeas_can', 1), i('tomato_can', 1), i('onion', 1), i('garlic', 2), i('ginger', 10), i('curry_powder', 10), i('spinach', 80), i('rice', 150)],
    steps: ['Cook the rice.', 'Fry onion, garlic and ginger; add curry powder.', 'Add tomatoes and drained chickpeas; simmer 15 minutes.', 'Stir in spinach until wilted. Season and serve.'],
  },
  {
    id: 'lentil-soup', name: 'Red lentil soup', servings: 2, time: 30, equipment: ['stove'],
    ingredients: [i('lentils', 150), i('carrot', 1), i('onion', 1), i('garlic', 2), i('stock_cube', 1)],
    steps: ['Fry chopped onion, carrot and garlic for 5 minutes.', 'Add rinsed lentils, stock cube and 800 ml water.', 'Simmer 20 minutes until lentils break down; mash or blend lightly.'],
  },
  {
    id: 'mapo-tofu', name: 'Mapo-style tofu', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('tofu', 300), i('pork_mince', 100), i('garlic', 2), i('ginger', 5), i('soy_sauce', 15), i('chili', 1), i('spring_onion', 2, true), i('rice', 150)],
    steps: ['Cook the rice.', 'Brown the pork with garlic, ginger and chili.', 'Add soy sauce, 100 ml water and cubed tofu; simmer 5 minutes gently.', 'Top with spring onion and serve over rice.'],
  },
  {
    id: 'garlic-chicken-broccoli', name: 'Garlic soy chicken & broccoli', servings: 2, time: 25, equipment: ['stove'],
    ingredients: [i('chicken', 300), i('broccoli', 200), i('garlic', 3), i('soy_sauce', 30), i('honey', 10), i('rice', 150)],
    steps: ['Cook the rice.', 'Stir-fry sliced chicken until cooked through.', 'Add broccoli and a splash of water; cover 3 minutes.', 'Add garlic, soy sauce and honey; toss until glossy.'],
  },
  {
    id: 'mug-omelette', name: 'Microwave mug omelette', servings: 1, time: 5, equipment: ['microwave'],
    ingredients: [i('egg', 2), i('milk', 15), i('cheese', 20, true), i('spring_onion', 1, true)],
    steps: ['Whisk eggs and milk in a greased mug.', 'Microwave 1 minute, stir, then 30–45 seconds more until set.', 'Top with cheese and spring onion.'],
  },
  {
    id: 'overnight-oats', name: 'Banana overnight oats', servings: 1, time: 5, equipment: [],
    ingredients: [i('oats', 50), i('milk', 120), i('banana', 1), i('honey', 10, true)],
    steps: ['Mix oats and milk in a jar.', 'Top with sliced banana and honey.', 'Refrigerate overnight; eat cold.'],
  },
  {
    id: 'peanut-noodles', name: 'Peanut noodles', servings: 2, time: 15, equipment: ['stove'],
    ingredients: [i('pasta', 200), i('peanut_butter', 40), i('soy_sauce', 20), i('garlic', 1), i('cucumber', 1), i('lime', 0.5, true), i('spring_onion', 2, true)],
    steps: ['Cook noodles or pasta; keep a little cooking water.', 'Whisk peanut butter, soy sauce, grated garlic, lime juice and cooking water.', 'Toss with noodles; top with cucumber and spring onion.'],
  },
  {
    id: 'bean-quesadilla', name: 'Bean & cheese quesadillas', servings: 2, time: 15, equipment: ['stove'],
    ingredients: [i('tortilla', 4), i('beans_can', 1), i('cheese', 100), i('onion', 0.5), i('bell_pepper', 1, true)],
    steps: ['Mash drained beans with diced onion and pepper.', 'Spread on a tortilla, add cheese, top with another tortilla.', 'Toast in a dry pan 2–3 minutes per side.'],
  },
  {
    id: 'tuna-potato', name: 'Baked potato with tuna & corn', servings: 2, time: 60, equipment: ['oven'],
    ingredients: [i('potato', 2), i('tuna_can', 1), i('mayo', 20), i('corn_can', 0.5), i('cheese', 30, true)],
    steps: ['Prick potatoes and bake at 200 °C for 50–60 minutes.', 'Mix tuna, mayo and corn.', 'Split potatoes, fill, and top with cheese.'],
  },
  {
    id: 'cabbage-pork', name: 'Cabbage & pork stir-fry', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('cabbage', 300), i('pork_mince', 150), i('garlic', 3), i('soy_sauce', 15), i('oyster_sauce', 15), i('rice', 150)],
    steps: ['Cook the rice.', 'Brown pork with garlic.', 'Add shredded cabbage; stir-fry until just soft.', 'Season with soy and oyster sauce.'],
  },
  {
    id: 'shrimp-pasta', name: 'Garlic butter shrimp pasta', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('pasta', 200), i('shrimp', 200), i('butter', 30), i('garlic', 4), i('lime', 0.5, true), i('chili', 1, true)],
    steps: ['Boil pasta.', 'Melt butter, fry garlic and chili, add shrimp until pink.', 'Toss in pasta with a splash of cooking water and lime juice.'],
  },
  {
    id: 'sausage-fried-rice', name: 'Sausage fried rice', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('rice', 150), i('sausage', 2), i('egg', 2), i('frozen_veg', 100), i('soy_sauce', 15)],
    steps: ['Cook and cool the rice.', 'Fry sliced sausage until browned, add frozen veg.', 'Scramble eggs in the pan, add rice and soy sauce, toss well.'],
  },
  {
    id: 'mushroom-spinach-pasta', name: 'Creamy mushroom & spinach pasta', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('pasta', 200), i('mushroom', 200), i('spinach', 100), i('garlic', 3), i('milk', 150), i('cheese', 40), i('butter', 15)],
    steps: ['Boil pasta.', 'Fry mushrooms in butter until golden, add garlic.', 'Add milk and cheese; simmer until slightly thick.', 'Stir in spinach and pasta.'],
  },
  {
    id: 'green-curry-tofu', name: 'Green curry with tofu', servings: 2, time: 30, equipment: ['stove'],
    ingredients: [i('tofu', 250), i('curry_paste', 40), i('coconut_milk', 400), i('bell_pepper', 1), i('broccoli', 150), i('rice', 150)],
    steps: ['Cook the rice.', 'Fry curry paste in a little oil until fragrant.', 'Add coconut milk, tofu cubes and vegetables; simmer 10 minutes.', 'Season to taste and serve.'],
  },
  {
    id: 'egg-tomato-toast', name: 'Egg & tomato toast', servings: 1, time: 10, equipment: ['stove'],
    ingredients: [i('bread', 2), i('egg', 1), i('tomato', 1), i('butter', 10, true)],
    steps: ['Toast bread in a pan with butter.', 'Fry the egg.', 'Top toast with sliced tomato and the egg; season.'],
  },
  {
    id: 'potato-hash', name: 'Potato & egg hash', servings: 2, time: 25, equipment: ['stove'],
    ingredients: [i('potato', 3), i('onion', 1), i('egg', 3), i('bell_pepper', 1, true)],
    steps: ['Dice potatoes small; fry in oil 12–15 minutes until crisp.', 'Add onion and pepper for 5 minutes.', 'Make wells, crack in eggs, cover until set.'],
  },
  {
    id: 'chicken-lettuce-wraps', name: 'Chicken lettuce wraps', servings: 2, time: 20, equipment: ['stove'],
    ingredients: [i('chicken', 250), i('lettuce', 150), i('carrot', 1), i('garlic', 2), i('soy_sauce', 20), i('sesame_oil', 5, true), i('lime', 0.5, true)],
    steps: ['Finely chop chicken; stir-fry with garlic.', 'Add grated carrot and soy sauce.', 'Finish with sesame oil and lime; spoon into lettuce cups.'],
  },
  {
    id: 'rice-cooker-chicken', name: 'Rice-cooker ginger chicken rice', servings: 2, time: 45, equipment: ['rice_cooker'],
    ingredients: [i('rice', 150), i('chicken', 250), i('ginger', 15), i('garlic', 3), i('soy_sauce', 15), i('cucumber', 1, true), i('spring_onion', 2, true)],
    steps: ['Rinse rice, add water to the usual line.', 'Lay chicken, sliced ginger and garlic on top with soy sauce.', 'Cook as normal; rest 10 minutes.', 'Slice chicken; serve with cucumber and spring onion.'],
  },
  {
    id: 'banana-pancakes', name: 'Banana pancakes', servings: 2, time: 15, equipment: ['stove'],
    ingredients: [i('banana', 2), i('egg', 2), i('flour', 60), i('milk', 60), i('honey', 15, true)],
    steps: ['Mash bananas; whisk in eggs, flour and milk.', 'Cook small pancakes in a lightly oiled pan, 2 minutes per side.', 'Serve with honey.'],
  },
  {
    id: 'beef-bolognese', name: 'Quick beef bolognese', servings: 2, time: 35, equipment: ['stove'],
    ingredients: [i('pasta', 200), i('beef_mince', 200), i('tomato_can', 1), i('onion', 1), i('garlic', 2), i('carrot', 1)],
    steps: ['Fry onion, carrot and garlic until soft.', 'Brown the beef.', 'Add tomatoes; simmer 20 minutes.', 'Serve over boiled pasta.'],
  },
  {
    id: 'tuna-corn-salad', name: 'Tuna & corn salad', servings: 1, time: 10, equipment: [],
    ingredients: [i('tuna_can', 1), i('corn_can', 0.5), i('cucumber', 1), i('tomato', 1), i('lettuce', 80), i('lime', 0.5, true)],
    steps: ['Chop cucumber, tomato and lettuce.', 'Add drained tuna and corn.', 'Dress with lime juice, salt and pepper.'],
  },
];
