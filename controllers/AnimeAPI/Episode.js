const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');
const { setCache } = require('../../middlewares/CacheAPI');

const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const GOGO_BASE = 'https://ww4.gogoanimes.fi';

exports.index = async (req, res) => {
  try {
    const { slug } = req.params;
    if (!slug) {
      return res.status(400).json({ success: false, message: 'Episode slug is required.' });
    }

    const cleanSlug = slug.replace(/^nonton-/, '').trim();
    const url = `${GOGO_BASE}/${cleanSlug}`;

    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      },
      httpsAgent,
      timeout: 12000
    });

    const $ = cheerio.load(response.data);

    const title = $('h1').text().trim() || cleanSlug.replace(/-/g, ' ').toUpperCase();
    let videoEmbedUrl = $('div.play-video iframe').attr('src') || '';
    if (videoEmbedUrl.startsWith('//')) {
      videoEmbedUrl = `https:${videoEmbedUrl}`;
    }

    const description = $('.description').text().trim() || $('.anime_video_body p').text().trim() || '-';

    // Extract anime series reference
    const rawAnimeHref = $('.anime-info a').attr('href') || $('a[href*="/category/"]').attr('href') || '';
    const animeSlug = rawAnimeHref.replace(/^\/?category\//, '').replace(/^\//, '').trim() || cleanSlug.replace(/-episode-\d+.*$/, '');
    const animeTitle = $('.anime-info a').text().trim() || $('a[href*="/category/"]').first().text().trim() || animeSlug.replace(/-/g, ' ').toUpperCase();

    // Extract servers
    const servers = [];
    $('.anime_muti_link ul li a').each((i, el) => {
      let vUrl = $(el).attr('data-video') || '';
      if (vUrl.startsWith('//')) vUrl = `https:${vUrl}`;
      servers.push({
        title: $(el).text().replace('Choose this server', '').trim() || `Server ${i + 1}`,
        link: vUrl
      });
    });

    // Compute prev and next episode
    let prevEpisode = null;
    let nextEpisode = null;
    const epMatch = cleanSlug.match(/^(.*)-episode-(\d+(\.\d+)?)$/i);
    if (epMatch) {
      const prefix = epMatch[1];
      const epNum = parseFloat(epMatch[2]);
      if (epNum > 1) {
        prevEpisode = `${prefix}-episode-${epNum - 1}`;
      }
      nextEpisode = `${prefix}-episode-${epNum + 1}`;
    }

    // Extract episode list directly from episode page if available
    const episodesList = [];
    $('#episode_related li a').each((i, el) => {
      const epName = $(el).find('.name').text().trim() || `Episode ${i + 1}`;
      const epHref = $(el).attr('href')?.replace(/^\//, '').trim() || '';
      if (epHref) {
        episodesList.push({
          title: epName.toUpperCase().startsWith('EP') ? epName.replace(/^EP\s*/i, 'Episode ') : epName,
          slug: epHref
        });
      }
    });

    const results = {
      title,
      slug: cleanSlug,
      animeSlug,
      animeTitle,
      description,
      videoEmbedUrl,
      serverOptions: servers,
      prevEpisode,
      nextEpisode,
      episodesList
    };

    const responseData = { success: true, data: results };
    setCache(res.cacheKey, responseData);
    res.json(responseData);

  } catch (error) {
    console.error('AnimeAPI Episode Error:', error.message);
    res.status(500).json({ success: false, message: 'Could not load the episode.' });
  }
};
