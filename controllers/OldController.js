const apiClient = require('../services/InternalApiClient');
const { repairTextFields } = require('../helpers/TextHelper');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const order = req.query.order || 'lama';
        const page = Number(req.query.page) || 1;
        const apiUrl = `${process.env.BASE_URL}/v1/list?order=${encodeURIComponent(order)}&page=${page}`;

        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY }
        });

        const data = repairTextFields(response.data.data);
        const nextPage = data && data.length >= 10 ? page + 1 : null;
        const prevPage = page > 1 ? page - 1 : null;

        res.render('old', { 
            site_title: 'Classic Anime | Anime',
			site_desc: 'Explore classic anime titles.',
			site_keyword: 'classic anime, older anime, anime archive',
            site_url: req.domain,
            data: data,
            nextPage,
            prevPage,
            currentPage: page
        });
    } catch (error) {
        console.error('Error fetching data:', error.response?.data || error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Anime',
            site_desc: 'Could not load the data. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
