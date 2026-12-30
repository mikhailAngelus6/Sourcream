const { pool, getUserFromRequest } = require('../helpers/NeonHelper');

exports.statuses = async (req, res) => {
  if (!pool) return res.json({ success: false, items: [] });
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.status(401).json({ success: false, items: [] });
    const { rows } = await pool.query(
      'select anime_slug as slug, status from public.watchlist where user_id = $1',
      [user.id]
    );
    res.json({ success: true, items: rows });
  } catch (error) {
    console.error('Watchlist status lookup error:', error.message);
    res.status(500).json({ success: false, items: [] });
  }
};

exports.index = async (req, res) => {
  if (!pool) return res.redirect('/login');
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.redirect('/login');

    const { rows } = await pool.query(
      `select w.*,
              coalesce(p.progress_episode, 0) as "progressEpisode"
       from public.watchlist w
       left join (
         select anime_slug, max(episode_number) as progress_episode
         from public.watch_progress
         where user_id = $1
         group by anime_slug
       ) p on p.anime_slug = w.anime_slug
       where w.user_id = $1
       order by w.created_at desc`,
      [user.id]
    );

    res.render('watchlist', {
      site_title: 'Watchlist | Sourcream',
      site_desc: 'Anime saved to your watchlist.',
      site_keyword: 'watchlist anime',
      site_url: req.domain,
      data: rows,
      currentUser: user
    });
  } catch (error) {
    console.error('Watchlist error:', error.message);
    res.status(500).render('500', { site_title: 'Watchlist | Sourcream', site_desc: 'Watchlist is unavailable.', site_keyword: 'watchlist', site_url: req.domain });
  }
};

exports.add = async (req, res) => {
  if (!pool) return res.status(503).json({ success: false, message: 'Watchlist requires DATABASE_URL to be configured.' });
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.status(401).json({ success: false, message: 'Please log in first.' });
    const slug = typeof req.body.slug === 'string' ? req.body.slug.trim() : '';
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const image = typeof req.body.image === 'string' ? req.body.image.trim() : '';
    const allowedStatuses = ['planned', 'watching', 'watched', 'on_hold', 'dropped'];
    if (!slug || !title || slug.length > 255 || title.length > 500) {
      return res.status(400).json({ success: false, message: 'Anime title and slug are required.' });
    }
    if (!allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: 'Choose a valid watch status.' });
    }
    const status = req.body.status;
    await pool.query(
      `insert into public.watchlist (user_id, anime_slug, title, image, status)
       values ($1, $2, $3, $4, $5)
       on conflict (user_id, anime_slug)
       do update set title = excluded.title, image = excluded.image, status = excluded.status`,
      [user.id, slug, title, image || null, status]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Watchlist save error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to save the watchlist.' });
  }
};

exports.remove = async (req, res) => {
  if (!pool) return res.status(503).json({ success: false, message: 'Watchlist requires DATABASE_URL to be configured.' });
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.status(401).json({ success: false });
    await pool.query(
      'delete from public.watchlist where user_id = $1 and anime_slug = $2',
      [user.id, req.params.slug]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not remove the watchlist item.' });
  }
};

exports.status = async (req, res) => {
  if (!pool) return res.status(503).json({ success: false });
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.status(401).json({ success: false });
    const { rows } = await pool.query(
      'select status from public.watchlist where user_id = $1 and anime_slug = $2',
      [user.id, req.params.slug]
    );
    res.json({ success: true, status: rows[0]?.status || null });
  } catch (error) {
    res.status(500).json({ success: false });
  }
};
