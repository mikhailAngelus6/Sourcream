const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

exports.index = (req, res) => {
    const docsPath = path.join(__dirname, '../database/docs.json');
    const docsData = JSON.parse(fs.readFileSync(docsPath, 'utf-8'));

    const data = marked(docsData.content);
    
    res.render('docs', {
        site_title: docsData.title,
        site_desc: 'API reference for Sourcream anime listing, search, detail, and episode endpoints.',
		site_keyword: 'anime API, Sourcream API, API reference, anime data',
        site_url: req.domain,
        docs: data
    });
};
