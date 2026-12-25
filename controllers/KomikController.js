const apiClient = require('../services/InternalApiClient');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const fetchSection = async (order, type = '') => {
            try {
                let url = `${process.env.BASE_URL}/v1/komik/list?order=${order}&limit=10`;
                if (type) url += `&type=${type}`;
                const r = await apiClient.get(url, {
                    headers: { 'x-api-key': process.env.API_KEY },
                    timeout: 10000
                });
                return (r.data?.data || []).slice(0, 10);
            } catch (err) {
                console.error(`Failed to fetch comics section ${order} ${type}:`, err.message);
                return [];
            }
        };

        // Fetch 5 comic sections in parallel
        const [
            latestChapters,
            newManga,
            popularManga,
            topRated,
            popularManhwa
        ] = await Promise.all([
            fetchSection('update'),
            fetchSection('baru'),
            fetchSection('populer'),
            fetchSection('peringkat'),
            fetchSection('populer', 'manhwa')
        ]);

        const cleanLatestChapter = (items) => items.map(item => ({
            ...item,
            latestChapter: typeof item.latestChapter === 'string'
                ? item.latestChapter.replace(/^[\s\S]*?Updated:\s*/i, '').trim()
                : item.latestChapter
        }));

        const cleanedLatestChapters = cleanLatestChapter(latestChapters);
        const cleanedNewManga = cleanLatestChapter(newManga);
        const cleanedPopularManga = cleanLatestChapter(popularManga);
        const cleanedTopRated = cleanLatestChapter(topRated);
        const cleanedPopularManhwa = cleanLatestChapter(popularManhwa);
		
        const alphabet = Array.from({ length: 26 }, (_, i) => {
            const letter = String.fromCharCode(65 + i);
            return { slug: letter, title: letter };
        });

        res.render('komik', { 
            site_title: 'Home | Read Comics Online | Sourcream',
            site_desc: 'Read manga, manhwa, and manhua on Sourcream.',
            site_keyword: 'comics, manga, manhwa, webtoons, latest comics, popular comics',
            site_url: req.domain,
            data: { 
                latestChapters: cleanedLatestChapters,
                newManga: cleanedNewManga,
                popularManga: cleanedPopularManga,
                topRated: cleanedTopRated,
                popularManhwa: cleanedPopularManhwa
            },
            alphabet
        });

    } catch (error) {
        console.error('KomikController Error:', error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Comics',
            site_desc: 'Could not load the comics catalog. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
