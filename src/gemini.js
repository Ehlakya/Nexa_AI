import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(API_KEY);

// Cache to store query promises
const searchCache = {};

const WIKI_HEADERS = {
  'User-Agent': 'NexaAI/1.0 (Educational Assistant App; contact: student-help@nexaai.com)'
};

export const fetchWikimediaImage = async (query, isDiagram) => {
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
        
        // Filter out PDFs and disambiguation pages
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

          // Filter out non-image extensions and non-English versions
          if (imageUrl.match(validExtensions) && !imageUrl.match(nonEnglishRegex)) {
            console.log(`Found Wikimedia Commons image thumbnail for "${query}":`, imageUrl);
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
};

export const fetchWikipediaArticleImage = async (query) => {
  // Search for top relevant pages using list=search
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json&origin=*`;
  try {
    const res = await fetch(searchUrl, { headers: WIKI_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.query && data.query.search && data.query.search.length > 0) {
      for (const item of data.query.search) {
        const title = item.title;
        const lowerTitle = title.toLowerCase();
        
        // Skip disambiguation or list pages
        if (lowerTitle.includes("disambiguation") || lowerTitle.includes("disambig") || lowerTitle.startsWith("list of")) {
          continue;
        }

        // Fetch page image for this specific page title
        const imgUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&piprop=thumbnail&pithumbsize=800&format=json&origin=*`;
        const imgRes = await fetch(imgUrl, { headers: WIKI_HEADERS });
        if (!imgRes.ok) continue;
        const imgData = await imgRes.json();
        if (imgData.query && imgData.query.pages) {
          const page = Object.values(imgData.query.pages)[0];
          if (page && page.thumbnail && page.thumbnail.source) {
            const src = page.thumbnail.source;
            // Ensure the source URL is not a PDF
            if (!src.toLowerCase().includes('.pdf')) {
              console.log(`Found Wikipedia article image thumbnail for "${query}" (title: "${title}"):`, src);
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
};

export const getSearchResult = async (query) => {
  const cleanQuery = query.toLowerCase().trim().replace(/\s+/g, ' ');

  if (searchCache[cleanQuery]) {
    return searchCache[cleanQuery];
  }

  const promise = (async () => {
    // 1. Curated responses
    if (cleanQuery.includes("butterfly") && cleanQuery.includes("cycle")) {
      const url = "https://upload.wikimedia.org/wikipedia/commons/e/e0/Butterfly_Life_Cycle.svg";
      const fallbackPrompt = "Simple cartoon educational diagram for kids showing the Butterfly Life Cycle, clean white background, English labels";
      const pollinationsFallback = `https://image.pollinations.ai/prompt/${encodeURIComponent(fallbackPrompt)}?width=800&height=800&nologo=true`;
      return {
        explanation: `1. A butterfly goes through four beautiful stages in its life cycle.
2. First, a mother butterfly lays tiny eggs on a green leaf.
3. Next, a hungry caterpillar hatches and eats leaves to grow big.
4. Then, it wraps itself inside a cozy shell called a pupa or chrysalis.
5. Finally, a colorful butterfly emerges and flies away into the sky!`,
        image: url,
        images: [url, pollinationsFallback, "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop"]
      };
    }

    if (cleanQuery.includes("human") && cleanQuery.includes("life") && cleanQuery.includes("cycle")) {
      const customPrompt = "A simple cartoon educational diagram for kids showing the Human Life Cycle. Left to right progression: baby crawling, child playing, teenager with backpack, adult walking, and senior citizen smiling. Clean white background. Simple English labels.";
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(customPrompt)}?width=800&height=800&nologo=true`;
      const wikiFallback = "https://upload.wikimedia.org/wikipedia/commons/d/df/Stages_of_a_man%27s_life_silhouette.svg";
      return {
        explanation: `1. Humans grow and change in stages throughout their lives.
2. It starts as a tiny baby crawling and learning to walk.
3. Soon, they become children and teenagers going to school.
4. Next, they grow into adults to work and raise families.
5. In old age, they become grandparents with gray hair and wisdom.`,
        image: url,
        images: [url, wikiFallback, "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop"]
      };
    }

    if (cleanQuery.includes("human") && cleanQuery.includes("food") && cleanQuery.includes("chain")) {
      const customPrompt = "A simple cartoon educational diagram for kids showing the Human Food Chain. Left to right progression: 1. green plants (labelled 'Plants'), 2. a cute cow (labelled 'Animals'), 3. a smiling human child (labelled 'Humans'). Simple black arrows connecting them. Clean white background. English only.";
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(customPrompt)}?width=800&height=800&nologo=true`;
      return {
        explanation: `1. A food chain shows how energy moves between living things.
2. It starts with green plants making food from sunlight.
3. Then, animals like cows eat the plants to grow strong.
4. Finally, humans eat both plants and animals for energy.
5. This cycle keeps us healthy and connected to nature.`,
        image: url,
        images: [url, "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop"]
      };
    }

    if (cleanQuery.includes("food") && (cleanQuery.includes("chain") || cleanQuery.includes("web"))) {
      const url = "https://upload.wikimedia.org/wikipedia/commons/5/52/Simple_food_chain.svg";
      const fallbackPrompt = "Simple cartoon educational diagram for kids showing a Food Chain, clean white background, English labels";
      const pollinationsFallback = `https://image.pollinations.ai/prompt/${encodeURIComponent(fallbackPrompt)}?width=800&height=800&nologo=true`;
      return {
        explanation: `1. A food chain shows how living things get their food.
2. Plants are producers that make food from sunlight.
3. Plant-eating animals like grasshoppers eat the plants.
4. Frogs and snakes then eat those smaller animals.
5. It shows how energy flows from one creature to another.`,
        image: url,
        images: [url, pollinationsFallback, "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop"]
      };
    }

    // 2. Fetch explanation and image via Gemini if API key is present
    if (API_KEY) {
      const modelsToTry = [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-flash-latest",
        "gemini-3.1-flash-lite",
        "gemini-2.5-flash-lite"
      ];

      const prompt = `You are a helpful educational AI assistant for school children (7 years old).
For the topic "${query}":
1. Write a 5-line child-friendly explanation. Use very simple words, short sentences, and an educational, fun tone. Start each line with a number (1. to 5.).
2. Classify whether this topic represents a "diagram" (for cycles, processes, systems, formations, flows) or a simple "object" (for simple animals, plants, single items, people).
3. Create a highly detailed image prompt for Pollinations AI (max 50 words) to generate a relevant image on a clean white background.
   - If the topic is a "diagram" (e.g. "Water Cycle", "Solar System"): the prompt must ask for a simple, clear cartoon educational diagram with a clean white background, linear progression or clear labels, and simple bold English text labels.
   - If the topic is an "object" (e.g. "Lion", "Apple"): the prompt must ask for a cute, beautiful cartoon illustration or photo of the object on a clean white background, showing just the object (no diagram stages, process lines, or arrows).

Return your response in JSON format matching this schema:
{
  "explanation": "string (5 lines, starting with numbers 1. to 5.)",
  "imageType": "diagram" | "object",
  "imagePrompt": "string (the Pollinations AI prompt)"
}`;

      for (const modelName of modelsToTry) {
        try {
          console.log(`Generating content using model: ${modelName}`);
          const model = genAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          });
          const response = await result.response;
          const text = response.text();
          if (text) {
            const data = JSON.parse(text.trim());
            if (data.explanation && data.imagePrompt) {
              const isDiagram = data.imageType === "diagram";
              const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(data.imagePrompt)}?width=800&height=800&nologo=true`;
              
              let wikiResult = null;
              try {
                if (isDiagram) {
                  wikiResult = await fetchWikimediaImage(query, true);
                  if (!wikiResult) {
                    wikiResult = await fetchWikipediaArticleImage(query);
                    if (!wikiResult) {
                      wikiResult = await fetchWikimediaImage(query, false);
                    }
                  }
                } else {
                  wikiResult = await fetchWikipediaArticleImage(query);
                  if (!wikiResult) {
                    wikiResult = await fetchWikimediaImage(query, false);
                  }
                }
              } catch (e) {
                console.warn("Failed to fetch Wikipedia/Wikimedia image:", e);
              }
              
              let fallbackPrompt = "";
              if (isDiagram) {
                fallbackPrompt = `Simple cartoon educational diagram for kids showing ${query}, flat vector style, clean white background, English text labels.`;
              } else {
                fallbackPrompt = `A beautiful, simple cartoon illustration of a ${query} for kids, clean bright colors, white background, high quality.`;
              }
              const pollinationsFallback = `https://image.pollinations.ai/prompt/${encodeURIComponent(fallbackPrompt)}?width=800&height=800&nologo=true`;

              // Determine if we should prioritize the Wikipedia/Wikimedia image over Pollinations AI
              let shouldPrioritizeWiki = false;
              if (wikiResult) {
                if (isDiagram) {
                  const titleLower = wikiResult.title.toLowerCase();
                  const diagramKeywords = ["cycle", "diagram", "process", "chain", "web", "formation", "flow", "stage", "system", "anatomy", "structure", "map"];
                  const matchesDiagram = diagramKeywords.some(keyword => titleLower.includes(keyword));
                  
                  const cleanQ = query.toLowerCase().trim();
                  const cleanT = wikiResult.title.replace(/^file:/i, '').replace(/\.[^/.]+$/, "").replace(/_/g, ' ').toLowerCase().trim();
                  const isCloseMatch = cleanT.includes(cleanQ) || cleanQ.includes(cleanT);

                  if (matchesDiagram || isCloseMatch) {
                    shouldPrioritizeWiki = true;
                  }
                } else {
                  // For objects, a real photo is always preferred first
                  shouldPrioritizeWiki = true;
                }
              }

              const imagesList = [];
              if (wikiResult && shouldPrioritizeWiki) {
                imagesList.push(wikiResult.url);
              }
              imagesList.push(pollinationsUrl);
              imagesList.push(pollinationsFallback);
              if (wikiResult && !shouldPrioritizeWiki) {
                imagesList.push(wikiResult.url);
              }
              
              // Absolute fallback: library books
              imagesList.push("https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop");

              return {
                explanation: data.explanation,
                image: imagesList[0],
                images: imagesList
              };
            }
          }
        } catch (e) {
          console.warn(`Model ${modelName} failed or returned error:`, e);
        }
      }
    }

    // 3. Fallback logic: Local generation if API key is missing or calls failed
    console.warn("Using local fallback generator for explanation and image.");

    // Generate fallback explanation
    const fallbackExplanation = `1. "${query}" is a wonderful topic that we can learn about!
2. It plays a big role in the world around us.
3. We can explore and study it to understand how things work.
4. Learning about science and nature is very exciting.
5. Keep asking questions and discovering new facts every day!`;

    // Local classification and prompt generation
    const cleanQ = cleanQuery.toLowerCase();
    const isProcessOrCycle = cleanQ.includes("cycle") || 
                             cleanQ.includes("process") || 
                             cleanQ.includes("system") || 
                             cleanQ.includes("chain") || 
                             cleanQ.includes("web") || 
                             cleanQ.includes("formation") || 
                             cleanQ.includes("stage") || 
                             cleanQ.includes("how") || 
                             cleanQ.includes("why");

    let fallbackImagePrompt = "";
    if (isProcessOrCycle) {
      if (cleanQ.includes("system")) {
        fallbackImagePrompt = `Simple cartoon educational illustration of ${query} for kids showing the main parts with simple English labels, flat vector style, clean white background.`;
      } else {
        fallbackImagePrompt = `Simple cartoon educational diagram for kids showing the stages of ${query}. Left to right linear progression, flat vector style, clean white background, bold clear English text labels.`;
      }
    } else {
      fallbackImagePrompt = `A beautiful, simple cartoon illustration of a ${query} for kids, clean bright colors, white background, high quality.`;
    }

    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(fallbackImagePrompt)}?width=800&height=800&nologo=true`;
    
    // 2. Fallbacks: Wikimedia/Wikipedia images
    let wikiResult = null;
    try {
      if (isProcessOrCycle) {
        wikiResult = await fetchWikimediaImage(query, true);
        if (!wikiResult) {
          wikiResult = await fetchWikipediaArticleImage(query);
          if (!wikiResult) {
            wikiResult = await fetchWikimediaImage(query, false);
          }
        }
      } else {
        wikiResult = await fetchWikipediaArticleImage(query);
        if (!wikiResult) {
          wikiResult = await fetchWikimediaImage(query, false);
        }
      }
    } catch (e) {
      console.warn("Failed to fetch Wikipedia/Wikimedia fallbacks in local flow:", e);
    }

    // Determine if we should prioritize the Wikipedia/Wikimedia image over Pollinations AI
    let shouldPrioritizeWiki = false;
    if (wikiResult) {
      if (isProcessOrCycle) {
        const titleLower = wikiResult.title.toLowerCase();
        const diagramKeywords = ["cycle", "diagram", "process", "chain", "web", "formation", "flow", "stage", "system", "anatomy", "structure", "map"];
        const matchesDiagram = diagramKeywords.some(keyword => titleLower.includes(keyword));
        
        const cleanQ = query.toLowerCase().trim();
        const cleanT = wikiResult.title.replace(/^file:/i, '').replace(/\.[^/.]+$/, "").replace(/_/g, ' ').toLowerCase().trim();
        const isCloseMatch = cleanT.includes(cleanQ) || cleanQ.includes(cleanT);

        if (matchesDiagram || isCloseMatch) {
          shouldPrioritizeWiki = true;
        }
      } else {
        // For objects, a real photo is always preferred first
        shouldPrioritizeWiki = true;
      }
    }

    const imagesList = [];
    if (wikiResult && shouldPrioritizeWiki) {
      imagesList.push(wikiResult.url);
    }
    imagesList.push(pollinationsUrl);
    if (wikiResult && !shouldPrioritizeWiki) {
      imagesList.push(wikiResult.url);
    }
    
    // Absolute fallback: library books
    imagesList.push("https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop");

    console.log("Image hierarchy generated for local fallback:", imagesList);

    return {
      explanation: fallbackExplanation,
      image: imagesList[0],
      images: imagesList
    };
  })();

  searchCache[cleanQuery] = promise;
  return promise;
};

export const generateExplanation = async (query) => {
  const result = await getSearchResult(query);
  return result.explanation;
};

export const fetchSearchImage = async (query) => {
  const result = await getSearchResult(query);
  return result;
};
