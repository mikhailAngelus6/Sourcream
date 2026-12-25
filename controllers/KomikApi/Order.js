const { setCache } = require('../../middlewares/CacheAPI');

exports.index = async (req, res) => {
  try {
    const data = [
      { slug: "date", title: "Latest Releases" },
      { slug: "modified", title: "Most Popular" },
      { slug: "meta_value_num", title: "Top Rating" },
      { slug: "rand", title: "Random" }
    ];

    const responseData = { success: true, data };
    setCache(res.cacheKey, responseData);
    res.json(responseData);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Could not load sort options.' });
  }
};
