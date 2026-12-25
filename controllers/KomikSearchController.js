const apiClient = require('../services/InternalApiClient');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const q = req.query.q || '';
        const page = Number(req.query.page) || 1;
        const apiUrl = `${process.env.BASE_URL}/v1/komik/search?q=${encodeURIComponent(q)}&page=${page}`;

        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY }
        });

        const { data } = response.data; 
		
		const queryParams = new URLSearchParams({ q });
        const nextPage = data.length >= 10 ? `?${queryParams.toString()}&page=${page + 1}` : null;
        const prevPage = page > 1 ? `?${queryParams.toString()}&page=${page - 1}` : null;

        res.render('komik-search', { 
            site_title: 'Search | Comics',
			site_desc: 'Find the comics you are looking for quickly and easily.',
			site_keyword: 'search, anime search, search results',
            site_url: req.domain,
            query: q,
            data,
            nextPage,
            prevPage,
            currentPage: page
        });
    } catch (error) {
        console.error('Error fetching data:', error.response?.data || error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Comics',
            site_desc: 'Could not load the data. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
