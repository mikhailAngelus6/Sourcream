const express = require('express');
const { cacheMiddleware } = require('../middlewares/CacheAPI');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ message: `Welcome to Sourcream API 👋. Read documentation 📁: ${process.env.BASE_URL}/docs` });
});

// Anime Api
const List = require('../controllers/AnimeAPI/List');
router.get('/list', cacheMiddleware, List.index);

const Search = require('../controllers/AnimeAPI/Search');
router.get('/search', cacheMiddleware, Search.index);

const Alphabet = require('../controllers/AnimeAPI/Alphabet');
router.get('/alphabet', cacheMiddleware, Alphabet.index);

const Filter = require('../controllers/AnimeAPI/Filter');
router.get('/filter/advance', cacheMiddleware, Filter.index);
router.get('/filter/order', cacheMiddleware, Filter.Order);
router.get('/filter/type', cacheMiddleware, Filter.Type);
router.get('/filter/genre', cacheMiddleware, Filter.Genre);
router.get('/filter/status', cacheMiddleware, Filter.Status);
router.get('/filter/alphabet', cacheMiddleware, Filter.Alphabet);

const Detail = require('../controllers/AnimeAPI/Detail');
router.get('/detail/:slug', cacheMiddleware, Detail.index);

const Episode = require('../controllers/AnimeAPI/Episode');
router.get('/episode/:slug', cacheMiddleware, Episode.index);

// GogoAnime API (Sub & Dub English)
const GogoList = require('../controllers/GogoAPI/List');
router.get('/en/list', cacheMiddleware, GogoList.index);

const GogoSearch = require('../controllers/GogoAPI/Search');
router.get('/en/search', cacheMiddleware, GogoSearch.index);

const GogoDetail = require('../controllers/GogoAPI/Detail');
router.get('/en/detail/:slug', cacheMiddleware, GogoDetail.index);

const GogoEpisode = require('../controllers/GogoAPI/Episode');
router.get('/en/episode/:slug', cacheMiddleware, GogoEpisode.index);

module.exports = router;