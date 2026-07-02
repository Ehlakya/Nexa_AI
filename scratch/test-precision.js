const queries = [
  "water cycle",
  "solar system",
  "human brain",
  "heart",
  "photosynthesis",
  "life cycle of frog",
  "volcano"
];

async function testSearch(query) {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json&origin=*`;
  const headers = {
    'User-Agent': 'NexaAI/1.0 (educational app project)'
  };
  
  try {
    const res = await fetch(searchUrl, { headers });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseErr) {
      console.log(`Failed to parse response for query "${query}". Response preview: ${text.slice(0, 100)}`);
      return;
    }
    
    if (data.query?.search?.length > 0) {
      const bestTitle = data.query.search[0].title;
      const imageUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(bestTitle)}&prop=pageimages&piprop=thumbnail&pithumbsize=800&format=json&origin=*`;
      const imgRes = await fetch(imageUrl, { headers });
      const imgText = await imgRes.text();
      let imgData;
      try {
        imgData = JSON.parse(imgText);
      } catch (parseErr) {
        console.log(`Failed to parse image response for title "${bestTitle}". Response preview: ${imgText.slice(0, 100)}`);
        return;
      }
      
      const pageInfo = Object.values(imgData.query?.pages || {})[0];
      console.log(`Query: "${query}" -> Best Title: "${bestTitle}" -> Image:`, pageInfo?.thumbnail?.source || "None");
    } else {
      console.log(`Query: "${query}" -> No search results`);
    }
  } catch (e) {
    console.error(e);
  }
}

async function run() {
  for (const q of queries) {
    await testSearch(q);
  }
}

run();
