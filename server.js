const path = require('path');
const fs = require('fs').promises;
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;
const API_BASE = 'https://www.themealdb.com/api/json/v1/1';
const FAVORITES_FILE = path.join(__dirname, 'data', 'favorites.json');

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(express.static(path.join(__dirname, 'public')));

const ensureFavoritesFile = async () => {
  try {
    await fs.access(FAVORITES_FILE);
  } catch {
    await fs.mkdir(path.dirname(FAVORITES_FILE), { recursive: true });
    await fs.writeFile(FAVORITES_FILE, '[]', 'utf8');
  }
};

const readFavorites = async () => {
  await ensureFavoritesFile();
  const data = await fs.readFile(FAVORITES_FILE, 'utf8');
  return JSON.parse(data);
};

const writeFavorites = async (favorites) => {
  await fs.writeFile(FAVORITES_FILE, JSON.stringify(favorites, null, 2), 'utf8');
};

const fetchFromApi = async (endpoint) => {
  const response = await fetch(`${API_BASE}${endpoint}`);
  if (!response.ok) {
    throw new Error('Recipe API failed');
  }
  return response.json();
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.get('/api/search', async (req, res) => {
  const query = (req.query.q || '').trim();
  if (!query) {
    return res.status(400).json({ error: 'Query parameter q is required' });
  }

  try {
    const data = await fetchFromApi(`/search.php?s=${encodeURIComponent(query)}`);
    const meals = (data.meals || []).map((meal) => ({
      idMeal: meal.idMeal,
      strMeal: meal.strMeal,
      strCategory: meal.strCategory,
      strArea: meal.strArea,
      strMealThumb: meal.strMealThumb,
    }));
    res.json({ meals });
  } catch (error) {
    res.status(502).json({ error: 'Unable to reach recipe service' });
  }
});

app.get('/api/recipe/:id', async (req, res) => {
  try {
    const data = await fetchFromApi(`/lookup.php?i=${req.params.id}`);
    if (!data.meals || !data.meals.length) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    const meal = data.meals[0];
    const ingredients = [];
    for (let i = 1; i <= 20; i += 1) {
      const ingredient = meal[`strIngredient${i}`];
      const measure = meal[`strMeasure${i}`];
      if (ingredient && ingredient.trim()) {
        ingredients.push({ ingredient: ingredient.trim(), measure: (measure || '').trim() });
      }
    }
    res.json({ meal: { ...meal, ingredients } });
  } catch (error) {
    res.status(502).json({ error: 'Unable to fetch recipe details' });
  }
});

app.get('/api/favorites', async (req, res) => {
  try {
    const favorites = await readFavorites();
    res.json({ favorites });
  } catch {
    res.status(500).json({ error: 'Unable to read favorites' });
  }
});

app.post('/api/favorites', async (req, res) => {
  const { idMeal, strMeal, strMealThumb } = req.body || {};
  if (!idMeal || !strMeal) {
    return res.status(400).json({ error: 'idMeal and strMeal are required' });
  }

  try {
    const favorites = await readFavorites();
    const exists = favorites.some((fav) => fav.idMeal === idMeal);
    if (exists) {
      return res.status(200).json({ favorites });
    }
    const entry = { idMeal, strMeal, strMealThumb: strMealThumb || '' };
    favorites.push(entry);
    await writeFavorites(favorites);
    res.status(201).json({ favorites });
  } catch {
    res.status(500).json({ error: 'Unable to save favorite' });
  }
});

app.delete('/api/favorites/:id', async (req, res) => {
  try {
    const favorites = await readFavorites();
    const next = favorites.filter((fav) => fav.idMeal !== req.params.id);
    await writeFavorites(next);
    res.json({ favorites: next });
  } catch {
    res.status(500).json({ error: 'Unable to remove favorite' });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Recipe Explorer server running at http://localhost:${3000}`);
});

