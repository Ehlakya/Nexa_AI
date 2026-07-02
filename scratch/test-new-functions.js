const WIKI_HEADERS = {
  'User-Agent': 'NexaAI/1.0 (Educational Assistant App; contact: student-help@nexaai.com)'
};

async function fetchWikipediaArticleImage(query) {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json&origin=*`;
  try {
    const res = await fetch(searchUrl, { headers: WIKI_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.query && data.query.search && data.query.search.length > 0) {
      for (const item of data.query.search) {
        const title = item.title;
        const lowerTitle = title.toLowerCase();
        if (lowerTitle.includes("disambiguation") || lowerTitle.includes("disambig") || lowerTitle.startsWith("list of")) {
          continue;
        }

        const imgUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&piprop=thumbnail&pithumbsize=800&format=json&origin=*`;
        const imgRes = await fetch(imgUrl, { headers: WIKI_HEADERS });
        if (!imgRes.ok) continue;
        const imgData = await imgRes.json();
        if (imgData.query && imgData.query.pages) {
          const page = Object.values(imgData.query.pages)[0];
          if (page && page.thumbnail && page.thumbnail.source) {
            const src = page.thumbnail.source;
            if (!src.toLowerCase().includes('.pdf')) {
              return {
                url: src,
                title: title
              };
            }
          }
        }
      }
    }
  } catch (e) {
    console.warn("Wikipedia article image search failed:", e);
  }
  return null;
}

async function fetchWikimediaImage(query, isDiagram) {
  const searchQuery = isDiagram ? `${query} diagram` : query;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=10&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;
  
  try {
    const res = await fetch(url, { headers: WIKI_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.query && data.query.pages) {
      const pages = Object.values(data.query.pages);
      const nonEnglishRegex = /[-_](de|fr|es|ru|it|zh|ja|ko|ar|pt|nl|sv|pl|vi|tr|hi|ta|te|ml|bn)\.(jpg|jpeg|png|gif|svg|webp)$/i;
      const validExtensions = /\.(jpg|jpeg|png|gif|svg|webp)$/i;

      for (const page of pages) {
        const pageTitle = page.title || "";
        const lowerTitle = pageTitle.toLowerCase();
        
        if (lowerTitle.includes('.pdf') || lowerTitle.includes('disambiguation') || lowerTitle.includes('disambig')) {
          continue;
        }

        if (page.imageinfo && page.imageinfo[0]) {
          const imageUrl = page.imageinfo[0].thumburl || page.imageinfo[0].url;
          if (!imageUrl) continue;
          
          const lowerUrl = imageUrl.toLowerCase();
          if (lowerUrl.includes('.pdf')) {
            continue;
          }

          if (imageUrl.match(validExtensions) && !imageUrl.match(nonEnglishRegex)) {
            return {
              url: imageUrl,
              title: pageTitle
            };
          }
        }
      }
    }
  } catch (e) {
    console.warn("Wikimedia Commons search failed:", e);
  }
  return null;
}

async function test() {
  const queries = ["life cycle of tiger", "water cycle", "lion", "solar system", "life cycle of frog"];
  for (const q of queries) {
    console.log(`\n--- Query: "${q}" ---`);
    const wiki = await fetchWikipediaArticleImage(q);
    const commons = await fetchWikimediaImage(q, true);
    console.log("Wikipedia article image:", wiki);
    console.log("Wikimedia Commons diagram image:", commons);
  }
}

test();
