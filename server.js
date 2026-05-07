const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
app.use(cors());
app.use(express.json());

// Random delays to avoid blocking
const randomDelay = () => new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

// Rotate user-agents
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
];

async function searchAliExpress(query) {
  console.log(`🔍 Searching AliExpress for: ${query}`);
  await randomDelay();
  
  const searchUrl = `https://www.aliexpress.com/w/wholesale-${encodeURIComponent(query)}.html`;
  
  try {
    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': userAgents[Math.floor(Math.random() * userAgents.length)],
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive'
      }
    });
    
    const $ = cheerio.load(response.data);
    const results = [];
    
    // Try different selectors that AliExpress uses
    $('.manhattan--container--1lP57Ag, .list--gallery--C2f2tvm, .product-item').each((i, el) => {
      if (i >= 5) return false;
      
      let title = $(el).find('.manhattan--titleText--WccjUSM, .list--title--P28gEhm, .product-title, a[title]').text().trim();
      if (!title) title = $(el).find('a[title]').attr('title') || '';
      
      let priceText = $(el).find('.manhattan--price-sale--1TbJcqX, .list--price--tbXoCpn, .price--current').text().trim();
      let price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
      
      let link = $(el).find('a[href*="/item/"]').attr('href');
      if (link && !link.startsWith('http')) link = 'https:' + link;
      
      if (title && price && link) {
        results.push({
          title: title.substring(0, 100),
          price: price,
          priceDisplay: `$${price.toFixed(2)}`,
          link: link
        });
      }
    });
    
    console.log(`✅ Found ${results.length} results for "${query}"`);
    return results;
    
  } catch (error) {
    console.error(`❌ AliExpress search failed: ${error.message}`);
    return [];
  }
}

app.post('/search-ali', async (req, res) => {
  const { query } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }
  
  const results = await searchAliExpress(query);
  res.json({ success: true, results, query });
});

app.get('/', (req, res) => {
  res.json({ status: 'online', message: 'eBay AI Hunter Backend Running' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});