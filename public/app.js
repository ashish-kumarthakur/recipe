const API_BASE = '/api';

const resultsEl = document.getElementById('results');
const detailsEl = document.getElementById('details');
const favoritesEl = document.getElementById('favorites');
const statusEl = document.getElementById('search-status');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const template = document.getElementById('recipe-card-template');

const state = {
  favorites: [],
  results: [],
  selected: null,
};

const setStatus = (message, isError = false) => {
  statusEl.textContent = message || '';
  statusEl.classList.toggle('error', isError);
};

const request = async (path, options) => {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Unexpected error');
  }
  return res.json();
};

const renderEmpty = (el, text) => {
  el.innerHTML = `<li class="empty">${text}</li>`;
};

const renderCard = (recipe, actions = []) => {
  const node = template.content.firstElementChild.cloneNode(true);
  const img = node.querySelector('img');
  img.src = recipe.strMealThumb || '';
  img.alt = recipe.strMeal;
  node.querySelector('.title').textContent = recipe.strMeal;
  node.querySelector('.meta').textContent = [recipe.strArea, recipe.strCategory]
    .filter(Boolean)
    .join(' • ');
  const actionsEl = node.querySelector('.card-actions');
  actions.forEach(({ label, onClick }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      onClick();
    });
    actionsEl.appendChild(btn);
  });
  node.addEventListener('click', () => viewDetails(recipe.idMeal));
  return node;
};

const renderResults = () => {
  if (!state.results.length) {
    renderEmpty(resultsEl, 'Search for dishes to see matches.');
    return;
  }
  resultsEl.innerHTML = '';
  state.results.forEach((recipe) => {
    const isFavorite = state.favorites.some((fav) => fav.idMeal === recipe.idMeal);
    const actions = [
      { label: 'View', onClick: () => viewDetails(recipe.idMeal) },
      isFavorite
        ? { label: 'Remove', onClick: () => removeFavorite(recipe.idMeal) }
        : {
            label: 'Favorite',
            onClick: () =>
              addFavorite({
                idMeal: recipe.idMeal,
                strMeal: recipe.strMeal,
                strMealThumb: recipe.strMealThumb,
              }),
          },
    ];
    resultsEl.appendChild(renderCard(recipe, actions));
  });
};

const renderFavorites = () => {
  if (!state.favorites.length) {
    renderEmpty(favoritesEl, 'No favorites yet.');
    return;
  }
  favoritesEl.innerHTML = '';
  state.favorites.forEach((recipe) => {
    const actions = [
      { label: 'View', onClick: () => viewDetails(recipe.idMeal) },
      { label: 'Remove', onClick: () => removeFavorite(recipe.idMeal) },
    ];
    favoritesEl.appendChild(renderCard(recipe, actions));
  });
};

const renderDetails = () => {
  if (!state.selected) {
    detailsEl.innerHTML = '<p>Pick a recipe to see instructions and ingredients.</p>';
    return;
  }
  const recipe = state.selected;
  detailsEl.innerHTML = `
    <img src="${recipe.strMealThumb || ''}" alt="${recipe.strMeal}" />
    <h3>${recipe.strMeal}</h3>
    <p class="meta">${[recipe.strArea, recipe.strCategory].filter(Boolean).join(' • ')}</p>
    <h4>Ingredients</h4>
    <ul class="ingredients">
      ${recipe.ingredients
        .map(
          ({ ingredient, measure }) =>
            `<li>${ingredient}${measure ? ` — ${measure}` : ''}</li>`
        )
        .join('')}
    </ul>
    <h4>Instructions</h4>
    <p class="instructions">${recipe.strInstructions || 'N/A'}</p>
  `;
};

const loadFavorites = async () => {
  try {
    const data = await request('/favorites');
    state.favorites = data.favorites;
    renderFavorites();
    renderResults();
  } catch (error) {
    setStatus(error.message, true);
  }
};

const searchRecipes = async (term) => {
  setStatus('Searching...');
  try {
    const data = await request(`/search?q=${encodeURIComponent(term)}`);
    state.results = data.meals;
    if (!state.results.length) {
      setStatus('No recipes found.');
    } else {
      setStatus(`Found ${state.results.length} recipe(s).`);
    }
    renderResults();
  } catch (error) {
    setStatus(error.message, true);
    state.results = [];
    renderResults();
  }
};

const viewDetails = async (id) => {
  setStatus('Loading recipe...');
  try {
    const data = await request(`/recipe/${id}`);
    state.selected = data.meal;
    renderDetails();
    setStatus('');
  } catch (error) {
    setStatus(error.message, true);
  }
};

const addFavorite = async (recipe) => {
  try {
    const data = await request('/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recipe),
    });
    state.favorites = data.favorites;
    renderFavorites();
    renderResults();
  } catch (error) {
    setStatus(error.message, true);
  }
};

const removeFavorite = async (id) => {
  try {
    const data = await request(`/favorites/${id}`, { method: 'DELETE' });
    state.favorites = data.favorites;
    renderFavorites();
    renderResults();
  } catch (error) {
    setStatus(error.message, true);
  }
};

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const term = searchInput.value.trim();
  if (!term) return;
  searchRecipes(term);
});

renderResults();
renderFavorites();
renderDetails();
loadFavorites();

