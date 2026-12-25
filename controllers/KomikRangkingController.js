const apiClient = require('../services/InternalApiClient');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const apiUrl = `${process.env.BASE_URL}/v1/komik/list?order=meta_value_num&page=${page}&limit=24`;

        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY },
            timeout: 15000
        });

        const { data } = response.data;
        const nextPage = data && data.length >= 10 ? page + 1 : null;
        const prevPage = page > 1 ? page - 1 : null;

        res.render('komik-rangking', { 
            site_title: 'Top Rated | Comics',
            site_desc: 'Browse the highest-rated comics.',
            site_keyword: 'top comics, highest-rated comics, latest comics',
            site_url: req.domain,
            data: data || [],
            nextPage,
            prevPage,
            currentPage: page
        });
    } catch (error) {
        console.error('KomikRangkingController Error:', error.response?.data || error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Comics',
            site_desc: 'Could not load the data. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
