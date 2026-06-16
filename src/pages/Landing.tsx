import React from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchBox } from '../components/SearchBox';
import { useVideos } from '../context/VideosContext';

export function Landing() {
  const navigate = useNavigate();
  const { publishedVideos, questionMappings, loading } = useVideos();

  const popularSearches = questionMappings
    .filter((m) => publishedVideos.some((v) => v.id === m.videoId))
    .slice(0, 4)
    .map((m) => m.question);

  const handleExampleClick = (search: string) => {
    navigate(`/search?q=${encodeURIComponent(search)}`);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 md:py-24">
      <div className="max-w-3xl w-full text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
          Learn OfficeKit Through <br className="hidden md:block" />
          <span className="text-brand-600">Interactive Video Guides</span>
        </h1>
        <p className="text-lg text-slate-600 mb-10 max-w-2xl mx-auto">
          Search by question, video title, or keyword — get instant video answers.
        </p>

        <div className="max-w-2xl mx-auto mb-8">
          <SearchBox />
        </div>

        {!loading && popularSearches.length > 0 && (
          <div className="flex flex-wrap justify-center items-center gap-2 text-sm">
            <span className="text-slate-500 font-medium mr-2">Popular:</span>
            {popularSearches.map((search, idx) => (
              <button
                key={idx}
                onClick={() => handleExampleClick(search)}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 text-slate-700 rounded-full transition-colors"
              >
                {search}
              </button>
            ))}
          </div>
        )}

        {!loading && publishedVideos.length > 0 && (
          <p className="mt-8 text-sm text-slate-400">
            {publishedVideos.length} video{publishedVideos.length !== 1 ? 's' : ''} available
          </p>
        )}
      </div>
    </div>
  );
}
