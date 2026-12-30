const { pool, getUserFromRequest } = require('../helpers/NeonHelper');

exports.mark = async (req, res) => {
  if (!pool) return res.status(503).json({ success: false, message: 'Progress tracking requires DATABASE_URL to be configured.' });
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.status(401).json({ success: false, message: 'Please sign in first.' });
    const animeSlug = typeof req.body.animeSlug === 'string' ? req.body.animeSlug.trim() : '';
    const animeTitle = typeof req.body.animeTitle === 'string' ? req.body.animeTitle.trim() : '';
    const episodeSlug = typeof req.body.episodeSlug === 'string' ? req.body.episodeSlug.trim() : '';
    const rawEpisodeNumber = typeof req.body.episodeNumber === 'string' || typeof req.body.episodeNumber === 'number'
      ? String(req.body.episodeNumber).trim()
      : '';
    const completed = req.body.completed === true;
    const number = rawEpisodeNumber ? Number(rawEpisodeNumber) : NaN;
    if (!animeSlug || !episodeSlug || !Number.isFinite(number) || number < 0) {
      return res.status(400).json({ success: false, message: 'A valid anime and episode are required.' });
    }

    await pool.query(
      `insert into public.watch_progress
         (user_id, anime_slug, anime_title, episode_slug, episode_number, watched_at, completed)
       values ($1, $2, $3, $4, $5, now(), $6)
       on conflict (user_id, anime_slug, episode_number)
       do update set episode_slug = excluded.episode_slug,
                     watched_at = now(),
                     completed = public.watch_progress.completed OR excluded.completed`,
      [user.id, animeSlug, animeTitle || animeSlug, episodeSlug, number, completed]
    );
    res.json({ success: true, episodeNumber: number, completed });
  } catch (error) {
    console.error('Progress save error:', error.message);
    res.status(500).json({ success: false, message: 'Could not save your progress.' });
  }
};
