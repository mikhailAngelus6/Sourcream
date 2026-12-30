const apiClient = require('../services/InternalApiClient');
const { getAnimeRelations } = require('../services/AnimeRelationsService');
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

        const apiUrl = `${process.env.BASE_URL}/v1/detail/${slug}`;
        const baseSlug = slug.replace(/-dub$/i, '');
        const slugIsDub = /-dub$/i.test(slug);
        const companionSlug = slugIsDub ? baseSlug : `${baseSlug}-dub`;
        const companionPromise = apiClient.get(`${process.env.BASE_URL}/v1/detail/${companionSlug}`, {
            headers: { 'x-api-key': process.env.API_KEY },
            timeout: 1500
        }).catch(() => null);
        // The sidebar list does not depend on the anime detail response, so
        // fetch both together instead of adding its network time to navigation.
        const sidebarPromise = apiClient.get(`${process.env.BASE_URL}/v1/list?order=populer`, {
            headers: { 'x-api-key': process.env.API_KEY },
            timeout: 1500
        }).catch(() => null);
        const [response, responseSidebar, companionResponse] = await Promise.all([
            apiClient.get(apiUrl, {
                headers: { 'x-api-key': process.env.API_KEY },
                timeout: 12000
            }),
            sidebarPromise,
            companionPromise
        ]);
        const data = repairTextFields(response.data.data);
        const relationsPromise = getAnimeRelations(data.title).catch(() => []);

        const isDubPage = /-dub$/i.test(slug) || /\(dub\)/i.test(data.title || '');
        let companionData = null;

        if (companionSlug !== slug) {
            try {
                const candidate = repairTextFields(companionResponse?.data?.data);
                const candidateIsDub = /-dub$/i.test(companionSlug) || /\(dub\)/i.test(candidate?.title || '');
                if (candidate && candidateIsDub) companionData = candidate;
            } catch (error) {
                // Dub is optional; the subtitle version remains fully usable.
            }
        }

        // Sort episodes ascending (1 to N)
        const rawEpisodes = data.episodesList || [];
        const getEpisodeNumber = (episode) => {
            const source = `${episode.slug || ''} ${episode.title || ''}`;
            const match = source.match(/episode-(\d+(\.\d+)?)/i) || source.match(/\b(\d+(\.\d+)?)\b/);
            return match ? parseFloat(match[1] || match[0]) : 0;
        };
        const sortEpisodes = (episodes) => [...(episodes || [])].sort((a, b) => {
            const matchA = a.slug ? a.slug.match(/episode-(\d+(\.\d+)?)/i) : (a.title ? a.title.match(/\d+(\.\d+)?/) : null);
            const matchB = b.slug ? b.slug.match(/episode-(\d+(\.\d+)?)/i) : (b.title ? b.title.match(/\d+(\.\d+)?/) : null);
            const numA = matchA ? parseFloat(matchA[1] || matchA[0]) : 0;
            const numB = matchB ? parseFloat(matchB[1] || matchB[0]) : 0;
            return numA - numB;
        });
        const sortedEpisodes = sortEpisodes(rawEpisodes);
        const sortedCompanionEpisodes = sortEpisodes(companionData?.episodesList);
        const episodeMap = new Map();

        sortedEpisodes.forEach((episode) => {
            episodeMap.set(getEpisodeNumber(episode), { ...episode, subSlug: isDubPage ? null : episode.slug, dubSlug: isDubPage ? episode.slug : null });
        });
        sortedCompanionEpisodes.forEach((episode) => {
            const number = getEpisodeNumber(episode);
            const merged = episodeMap.get(number) || { ...episode };
            merged.subSlug = isDubPage ? episode.slug : (merged.subSlug || null);
            merged.dubSlug = isDubPage ? (merged.dubSlug || null) : episode.slug;
            if (!merged.slug) merged.slug = merged.subSlug || merged.dubSlug;
            episodeMap.set(number, merged);
        });

        const mergedEpisodes = Array.from(episodeMap.values()).sort((a, b) => getEpisodeNumber(a) - getEpisodeNumber(b));
        mergedEpisodes.forEach((episode) => {
            episode.slug = episode.subSlug || episode.dubSlug;
        });
        const hasDub = mergedEpisodes.some((episode) => episode.dubSlug);
        const hasSub = mergedEpisodes.some((episode) => episode.subSlug);
        const displayData = { ...data, title: (data.title || '').replace(/\s*\(dub\)\s*/i, '').trim() };
        const relatedAnime = await relationsPromise;

		const dataSidebar = repairTextFields(responseSidebar?.data?.data || []);
		const getDataSidebar = dataSidebar.sort(() => 0.8 - Math.random()).slice(0, 8);
		
        const currentUser = res.locals.currentUser;
        let watchedEpisodeNumbers = [];
        if (currentUser) {
            try {
                const { rows: progressRows } = await pool.query(
                    'select episode_number from public.watch_progress where user_id = $1 and anime_slug = $2',
                    [currentUser.id, displayData.slug]
                );
                watchedEpisodeNumbers = progressRows.map(row => Number(row.episode_number)).filter(Number.isFinite);
            } catch (error) {
                // Progress must not prevent the anime detail page from rendering.
                console.error('Detail progress lookup error:', error.message);
            }
        }
        res.locals = {
            site_title: `${displayData.title} | Anime`,
            site_desc: `${data.description}`,
            site_keyword: 'anime details, watch anime, anime catalog, anime streaming',
            site_url: req.domain,
            currentUser
        };

        res.render('detail', { 
            data: displayData,
            episodes: mergedEpisodes,
            hasDub,
            hasSub,
            variant: isDubPage ? 'dub' : 'sub',
            getDataSidebar,
			relatedAnime,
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
            site_desc: 'Could not load the data. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
