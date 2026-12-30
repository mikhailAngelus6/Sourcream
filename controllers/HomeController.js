const apiClient = require('../services/InternalApiClient');
const { repairTextFields, formatDateLabel } = require('../helpers/TextHelper');
require('dotenv').config();

const DAILY_SPOTLIGHT_PROMPTS = [
    'cinematic futuristic city at blue hour, neon reflections, atmospheric architecture, no text',
    'beautiful anime-inspired traveler on a quiet hill above a glowing city, cinematic sunset, no text',
    'coastal city after rain, glass towers, warm windows, dramatic clouds, high detail, no text',
    'anime-inspired character under a red umbrella in a lantern-lit street, cinematic composition, no text',
    'peaceful mountain city in spring, soft mist, vivid colors, detailed environment concept art, no text',
    'night train crossing a luminous modern city, cinematic wide shot, atmospheric, no text',
    'anime-inspired swordswoman overlooking a floating city, golden sky, polished illustration, no text',
    'quiet cyberpunk alley with flowering trees and rain reflections, cinematic, no text'
];

function getDailySpotlights() {
    const daySeed = Math.floor(Date.now() / 86400000);
    return DAILY_SPOTLIGHT_PROMPTS.map((prompt, index) => ({
        title: '',
        image: `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1920&height=800&nologo=true&seed=${daySeed + index}`
    }));
}

function getCurrentSeasonLabel(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Tokyo',
        month: 'numeric',
        year: 'numeric'
    }).formatToParts(date);
    const month = Number(parts.find(part => part.type === 'month')?.value) - 1;
    const year = parts.find(part => part.type === 'year')?.value;
    const season = month < 3 ? 'Winter' : month < 6 ? 'Spring' : month < 9 ? 'Summer' : 'Fall';
    return `${season} ${year}`;
}

function formatEpisodeReleaseDate(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const text = value.trim();
    const relative = text.match(/^(\d+)\s+(minute|hour|day|week)s?\s+ago$/i);
    if (relative) {
        const unitMs = { minute: 60000, hour: 3600000, day: 86400000, week: 604800000 }[relative[2].toLowerCase()];
        return formatDateLabel(new Date(Date.now() - Number(relative[1]) * unitMs).toISOString());
    }
    if (/^(today|just now)$/i.test(text)) return formatDateLabel(new Date().toISOString());
    if (/^yesterday$/i.test(text)) return formatDateLabel(new Date(Date.now() - 86400000).toISOString());
    return formatDateLabel(text);
}

exports.index = async (req, res) => {
    try {
        const fetchSection = async (order) => {
            const maxAttempts = 2;
            for (let attempt = 1; attempt <= maxAttempts; attempt++) {
                try {
                    const r = await apiClient.get(`${process.env.BASE_URL}/v1/list?order=${order}`, {
                        headers: { 'x-api-key': process.env.API_KEY },
                        timeout: 20000
                    });
                    const items = repairTextFields((r.data?.data || []).slice(0, 10));
                    if (items.length > 0 || attempt === maxAttempts) return items;
                } catch (err) {
                    console.error(`Failed to fetch section ${order} (attempt ${attempt}/${maxAttempts}):`, err.message);
                    if (attempt === maxAttempts) return [];
                }
            }
            return [];
        };

        const fetchAlphabet = async () => {
            try {
                const r = await apiClient.get(`${process.env.BASE_URL}/v1/filter/alphabet`, {
                    headers: { 'x-api-key': process.env.API_KEY },
                    timeout: 8000
                });
                return repairTextFields(r.data?.data || []);
            } catch (err) {
                return [];
            }
        };

        // Fetch all 5 anime sections + alphabet concurrently
        const [
            latestEpisodes,
            newSeason,
            popular,
            newMovies,
            popularMovies,
            alphabet
        ] = await Promise.all([
            fetchSection('baru'),
            fetchSection('season'),
            fetchSection('populer'),
            fetchSection('movie_terbaru'),
            fetchSection('movie_populer'),
            fetchAlphabet()
        ]);

        const cleanEpisodeLabels = (items) => items.map(item => ({
            ...item,
            releasedDateLabel: formatEpisodeReleaseDate(item.releasedDate || item.releaseDate || item.released || item.release_date || ''),
            episodes: typeof item.episodes === 'string'
                ? item.episodes.replace(/^[\s\S]*?Updated:\s*/i, '').trim()
                : item.episodes
        }));
        const seasonLabel = getCurrentSeasonLabel();

        res.render('home', { 
            site_title: 'Home | Sourcream Anime Streaming',
            site_desc: 'Stream anime and anime movies in HD on Sourcream.',
            site_keyword: 'anime, watch anime, latest anime episodes, anime movies, anime streaming',
            site_url: req.domain,
            data: { 
                spotlight: getDailySpotlights(),
                latestEpisodes: cleanEpisodeLabels(latestEpisodes),
                newSeason: cleanEpisodeLabels(newSeason).map(item => ({ ...item, seasonYearLabel: seasonLabel })),
                popular: cleanEpisodeLabels(popular),
                newMovies: cleanEpisodeLabels(newMovies),
                popularMovies: cleanEpisodeLabels(popularMovies)
            },
            alphabet 
        });

    } catch (error) {
        console.error('HomeController Error:', error.message);
        res.status(500).render('500', { 
            site_title: 'Something Went Wrong | Anime',
            site_desc: 'Could not load the anime homepage. Please try again later.',
            site_keyword: 'error',
            site_url: req.domain,
        });
    }
};
