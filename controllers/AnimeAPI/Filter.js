const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');
const { setCache } = require('../../middlewares/CacheAPI');

const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const GOGO_BASE = 'https://ww4.gogoanimes.fi';

exports.index = async (req, res) => {
  try {
    const { genre = "action", page = 1 } = req.query;
    const genreMap = {
      'aksi': 'action',
      'anak-anak': 'kids',
      'luar-angkasa': 'space',
      'dimensia': 'dementia',
      'sihir': 'magic',
      'olahraga': 'sports',
      'misteri': 'mystery',
      'kehidupan-sekolah': 'school',
      'romantis': 'romance',
      'petualangan': 'adventure',
      'komedi': 'comedy',
      'fantasi': 'fantasy',
      'horor': 'horror',
      'supranatural': 'supernatural',
      'psikologis': 'psychological'
    };
    const cleanGenre = genreMap[genre.toLowerCase()] || genre.toLowerCase().replace(/\s+/g, '-');
    const url = `${GOGO_BASE}/genre/${encodeURIComponent(cleanGenre)}?page=${page}`;

    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      },
      httpsAgent,
      timeout: 12000
    });

    const $ = cheerio.load(response.data);
    const results = [];

    $('.last_episodes ul.items li').each((i, element) => {
      const title = $(element).find('.name a').attr('title') || $(element).find('.name a').text().trim();
      const rawHref = $(element).find('.name a').attr('href') || '';
      const slug = rawHref.replace(/^\/?category\//, '').replace(/^\//, '').trim();

      let image = $(element).find('.img img').attr('src') || '';
      if (image && !image.startsWith('http')) {
        image = `${GOGO_BASE}${image.startsWith('/') ? '' : '/'}${image}`;
      }

      const released = $(element).find('.released').text().replace(/^Released:\s*/i, '').trim();
      const isDub = title.toLowerCase().includes('(dub)');

      if (slug && title) {
        results.push({
          title,
          slug,
          image,
          episodes: released || 'Available',
          status: isDub ? 'Dub' : 'Sub',
          type: isDub ? 'DUB' : 'TV'
        });
      }
    });

    const responseData = { success: true, data: results };
    setCache(res.cacheKey, responseData);
    res.json(responseData);

  } catch (error) {
    console.error('AnimeAPI Filter error:', error.message);
    res.status(500).json({ success: false, message: 'Could not load data.' });
  }
};

exports.Order = async (req, res) => {
  try {
    const data = [
      { slug: "default", title: "Default" },
      { slug: "abjad", title: "Title A–Z" },
      { slug: "dari-z", title: "Title Z–A" },
      { slug: "update", title: "Recently Updated" },
      { slug: "publikasi", title: "Recently Added" },
      { slug: "populer", title: "Most Popular" },
      { slug: "baru", title: "Newest Releases" },
      { slug: "lama", title: "Oldest Releases" },
      { slug: "rating", title: "Top Rated" }
    ];
    const responseData = { success: true, data };
    setCache(res.cacheKey, responseData);
    res.json(responseData);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load data.' });
  }
};

exports.Type = async (req, res) => {
  try {
    const data = [
      { slug: "", title: "All" },
      { slug: "TV", title: "TV" },
      { slug: "Movie", title: "Movie" },
      { slug: "OVA", title: "OVA" },
      { slug: "ONA", title: "ONA" },
      { slug: "Special", title: "Special" },
      { slug: "Music", title: "Music" }
    ];
    const responseData = { success: true, data };
    setCache(res.cacheKey, responseData);
    res.json(responseData);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load data.' });
  }
};

exports.Genre = async (req, res) => {
  try {
    const data = [
      { slug: "aksi", title: "Action" },
      { slug: "anak-anak", title: "Kids" },
      { slug: "luar-angkasa", title: "Space" },
      { slug: "avant-garde", title: "Avant Garde" },
      { slug: "dementia", title: "Dementia" },
      { slug: "donghua", title: "Donghua" },
      { slug: "drama", title: "Drama" },
      { slug: "ecchi", title: "Ecchi" },
      { slug: "fantasi", title: "Fantasy" },
      { slug: "game", title: "Game" },
      { slug: "harem", title: "Harem" },
      { slug: "historis", title: "Historical" },
      { slug: "horor", title: "Horror" },
      { slug: "isekai", title: "Isekai" },
      { slug: "josei", title: "Josei" },
      { slug: "kehidupan-sekolah", title: "School Life" },
      { slug: "komedi", title: "Comedy" },
      { slug: "magis", title: "Magic" },
      { slug: "mecha", title: "Mecha" },
      { slug: "misteri", title: "Mystery" },
      { slug: "musik", title: "Music" },
      { slug: "olahraga", title: "Sports" },
      { slug: "parodi", title: "Parodi" },
      { slug: "petualangan", title: "Adventure" },
      { slug: "psikologis", title: "Psychological" },
      { slug: "reinkarnasi", title: "Reincarnation" },
      { slug: "romantis", title: "Romance" },
      { slug: "samurai", title: "Samurai" },
      { slug: "seinen", title: "Seinen" },
      { slug: "shoujo", title: "Shoujo" },
      { slug: "shounen", title: "Shounen" },
      { slug: "slice-of-life", title: "Slice of Life" },
      { slug: "super-power", title: "Super Power" },
      { slug: "supranatural", title: "Supernatural" },
      { slug: "suspense", title: "Suspense" },
      { slug: "thriller", title: "Thriller" }
    ];
    const responseData = { success: true, data };
    setCache(res.cacheKey, responseData);
    res.json(responseData);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load data.' });
  }
};

exports.Status = async (req, res) => {
  try {
    const data = [
      { slug: "", title: "All" },
      { slug: "ongoing", title: "Airing" },
      { slug: "completed", title: "Completed" }
    ];
    const responseData = { success: true, data };
    setCache(res.cacheKey, responseData);
    res.json(responseData);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load data.' });
  }
};

exports.Alphabet = async (req, res) => {
  try {
    const data = [{ slug: '#', title: '#' }, ...Array.from({ length: 26 }, (_, i) => {
      const letter = String.fromCharCode(65 + i);
      return { slug: letter, title: letter };
    })];
    const responseData = { success: true, data };
    setCache(res.cacheKey, responseData);
    res.json(responseData);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load data.' });
  }
};
