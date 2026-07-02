async function testTiger(query) {
  // Test Wikipedia article image
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=800&format=json&origin=*`;
  
  // Test Wikimedia Commons image
  const searchQuery = `${query} diagram`;
  const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;

  try {
    const res1 = await fetch(wikiUrl);
    const data1 = await res1.json();
    console.log("Wikipedia response for:", query);
    console.log(JSON.stringify(data1, null, 2));

    const res2 = await fetch(commonsUrl);
    const data2 = await res2.json();
    console.log("Wikimedia Commons response for:", searchQuery);
    console.log(JSON.stringify(data2, null, 2));
  } catch (e) {
    console.error(e);
  }
}

testTiger("life cycle of tiger");
