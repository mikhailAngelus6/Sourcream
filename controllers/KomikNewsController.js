const apiClient = require('../services/InternalApiClient');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const order = req.query.order || 'update';
        const type = req.query.type || '';
        const page = Math.max(1, parseInt(req.query.page) || 1);

        let apiUrl = `${process.env.BASE_URL}/v1/komik/list?order=${encodeURIComponent(order)}&page=${page}&limit=24`;
        if (type) apiUrl += `&type=${encodeURIComponent(type)}`;

        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY },
            timeout: 15000
        });

        const { data } = response.data;
        const nextPage = data && data.length >= 10 ? page + 1 : null;
        const prevPage = page > 1 ? page - 1 : null;

        let pageTitle = 'Latest Chapters | Comics';
        let pageDesc = 'The latest manga chapter releases.';
        if (type === 'manhwa') {
            pageTitle = 'Popular Manhwa & Webtoons | Comics';
            pageDesc = 'Popular Korean manhwa and webtoons.';
        } else if (order === 'baru') {
            pageTitle = 'New Comics | Comics';
            pageDesc = 'Recently released manga series.';
        } else if (order === 'populer') {
            pageTitle = 'Popular Comics | Comics';
            pageDesc = 'The most-read and most-loved manga titles.';
        }

        res.render('komik-news', { 
            site_title: pageTitle,
            site_desc: pageDesc,
            site_keyword: 'latest comics, manga updates, popular manhwa, read comics, new comics',
            site_url: req.domain,
            data: data || [],
            order,
            type,
            nextPage,
            prevPage,
            currentPage: page
        });
    } catch (error) {
        console.error('KomikNewsController Error:', error.response?.data || error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Comics',
            site_desc: 'Could not load comics. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
