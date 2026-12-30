const { pool, getUserFromRequest } = require('../helpers/NeonHelper');

exports.updateCoverCensor = async (req, res) => {
  if (!pool) return res.status(503).json({ success: false, message: 'Preferences require DATABASE_URL to be configured.' });
  try {
    const user = await getUserFromRequest(req);
    if (!user) return res.status(401).json({ success: false, message: 'Please sign in first.' });
    if (typeof req.body.enabled !== 'boolean') {
      return res.status(400).json({ success: false, message: 'A valid censor preference is required.' });
    }

    await pool.query(
      'update public.users set censor_mature_covers = $1 where id = $2',
      [req.body.enabled, user.id]
    );
    return res.json({ success: true, enabled: req.body.enabled });
  } catch (error) {
    console.error('Cover censor preference save error:', error.message);
    return res.status(500).json({ success: false, message: 'Could not save this preference.' });
  }
};
