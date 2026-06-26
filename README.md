# Recipe Explorer

Express-based mini project that helps you search for meals from the public [TheMealDB](https://www.themealdb.com/api.php) API, inspect instructions, and keep a local list of favorites.

## Getting started

```bash
npm install
npm run dev
# or npm start for production mode
```

Then open `http://localhost:3000` in the browser.

## Features

- Search meals via `/api/search?q=<term>` (proxied to TheMealDB)
- View detailed instructions and up to 20 ingredients via `/api/recipe/:id`
- Save/remove favorites locally through `/api/favorites`
- Responsive UI built with vanilla JS served from `public/`

Favorites are stored in `data/favorites.json`. Remove the file to reset your list.

