import festivalMassasIcon from './images/Massa.png';
import festivalSaboresIcon from './images/Festivel_sabor.png';
import grillExpressIcon from './images/Grill_Express.png';
import grillMinutaIcon from './images/Grill_Minuta.png';
import omeleteShowIcon from './images/Omelete_Show.png';
import saborCasaIcon from './images/Sabor_Casa.png';
import saladaPlusIcon from './images/Salada_Plus.png';
import vivaLeveIcon from './images/Viva_Leve.png';

const restaurantPrices = new Map([
  ['sabor de casa', { value: 'R$ 17,95', color: '#b64246' }],
  ['grill express', { value: 'R$ 41,95', color: '#875c70' }],
  ['grill a la minuta', { value: 'R$ 17,95', color: '#95694e' }],
  ['festival de sabores', { value: 'R$ 17,95', color: '#d1a02f' }],
  ['omelete show', { value: 'R$ 17,95', color: '#d1a02f' }],
  ['viva leve', { value: 'R$ 12,95', color: '#69a765' }],
  ['salada plus', { value: 'R$ 41,95', color: '#167e5a' }],
  ['festival de massas', { value: 'R$ 17,95', color: '#b94b3f' }],
]);

const restaurantColors = [
  '#b52f2f',
  '#7a4d2b',
  '#3d7f4e',
  '#4b577f',
  '#d9b431',
  '#c84b3d',
  '#5e8d51',
  '#8e4d77',
];

const restaurantIcons = new Map([
  ['festival de massas', festivalMassasIcon],
  ['festival de sabores', festivalSaboresIcon],
  ['grill express', grillExpressIcon],
  ['grill a la minuta', grillMinutaIcon],
  ['omelete show', omeleteShowIcon],
  ['sabor de casa', saborCasaIcon],
  ['salada plus', saladaPlusIcon],
  ['viva leve', vivaLeveIcon],
]);

const croppedRestaurantIcons = new Set(['festival de massas', 'festival de sabores']);

export function populateDays(days, daySelect, selectedDay) {
  daySelect.replaceChildren();
  for (const day of days) {
    const option = document.createElement('option');
    option.value = day;
    option.textContent = day;
    daySelect.append(option);
  }
  daySelect.value = selectedDay;
  daySelect.disabled = days.length === 0;
}

export function renderMenu(menuData, day, menuSummary, menuContent) {
  const dayIndex = menuData.days.indexOf(day);
  const categories = menuData.categories.filter((category) => category.items[dayIndex]);
  const hasRestaurants = categories.some(({ restaurant }) => restaurant);
  const restaurantNames = hasRestaurants
    ? [...new Set(categories.map(({ restaurant }) => restaurant || 'Outros'))]
    : [];
  const categorySummary = `${categories.length} ${categories.length === 1 ? 'categoria' : 'categorias'}`;
  const restaurantSummary = restaurantNames.length
    ? ` · ${restaurantNames.length} ${restaurantNames.length === 1 ? 'restaurante' : 'restaurantes'}`
    : '';
  menuSummary.textContent = `${categorySummary}${restaurantSummary} · ${day}`;
  menuContent.replaceChildren();

  const categoryRows = [];
  const categoryRowsByName = new Map();
  for (const category of categories) {
    const categoryKey = normalize(category.name);
    let categoryRow = categoryRowsByName.get(categoryKey);
    if (!categoryRow) {
      categoryRow = { name: category.name, dishes: new Map() };
      categoryRowsByName.set(categoryKey, categoryRow);
      categoryRows.push(categoryRow);
    }

    const restaurant = hasRestaurants ? category.restaurant || 'Outros' : '';
    const dishes = categoryRow.dishes.get(restaurant) ?? [];
    dishes.push(...splitDishes(category.items[dayIndex]));
    categoryRow.dishes.set(restaurant, dishes);
  }

  const table = document.createElement('table');
  table.className = hasRestaurants ? 'menu-table has-restaurants' : 'menu-table';
  table.setAttribute('aria-describedby', 'menu-summary');

  const tableHead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  const categoryHeader = document.createElement('th');
  categoryHeader.scope = 'col';
  categoryHeader.textContent = 'Categoria';
  headerRow.append(categoryHeader);

  if (hasRestaurants) {
    restaurantNames.forEach((restaurant, index) => {
      const restaurantHeader = document.createElement('th');
      restaurantHeader.scope = 'col';
      restaurantHeader.className = 'restaurant-header';
      restaurantHeader.append(createRestaurantVisual(restaurant, index));
      headerRow.append(restaurantHeader);
    });
  } else {
    const dayHeader = document.createElement('th');
    dayHeader.scope = 'col';
    dayHeader.textContent = day;
    headerRow.append(dayHeader);
  }
  tableHead.append(headerRow);
  table.append(tableHead);

  const tableBody = document.createElement('tbody');
  for (const categoryRow of categoryRows) {
    const row = document.createElement('tr');
    const categoryCell = document.createElement('th');
    categoryCell.className = 'menu-category';
    categoryCell.scope = 'row';
    categoryCell.textContent = categoryRow.name;
    row.append(categoryCell);

    const columns = hasRestaurants ? restaurantNames : [''];
    for (const restaurant of columns) {
      const cell = document.createElement('td');
      const dishes = categoryRow.dishes.get(restaurant) ?? [];
      const price = hasRestaurants
        ? getRestaurantPrice(categoryRow.name, restaurant)
        : undefined;
      if (dishes.length) {
        cell.append(createDishList(dishes));
      } else {
        cell.className = 'menu-empty-cell';
        cell.textContent = price ? '' : '—';
      }
      if (price) {
        cell.classList.add('menu-price-cell');
        cell.append(createPriceBadge(price));
      }
      row.append(cell);
    }
    tableBody.append(row);
  }

  if (categories.length === 0) {
    const row = document.createElement('tr');
    const emptyCell = document.createElement('td');
    emptyCell.className = 'menu-empty';
    emptyCell.colSpan = hasRestaurants ? restaurantNames.length + 1 : 2;
    emptyCell.textContent = `Nenhum prato cadastrado para ${day}.`;
    row.append(emptyCell);
    tableBody.append(row);
  }

  table.append(tableBody);
  menuContent.append(table, createMobileMenu(day, categories, categoryRows, hasRestaurants, restaurantNames));
}

function createMobileMenu(day, categories, categoryRows, hasRestaurants, restaurantNames) {
  const mobileMenu = document.createElement('div');
  mobileMenu.className = 'menu-mobile-list';

  if (categories.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'menu-mobile-empty';
    emptyMessage.textContent = `Nenhum prato cadastrado para ${day}.`;
    mobileMenu.append(emptyMessage);
    return mobileMenu;
  }

  if (hasRestaurants) {
    restaurantNames.forEach((restaurant, index) => {
      const card = document.createElement('article');
      card.className = 'menu-mobile-card';

      const heading = document.createElement('h3');
      heading.className = 'menu-mobile-restaurant-title';
      heading.append(createRestaurantVisual(restaurant, index));
      card.append(heading);

      for (const categoryRow of categoryRows) {
        const dishes = categoryRow.dishes.get(restaurant) ?? [];
        const price = getRestaurantPrice(categoryRow.name, restaurant);
        if (!dishes.length && !price) continue;

        const category = document.createElement('section');
        category.className = 'menu-mobile-category';

        const categoryHeading = document.createElement('h4');
        categoryHeading.className = 'menu-mobile-category-title';
        categoryHeading.textContent = categoryRow.name;
        category.append(categoryHeading);

        if (dishes.length) category.append(createDishList(dishes));
        if (price) category.append(createPriceBadge(price));
        card.append(category);
      }

      mobileMenu.append(card);
    });
  } else {
    for (const categoryRow of categoryRows) {
      const card = document.createElement('article');
      card.className = 'menu-mobile-card menu-mobile-plain-card';

      const categoryHeading = document.createElement('h3');
      categoryHeading.className = 'menu-mobile-category-title';
      categoryHeading.textContent = categoryRow.name;
      card.append(categoryHeading, createDishList(categoryRow.dishes.get('') ?? []));
      mobileMenu.append(card);
    }
  }

  return mobileMenu;
}

function getRestaurantPrice(categoryName, restaurant) {
  return normalize(categoryName) === 'bebida e sobremesa'
    ? restaurantPrices.get(normalize(restaurant))
    : undefined;
}

function createRestaurantVisual(restaurant, index) {
  const iconPath = restaurantIcons.get(normalize(restaurant));
  if (iconPath) {
    const icon = document.createElement('img');
    icon.className = croppedRestaurantIcons.has(normalize(restaurant))
      ? 'restaurant-icon restaurant-icon--trimmed'
      : 'restaurant-icon';
    icon.src = iconPath;
    icon.alt = restaurant;
    icon.loading = 'lazy';
    return icon;
  }

  const name = document.createElement('span');
  name.className = 'restaurant-badge';
  name.style.setProperty('--restaurant-bg', restaurantColors[index % restaurantColors.length]);
  name.textContent = restaurant;
  return name;
}

function createPriceBadge(price) {
  const badge = document.createElement('span');
  badge.className = 'menu-price-badge';
  badge.style.setProperty('--price-bg', price.color);
  badge.textContent = price.value;
  return badge;
}

function createDishList(dishes) {
  const list = document.createElement('ul');
  list.className = 'dish-list';
  for (const dish of dishes) {
    const item = document.createElement('li');
    item.textContent = dish;
    list.append(item);
  }
  return list;
}

function splitDishes(value) {
  return value.split(';').map((dish) => dish.trim()).filter(Boolean);
}

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}
