import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Loader2, HelpCircle, Video } from 'lucide-react';
import { useVideos } from '../context/VideosContext';
import type { SearchSuggestion } from '../types/video';

interface SearchBoxProps {
  initialQuery?: string;
  size?: 'lg' | 'md';
  showButton?: boolean;
  autoFocus?: boolean;
}

export function SearchBox({
  initialQuery = '',
  size = 'lg',
  showButton = true,
  autoFocus = false,
}: SearchBoxProps) {
  const navigate = useNavigate();
  const { getSuggestions } = useVideos();
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      const results = await getSuggestions(query.trim());
      setSuggestions(results);
      setShowDropdown(results.length > 0);
      setActiveIndex(-1);
      setLoadingSuggestions(false);
    }, 250);

    return () => clearTimeout(timer);
  }, [query, getSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const goToSearch = (q: string) => {
    if (!q.trim()) return;
    setShowDropdown(false);
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      goToSearch(suggestions[activeIndex].suggestion);
    } else {
      goToSearch(query);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i < suggestions.length - 1 ? i + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i > 0 ? i - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const isLarge = size === 'lg';

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative group">
        <div className={`absolute inset-y-0 left-0 ${isLarge ? 'pl-5' : 'pl-3'} flex items-center pointer-events-none`}>
          {loadingSuggestions ? (
            <Loader2 className={`${isLarge ? 'h-6 w-6' : 'h-5 w-5'} text-brand-500 animate-spin`} />
          ) : (
            <Search className={`${isLarge ? 'h-6 w-6' : 'h-5 w-5'} text-slate-400 group-focus-within:text-brand-500 transition-colors`} />
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          autoFocus={autoFocus}
          className={`block w-full bg-white border-2 border-slate-200 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-0 focus:border-brand-500 shadow-sm transition-all ${
            isLarge ? 'pl-14 pr-32 py-5 text-lg' : 'pl-10 pr-24 py-3 text-base'
          }`}
          placeholder="Search by question, video title, or keyword..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          onKeyDown={handleKeyDown}
        />
        {showButton && (
          <div className={`absolute ${isLarge ? 'inset-y-2 right-2' : 'inset-y-1.5 right-1.5'} flex items-center`}>
            <button
              type="submit"
              className={`bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl transition-colors shadow-sm ${
                isLarge ? 'px-6 py-3' : 'px-4 py-2 text-sm'
              }`}
            >
              Search
            </button>
          </div>
        )}
      </form>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Suggestions</span>
          </div>
          <ul className="max-h-72 overflow-y-auto">
            {suggestions.map((item, i) => (
              <li key={`${item.videoId}-${item.suggestion}-${i}`}>
                <button
                  type="button"
                  onClick={() => goToSearch(item.suggestion)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors ${
                    i === activeIndex ? 'bg-brand-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {item.matchType === 'question' ? (
                      <HelpCircle className="w-4 h-4 text-brand-500" />
                    ) : (
                      <Video className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.suggestion}</p>
                    {item.matchType === 'question' && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">Video: {item.videoTitle}</p>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 shrink-0 mt-0.5 capitalize">{item.matchType}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
