import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search as SearchIcon,
  PlayCircle,
  ArrowLeft,
  Loader2,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { useVideos, getDirectVideoUrl } from '../context/VideosContext';
import { SearchBox } from '../components/SearchBox';
import { AppVideo } from '../types/video';

export function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const { searchVideos, getQuestionsForVideo, publishedVideos } = useVideos();
  const [results, setResults] = useState<AppVideo[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setSearching(true);

    searchVideos(query).then((res) => {
      if (!cancelled) {
        setResults(res);
        setSearching(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [query, searchVideos]);

  const bestMatch = results[0];
  const otherResults = results.slice(1);
  const relatedQuestions = bestMatch
    ? getQuestionsForVideo(bestMatch.id)
        .filter((q) => q.toLowerCase() !== query.toLowerCase())
        .slice(0, 5)
    : [];

  return (
    <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 md:py-10">
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all shadow-sm shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Home
        </Link>
        <div className="flex-1">
          <SearchBox initialQuery={query} size="md" />
        </div>
      </div>

      {searching && (
        <div className="py-20 text-center">
          <Loader2 className="w-8 h-8 text-brand-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Searching for "{query}"...</p>
        </div>
      )}

      {!searching && query && results.length === 0 && (
        <div className="py-16 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <SearchIcon className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">No videos found</h2>
          <p className="text-slate-600 mb-2">
            No match for <span className="font-semibold">"{query}"</span>
          </p>
          <p className="text-sm text-slate-500">Try a different keyword or question phrasing.</p>
        </div>
      )}

      {!searching && bestMatch && (
        <>
          <div className="mb-6">
            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">
              Best Match
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">"{query}"</h1>
            <p className="text-sm text-slate-500 mt-1">
              {results.length} result{results.length !== 1 ? 's' : ''} found
            </p>
          </div>

          {/* Main video card */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm mb-8">
            <div className="aspect-video bg-black relative">
              <video
                key={bestMatch.id}
                controls
                autoPlay
                poster={bestMatch.thumbnail}
                className="w-full h-full object-contain"
                src={getDirectVideoUrl(bestMatch.videoUrl)}
              >
                Your browser does not support the video tag.
              </video>
            </div>
            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <span className="px-2.5 py-1 bg-brand-50 text-brand-700 text-xs font-semibold rounded-full">
                  {bestMatch.category}
                </span>
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  Posted {bestMatch.uploadDate}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-3">{bestMatch.title}</h2>
              <p className="text-slate-600 text-base leading-relaxed">{bestMatch.description}</p>
              {bestMatch.detailedDescription && bestMatch.detailedDescription !== bestMatch.description && (
                <p className="text-slate-500 text-sm leading-relaxed mt-3">
                  {bestMatch.detailedDescription}
                </p>
              )}
            </div>
          </div>

          {/* Related questions */}
          {relatedQuestions.length > 0 && (
            <section className="mb-8">
              <h3 className="flex items-center gap-2 font-bold text-slate-900 mb-4">
                <HelpCircle className="w-5 h-5 text-brand-600" />
                Related Questions
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {relatedQuestions.map((q, i) => (
                  <Link
                    key={i}
                    to={`/search?q=${encodeURIComponent(q)}`}
                    className="block p-4 bg-white border border-slate-200 rounded-xl hover:border-brand-300 hover:bg-brand-50 text-slate-700 text-sm transition-colors"
                  >
                    {q}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Other matching videos */}
          {otherResults.length > 0 && (
            <section className="mb-8">
              <h3 className="font-bold text-slate-900 mb-4">More Matching Videos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {otherResults.map((video) => (
                  <Link
                    key={video.id}
                    to={`/search?q=${encodeURIComponent(video.title)}`}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-brand-300 hover:shadow-md transition-all group"
                  >
                    <div className="aspect-video bg-slate-200 relative overflow-hidden">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle className="w-10 h-10 text-white" />
                      </div>
                    </div>
                    <div className="p-4">
                      <h4 className="font-semibold text-slate-900 text-sm line-clamp-2 group-hover:text-brand-600 transition-colors">
                        {video.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{video.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Browse all published */}
          {publishedVideos.length > 1 && otherResults.length === 0 && (
            <section>
              <h3 className="font-bold text-slate-900 mb-4">Browse More Videos</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {publishedVideos
                  .filter((v) => v.id !== bestMatch.id)
                  .slice(0, 6)
                  .map((video) => (
                    <Link
                      key={video.id}
                      to={`/search?q=${encodeURIComponent(video.title)}`}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-brand-300 hover:shadow-md transition-all group"
                    >
                      <div className="aspect-video bg-slate-200 relative overflow-hidden">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <PlayCircle className="w-10 h-10 text-white" />
                        </div>
                      </div>
                      <div className="p-4">
                        <h4 className="font-semibold text-slate-900 text-sm line-clamp-2 group-hover:text-brand-600">
                          {video.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
