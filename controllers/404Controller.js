exports.index = (req, res) => {
    res.status(404).render('404', { 
        site_title: 'Page Not Found',
        site_desc: 'The page you requested could not be found or has been removed.',
		site_keyword: 'page not found, 404 error, missing page, broken link',
		site_url: req.domain
    });
};