const apiClient = require('../services/InternalApiClient');
const { pool } = require('../helpers/NeonHelper');
const { repairTextFields } = require('../helpers/TextHelper');
require('dotenv').config();

exports.index = async (req, res) => {
    try {
        const { slug } = req.params;
        
        if (!slug) {
            return res.status(400).render('404', { 
				site_title: 'Page Not Found | Anime',
				site_desc: '',
				site_keyword: '',
				site_url: req.domain
			});
        }

        const apiUrl = `${process.env.BASE_URL}/v1/episode/${slug}`;
        const response = await apiClient.get(apiUrl, {
            headers: { 'x-api-key': process.env.API_KEY },
            timeout: 12000
        });
        const data = repairTextFields(response.data.data);
		const displayData = { ...data, title: (data.title || '').replace(/\s*\(dub\)\s*/i, '').trim() };
        const cleanSlug = slug.replace(/^nonton-/, '').trim();
        const episodeVariantMatch = cleanSlug.match(/^(.*)-episode-(\d+(?:\.\d+)?)(.*)$/i);
        let companionData = null;
        let currentVariant = /-dub-episode-/i.test(cleanSlug) || /\(dub\)/i.test(data.title || '') ? 'dub' : 'sub';

        // Fetch companion audio and anime metadata concurrently so neither
        // optional request adds its latency to the other.
        const animeSlug = slug.replace(/^nonton-/, '').replace(/-episode-\d+.*$/, '').replace(/-dub$/i, '');
        let animeDetail = null;
        let animeTitle = animeSlug ? animeSlug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '';
        let companionPromise = Promise.resolve(null);
        if (episodeVariantMatch) {
            const prefix = episodeVariantMatch[1];
            const companionPrefix = /-dub$/i.test(prefix) ? prefix.replace(/-dub$/i, '') : `${prefix}-dub`;
            const companionSlug = `${companionPrefix}-episode-${episodeVariantMatch[2]}${episodeVariantMatch[3] || ''}`;
            companionPromise = apiClient.get(`${process.env.BASE_URL}/v1/episode/${companionSlug}`, {
                headers: { 'x-api-key': process.env.API_KEY },
                timeout: 1500
            }).catch(() => null);
        }
        const detailPromise = animeSlug
            ? apiClient.get(`${process.env.BASE_URL}/v1/detail/${animeSlug}`, {
                headers: { 'x-api-key': process.env.API_KEY },
                timeout: 1500
            }).catch(() => null)
            : Promise.resolve(null);
        const [companionResponse, animeRes] = await Promise.all([companionPromise, detailPromise]);
        if (companionResponse?.data?.data?.videoEmbedUrl) {
            companionData = repairTextFields(companionResponse.data.data);
        }
        if (animeRes?.data?.data) {
            animeDetail = repairTextFields(animeRes.data.data);
            animeTitle = animeDetail.title.replace(/\s*sub\s*indo/i, '').trim();
        }

        // Sort episodes in ascending order (Episode 1, 2, 3...)
        const rawEpisodes = (animeDetail?.episodesList && animeDetail.episodesList.length > 0) 
            ? animeDetail.episodesList 
            : (data.episodesList || []);
        const episodeNumber = (episode) => {
            const source = `${episode.slug || ''} ${episode.title || ''}`;
            const match = source.match(/episode-(\d+(?:\.\d+)?)/i) || source.match(/\b(\d+(?:\.\d+)?)\b/);
            return match ? Number(match[1] || match[0]) : null;
        };
        const episodeByNumber = new Map();
        rawEpisodes.forEach((episode, index) => {
            const number = episodeNumber(episode);
            if (number === null) {
                episodeByNumber.set(`special:${episode.slug || index}`, episode);
                return;
            }
            const current = episodeByNumber.get(number);
            const isDub = /(?:-dub(?:-|$)|\(dub\))/i.test(episode.slug || episode.title || '');
            const matchesCurrentAudio = currentVariant === 'dub' ? isDub : !isDub;
            if (!current || matchesCurrentAudio) episodeByNumber.set(number, episode);
        });
        const sortedEpisodes = [...episodeByNumber.values()].sort((a, b) => (episodeNumber(a) ?? Infinity) - (episodeNumber(b) ?? Infinity));

        const currentUser = res.locals.currentUser;
        let watchedEpisodeNumbers = [];
        if (currentUser && animeSlug) {
            try {
                const { rows: progressRows } = await pool.query(
                    'select episode_number from public.watch_progress where user_id = $1 and anime_slug = $2 and completed = true',
                    [currentUser.id, animeSlug]
                );
                watchedEpisodeNumbers = progressRows.map(row => Number(row.episode_number)).filter(Number.isFinite);
            } catch (error) {
                // Progress display is optional; keep the episode page available if it fails.
                console.error('Episode progress lookup error:', error.message);
            }
        }
        res.locals = {
            site_title: `${data.title} | Anime`,
			site_desc: 'Watch your favorite anime episodes in high quality.',
			site_keyword: 'watch anime, anime streaming, anime episodes, anime HD',
            site_url: req.domain,
            currentUser
        };

        res.render('episode', { 
            data: displayData,
			animeDetail,
			animeSlug,
			animeTitle,
			episodes: sortedEpisodes, 
            variantOptions: {
                sub: currentVariant === 'sub' ? data : companionData,
                dub: currentVariant === 'dub' ? data : companionData
            },
            currentVariant,
            currentSlug: slug,
			currentUser,
			watchedEpisodeNumbers
		});
    } catch (error) {
        console.error('Error fetching data:', error.response?.data || error.message);
        const statusCode = error.response?.status || 500;

        if (statusCode === 404) {
            return res.status(404).render('404', { 
                site_title: 'Page Not Found | Anime',
				site_desc: '',
				site_keyword: '',
				site_url: req.domain
			});
        }

        res.status(statusCode).render('500', { 
            site_title: 'Something Went Wrong | Anime',
            site_desc: 'Unable to load the page. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
