const axios = require('axios');
const NodeCache = require('node-cache');
const apiClient = require('./InternalApiClient');

const relationCache = new NodeCache({ stdTTL: 6 * 60 * 60, checkperiod: 30 * 60 });
const pendingLookups = new Map();
const ANILIST_URL = 'https://graphql.anilist.co';

const RELATION_LABELS = {
  SEQUEL: 'Next season',
  PREQUEL: 'Previous season',
  PARENT: 'Main series',
  SIDE_STORY: 'Side story',
  SPIN_OFF: 'Spin-off',
  ALTERNATIVE: 'Alternative version',
  OTHER: 'Related anime',
  SUMMARY: 'Recap',
  COMPILATION: 'Compilation',
  CONTAINS: 'Includes'
};

const RELATION_ORDER = [
  'SEQUEL', 'PREQUEL', 'PARENT', 'SIDE_STORY', 'SPIN_OFF',
  'ALTERNATIVE', 'OTHER', 'SUMMARY', 'COMPILATION', 'CONTAINS'
];

const RELATIONS_QUERY = `
  query AnimeRelations($search: String!) {
    Page(page: 1, perPage: 8) {
      media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        id
        title { romaji english native }
        relations {
          edges {
            relationType
            node {
              id
              type
              title { romaji english native }
              coverImage { large medium }
              format
              episodes
              seasonYear
              siteUrl
            }
          }
        }
      }
    }
  }
`;

function normalizeTitle(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\(dub\)|\(sub\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function titleValues(title = {}) {
  return [title.english, title.romaji, title.native].filter(Boolean);
}

function matchScore(expectedTitle, candidateTitles) {
  const expected = normalizeTitle(expectedTitle);
  if (!expected) return 0;

  return candidateTitles.reduce((best, title) => {
    const candidate = normalizeTitle(title);
    if (!candidate) return best;
    if (candidate === expected) return 1;
    if (candidate.includes(expected) || expected.includes(candidate)) {
      return Math.max(best, Math.min(candidate.length, expected.length) / Math.max(candidate.length, expected.length) * 0.9);
    }

    const left = new Set(expected.split(' '));
    const right = new Set(candidate.split(' '));
    const overlap = [...left].filter(word => right.has(word)).length;
    const score = (2 * overlap) / (left.size + right.size || 1);
    return Math.max(best, score);
  }, 0);
}

function mapRelation(edge) {
  const media = edge?.node;
  if (!media || media.type !== 'ANIME') return null;

  const titles = titleValues(media.title);
  const title = media.title?.english || media.title?.romaji || media.title?.native;
  if (!title || !media.siteUrl) return null;

  return {
    id: media.id,
    title,
    imageUrl: media.coverImage?.large || media.coverImage?.medium || '',
    format: media.format || '',
    episodes: media.episodes || null,
    year: media.seasonYear || null,
    relationType: edge.relationType,
    relationLabel: RELATION_LABELS[edge.relationType] || 'Related anime',
    url: media.siteUrl,
    _titles: titles
  };
}

async function fetchRelations(title) {
  const response = await axios.post(ANILIST_URL, {
    query: RELATIONS_QUERY,
    variables: { search: title }
  }, {
    timeout: 5000,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
  });

  const candidates = response.data?.data?.Page?.media || [];
  const bestMatch = candidates
    .map(media => ({ media, score: matchScore(title, titleValues(media.title)) }))
    .sort((a, b) => b.score - a.score)[0];

  // Avoid showing a different show when the provider title is too ambiguous.
  if (!bestMatch || bestMatch.score < 0.48) return [];

  const relations = (bestMatch.media.relations?.edges || [])
    .filter(edge => RELATION_ORDER.includes(edge.relationType))
    .map(mapRelation)
    .filter(Boolean);

  const uniqueRelations = [...new Map(relations.map(item => [item.id, item])).values()];
  uniqueRelations.sort((a, b) => RELATION_ORDER.indexOf(a.relationType) - RELATION_ORDER.indexOf(b.relationType));

  const selected = uniqueRelations.slice(0, 8);
  const withLocalLinks = await Promise.all(selected.map(async relation => {
    const searchTitle = relation._titles[0] || relation.title;
    try {
      const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
      const searchResponse = await apiClient.get(
        `${baseUrl}/v1/search?q=${encodeURIComponent(searchTitle)}`,
        { timeout: 3000 }
      );
      const results = searchResponse.data?.data || [];
      const match = results
        .map(result => ({ result, score: matchScore(searchTitle, [result.title]) }))
        .sort((a, b) => b.score - a.score)[0];

      if (match?.score >= 0.72 && match.result.slug) {
        relation.url = `/detail/${encodeURIComponent(match.result.slug)}`;
        relation.isInternal = true;
      }
    } catch (error) {
      // Keep the AniList preview available if the local catalog search is offline.
    }

    const { _titles, ...item } = relation;
    return item;
  }));

  return withLocalLinks;
}

async function getAnimeRelations(title) {
  const key = normalizeTitle(title);
  if (!key) return [];

  const cached = relationCache.get(key);
  if (cached) return cached;
  if (pendingLookups.has(key)) return pendingLookups.get(key);

  const lookup = fetchRelations(title)
    .then(relations => {
      relationCache.set(key, relations);
      return relations;
    })
    .catch(error => {
      console.warn('Anime relations lookup unavailable:', error.message);
      relationCache.set(key, [], 300);
      return [];
    })
    .finally(() => pendingLookups.delete(key));

  pendingLookups.set(key, lookup);
  return lookup;
}

module.exports = { getAnimeRelations };
