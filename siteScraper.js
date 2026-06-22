const axios = require('axios');
const cheerio = require('cheerio');

async function getCompanyOfferings(url) {
  try {
    const { data } = await axios.get(url, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } });
    const $ = cheerio.load(data);

    const headings = [];
    $('h1, h2, h3').each((i, el) => {
      const t = $(el).text().trim();
      if (t && t.length < 120) headings.push(t);
    });

    const paragraphs = [];
    $('p').each((i, el) => {
      const t = $(el).text().trim();
      if (t && t.length > 40 && t.length < 400) paragraphs.push(t);
    });

    return {
      title: $('title').text().trim(),
      headings: headings.slice(0, 20),
      paragraphs: paragraphs.slice(0, 15),
      fetchedAt: new Date().toISOString()
    };
  } catch (err) {
    return { error: err.message, headings: [], paragraphs: [] };
  }
}

module.exports = { getCompanyOfferings };
