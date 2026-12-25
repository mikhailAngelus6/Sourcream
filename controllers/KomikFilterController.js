const apiClient = require('../services/InternalApiClient');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const type = req.query.type || '';
        const order = req.query.order || '';
        const genre = req.query.genre || '';
        const status = req.query.status || '';
        const page = Number(req.query.page) || 1;

        const apiUrl = `${process.env.BASE_URL}/v1/komik/list?type=${type}&order=${order}&genre=${genre}&status=${status}&page=${page}`;
        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY }
        });
        const { data } = response.data;

        const fetchFilter = async (url) => {
            try {
                const response = await apiClient.get(url, {
                    headers: { 'x-api-key': process.env.API_KEY }
                });
                return response.data?.data || [];
            } catch (error) {
                console.error(`Error fetching ${url}:`, error.response?.data || error.message);
                return [];
            }
        };

        const [filterOrder, filterType, filterGenre, filterStatus] = await Promise.all([
            fetchFilter(`${process.env.BASE_URL}/v1/komik/order`),
            fetchFilter(`${process.env.BASE_URL}/v1/komik/type`),
            fetchFilter(`${process.env.BASE_URL}/v1/komik/genre`),
            fetchFilter(`${process.env.BASE_URL}/v1/komik/status`)
        ]);

        const queryParams = new URLSearchParams({ genre, status, type, order });

        const nextPageUrl = data.length >= 10 ? `?${queryParams.toString()}&page=${page + 1}` : null;
        const prevPageUrl = page > 1 ? `?${queryParams.toString()}&page=${page - 1}` : null;

        res.render('komik-filter', { 
            site_title: 'Filter Comics',
            site_desc: 'Use the filters to find comics that match your preferences.',
			site_keyword: 'comic filter, sort comics, comic search, comic categories, comic genres',
            site_url: req.domain,
            data,
            filterOrder,
            filterType,
            filterGenre,
            filterStatus,
            order,
            type,
            status,
            genre,
            nextPageUrl,
            prevPageUrl,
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
