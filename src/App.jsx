import { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { generateExplanation, fetchSearchImage } from './gemini';

function App() {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasResults, setHasResults] = useState(false);
  const [result, setResult] = useState({ text: '', image: '', images: [] });
  const [imageIndex, setImageIndex] = useState(0);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setHasResults(true); // Trigger transition
    setError('');
    setImageIndex(0);
    setResult({ text: '', image: '', images: [] });

    try {
      const [explanation, imageResult] = await Promise.all([
        generateExplanation(query),
        fetchSearchImage(query)
      ]);

      const imageUrls = (imageResult && typeof imageResult === 'object' && imageResult.images) 
        ? imageResult.images 
        : [imageResult];

      setResult({
        text: explanation,
        image: (imageResult && typeof imageResult === 'object' && imageResult.image) ? imageResult.image : (typeof imageResult === 'string' ? imageResult : ''),
        images: imageUrls
      });
    } catch (err) {
      setError(err.message || 'Something went wrong while generating content.');
      setHasResults(true);
    } finally {
      setIsSearching(false);
    }
  };

  const isApiKeyMissing = !import.meta.env.VITE_GEMINI_API_KEY;

  return (
    <div className={`app-container ${hasResults ? 'has-results' : ''}`}>
      {isApiKeyMissing && (
        <div className="api-key-warning">
          ⚠️ Please add VITE_GEMINI_API_KEY to your .env file
        </div>
      )}

      <header className="header">
        <h1 className="title">Nexa AI</h1>
        <p className="subtitle">Discover anything with the power of Gemini</p>
      </header>

      <div className="search-container">
        <form onSubmit={handleSearch} className="search-bar">
          <input
            type="text"
            className="search-input"
            placeholder="What do you want to explore?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isSearching}
          />
          <button 
            type="submit" 
            className="search-button"
            disabled={!query.trim() || isSearching}
          >
            {isSearching ? <div className="loading-spinner" /> : <Search size={20} />}
          </button>
        </form>
      </div>

      {hasResults && (
        <div className="results-container">
          {error && <div className="error-message">{error}</div>}
          
          {isSearching ? (
            <div className="loading-container">
              <div className="main-spinner"></div>
              <p className="loading-text">Generating response and image...</p>
            </div>
          ) : (
            !error && (
              <>
                <div className="image-card">
                  {result.images && result.images.length > 0 && imageIndex < result.images.length ? (
                    <img 
                      src={result.images[imageIndex]} 
                      alt={query} 
                      className="generated-image" 
                      onError={() => {
                        console.warn(`Image failed to load at index ${imageIndex}. Trying next fallback...`);
                        setImageIndex(prev => prev + 1);
                      }}
                    />
                  ) : result.image ? (
                    <img 
                      src={result.image} 
                      alt={query} 
                      className="generated-image"
                      onError={(e) => {
                        console.warn("Primary image failed to load, attempting fallback hierarchy...");
                        const currentSrc = e.target.src;
                        if (currentSrc.includes("images.unsplash.com")) {
                          e.target.onerror = null;
                          return;
                        }
                        if (!currentSrc.includes("pollinations.ai")) {
                          e.target.src = `https://image.pollinations.ai/prompt/${encodeURIComponent(query + " simple cartoon educational diagram for kids English labels")}?width=800&height=800&nologo=true`;
                        } else {
                          e.target.src = "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop";
                        }
                      }}
                    />
                  ) : (
                    <div className="main-spinner" style={{ borderColor: 'rgba(255,255,255,0.1)', borderLeftColor: 'var(--text-muted)' }} />
                  )}
                </div>
                
                <div className="text-card">
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--accent)', fontWeight: 500 }}>
                    <Sparkles size={20} />
                    Overview
                  </h3>
                  <p>{result.text}</p>
                </div>
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}

export default App;
