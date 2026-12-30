const apiClient = require('../services/InternalApiClient');
const { repairTextFields } = require('../helpers/TextHelper');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const order = req.query.order || 'populer';
        const page = Math.max(1, parseInt(req.query.page) || 1);
        
        // Map order to API parameter
        const apiOrder = (order === 'terbaru' || order === 'movie_terbaru') ? 'movie_terbaru' : 'movie_populer';
        const apiUrl = `${process.env.BASE_URL}/v1/list?order=${apiOrder}&page=${page}`;

        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY },
            timeout: 15000
        });

        const data = repairTextFields(response.data.data);
        const nextPage = data && data.length >= 10 ? page + 1 : null;
        const prevPage = page > 1 ? page - 1 : null;

        res.render('movies', { 
            site_title: 'Anime Movies | Sourcream',
            site_desc: 'Browse the latest anime movies and the most popular films of all time.',
            site_keyword: 'anime movies, watch anime movies, anime films, movie streaming',
            site_url: req.domain,
            data: data || [],
            order,
            nextPage,
            prevPage,
            currentPage: page
        });
    } catch (error) {
        console.error('MovieController Error:', error.response?.data || error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Anime Movies',
            site_desc: 'Could not load movies. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
