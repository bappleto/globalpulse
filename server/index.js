require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fetch = require('node-fetch');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('/Users/brandonappleton/INST377/Final Project/globalpulse/client'));

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

function scoreSentiment(text) {
    const pos = ['good','great','success','improve','growth','win','positive','hope','peace','agreement','advance','recovery','benefit'];
    const neg = ['bad','war','crisis','attack','conflict','fail','death','violence','threat','disaster','collapse','sanction','kill'];
    const lower = (text || '').toLowerCase();
    let score = 0;
    pos.forEach(w => { if (lower.includes(w)) score++; });
    neg.forEach(w => { if (lower.includes(w)) score--; });
    return {
        score: Math.max(-1, Math.min(1, score / 5)),
        label: score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral'
    };
}

app.get('/api/news', async (req, res) => {
    const { keyword, from, to, language = 'en', country } = req.query;
    if (!keyword) return res.status(400).json({ error: 'keyword is required' });

    try {
        const params = new URLSearchParams({
            text: keyword,
            'source-countries': country || 'us,gb,de,fr,jp,cn,in,br,au,ca,ru,za,mx,ar,ng',
            language,
            number: 50,
            'api-key': process.env.WORLD_NEWS_API_KEY
        });
        if (from) params.append('earliest-publish-date', from);
        if (to)   params.append('latest-publish-date', to);

        const apiRes = await fetch(`https://api.worldnewsapi.com/search-news?${params}`);
        const data = await apiRes.json();

        if (!apiRes.ok) return res.status(apiRes.status).json({ error: data.message || 'API error' });

        const articles = (data.news || []).map(a => {
            const { score, label } = scoreSentiment(a.title + ' ' + (a.text || ''));
            return {
                country: (a.source_country || 'unknown').toLowerCase(),
                title: a.title,
                url: a.url,
                source: a.source?.name || a.source_country,
                published_at: a.publish_date,
                sentiment_score: score,
                sentiment_label: label
            };
        });

        res.json({ keyword, articles, totalResults: articles.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/search', async (req, res) => {
    const { keyword, resultCount, articles = [] } = req.body;
    if (!keyword) return res.status(400).json({ error: 'keyword is required' });

    try {
        const { data: searchRow, error: searchErr } = await supabase
            .from('searches')
            .insert({ keyword, result_count: resultCount })
            .select()
            .single();
        if (searchErr) throw searchErr;

        if (articles.length > 0) {
            const { error: artErr } = await supabase
                .from('articles')
                .insert(articles.map(a => ({ ...a, keyword })));
            if (artErr) throw artErr;
        }

        res.status(201).json({
            message: 'Search logged and articles cached successfully',
            searchId: searchRow?.id,
            articlesInserted: articles.length
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to write to database', details: err.message });
    }
});

app.get('/api/articles', async (req, res) => {
    const { keyword, country, limit = 50 } = req.query;
    if (!keyword) return res.status(400).json({ error: 'keyword is required' });

    try {
        let query = supabase
            .from('articles')
            .select('*')
            .eq('keyword', keyword)
            .order('published_at', { ascending: false })
            .limit(parseInt(limit));

        if (country) query = query.eq('country', country);

        const { data: articles, error } = await query;
        if (error) throw error;

        const coverageByCountry = {};
        const sentimentSummary = { positive: 0, neutral: 0, negative: 0 };
        (articles || []).forEach(a => {
            coverageByCountry[a.country] = (coverageByCountry[a.country] || 0) + 1;
            sentimentSummary[a.sentiment_label || 'neutral']++;
        });

        res.json({ keyword, articles: articles || [], coverageByCountry, sentimentSummary });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/searches', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('searches')
            .select('*')
            .order('searched_at', { ascending: false })
            .limit(10);
        if (error) throw error;
        res.json({ searches: data || [] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/', (req, res) => {
    res.sendFile('/Users/brandonappleton/INST377/Final Project/globalpulse/client/index.html');
});

app.get('/{*path}', (req, res) => {
    res.sendFile('/Users/brandonappleton/INST377/Final Project/globalpulse/client/index.html');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;