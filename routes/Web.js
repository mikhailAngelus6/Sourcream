const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const WatchlistController = require('../controllers/WatchlistController');
const ProgressController = require('../controllers/ProgressController');
const PreferencesController = require('../controllers/PreferencesController');
const { authRateLimit, sameOriginMutation } = require('../middlewares/RequestGuards');

router.get('/login', AuthController.loginPage);
router.post('/login', sameOriginMutation, authRateLimit, AuthController.login);
router.get('/register', AuthController.registerPage);
router.post('/register', sameOriginMutation, authRateLimit, AuthController.register);
router.post('/logout', sameOriginMutation, AuthController.logout);
router.get('/watchlist', WatchlistController.index);
router.get('/notifications', (req, res) => res.render('notifications', {
  site_title: 'Notifications | Sourcream',
  site_desc: 'Your anime notifications.',
  site_keyword: 'anime notifications',
  site_url: req.domain,
  data: []
}));
router.get('/api/watchlist', WatchlistController.statuses);
router.post('/api/watchlist', sameOriginMutation, WatchlistController.add);
router.delete('/api/watchlist/:slug', sameOriginMutation, WatchlistController.remove);
router.get('/api/watchlist/:slug/status', WatchlistController.status);
router.post('/api/progress', sameOriginMutation, ProgressController.mark);
router.post('/api/preferences/cover-censor', sameOriginMutation, PreferencesController.updateCoverCensor);

// --- 1. Anime Web Routes (Original UI Views powered by Gogoanime) ---
const HomePage = require('../controllers/HomeController');
router.get('/', HomePage.index);

const DetailPage = require('../controllers/DetailController');
router.get('/anime/:slug', DetailPage.index);

const EpisodePage = require('../controllers/EpisodeController');
router.get('/episode/:slug', EpisodePage.index);

const SearchPage = require('../controllers/SearchController');
router.get('/pencarian', SearchPage.index);
router.get('/search', SearchPage.index);
router.get('/api/anime-suggestions', SearchPage.suggestions);

const NewsPage = require('../controllers/NewsController');
router.get('/terbaru', NewsPage.index);
router.get('/musim-baru', (req, res, next) => {
    req.query.order = 'season';
    NewsPage.index(req, res, next);
});

const PopularPage = require('../controllers/PopularController');
router.get('/populer', PopularPage.index);

const MoviePage = require('../controllers/MovieController');
router.get('/movies', MoviePage.index);
router.get('/movie', MoviePage.index);

const OldPage = require('../controllers/OldController');
router.get('/terlama', OldPage.index);

const RangkingPage = require('../controllers/RangkingController');
router.get('/peringkat', RangkingPage.index);

const FilterPage = require('../controllers/FilterController');
router.get('/filter', FilterPage.index);

const Alphabet = require('../controllers/AlphabetController');
router.get('/alphabet', Alphabet.index);

const DocsPage = require('../controllers/DocsController');
router.get('/docs', DocsPage.index);

// Redirect /en aliases to root
router.get('/en', (req, res) => res.redirect('/'));
router.get('/en/anime/:slug', (req, res) => res.redirect(`/anime/${req.params.slug}`));
router.get('/en/episode/:slug', (req, res) => res.redirect(`/episode/${req.params.slug}`));
router.get('/en/search', (req, res) => res.redirect(`/search?q=${encodeURIComponent(req.query.q || '')}`));

module.exports = router;
