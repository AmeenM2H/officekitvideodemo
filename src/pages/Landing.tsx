import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, PlayCircle, Loader2 } from 'lucide-react';
import { SearchBox } from '../components/SearchBox';
import { useVideos } from '../context/VideosContext';

const INITIAL_COUNT = 3;
const VIDEOS_PER_PAGE = 6;

export function Landing() {
  const navigate = useNavigate();
  const { publishedVideos, questionMappings, loading } = useVideos();
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(1);

  const latestQA = useMemo(() => {
    const items: string[] = [];
    const seen = new Set<string>();

    for (const video of publishedVideos) {
      const questions = questionMappings
        .filter((m) => m.videoId === video.id)
        .map((m) => m.question);

      for (const question of questions) {
        if (seen.has(question)) continue;
        seen.add(question);
        items.push(question);
      }
    }

    return items;
  }, [publishedVideos, questionMappings]);

  const visibleItems = expanded ? latestQA : latestQA.slice(0, INITIAL_COUNT);
  const hasMore = latestQA.length > INITIAL_COUNT;

  const totalPages = Math.max(1, Math.ceil(publishedVideos.length / VIDEOS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginatedVideos = publishedVideos.slice(
    (currentPage - 1) * VIDEOS_PER_PAGE,
    currentPage * VIDEOS_PER_PAGE
  );

  const handleExampleClick = (search: string) => {
    navigate(`/search?q=${encodeURIComponent(search)}`);
  };

  const goToPage = (next: number) => {
    setPage(Math.max(1, Math.min(totalPages, next)));
    document.getElementById('all-videos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex-1 flex flex-col">
      <section className="flex flex-col items-center px-4 py-16 md:py-20">
        <div className="max-w-3xl w-full text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
            <span className="text-brand-600">Officekithr</span> Product Guide <br className="hidden md:block" />
            <span className="text-brand-600">Search &amp; Learn</span>
          </h1>
          <p className="text-lg text-slate-600 mb-10 max-w-2xl mx-auto">
            Ask a question — get instant answers from the Officekithr Product Guide.
          </p>

          <div className="max-w-2xl mx-auto mb-8">
            <SearchBox />
          </div>

          {!loading && latestQA.length > 0 && (
            <section className="max-w-2xl mx-auto">
              <p className="text-sm text-slate-500 mb-3">Latest Q&A</p>
              <div className="flex flex-wrap justify-center items-center gap-2">
                {visibleItems.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => handleExampleClick(question)}
                    className="px-4 py-2 bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 text-slate-700 text-sm rounded-full transition-colors max-w-full truncate"
                    title={question}
                  >
                    {question}
                  </button>
                ))}
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-brand-600 hover:text-brand-700 hover:bg-brand-50 rounded-full transition-colors"
                  >
                    {expanded ? (
                      <>
                        Less <ChevronUp className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        More <ChevronDown className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </section>

      <section id="all-videos" className="w-full border-t border-slate-200 bg-slate-50/50">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-14">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
            <div>
              <h2 className="text-xl font-bold text-slate-900">All Videos</h2>
              <p className="text-sm text-slate-500 mt-1">
                Browse every guide — {publishedVideos.length} video{publishedVideos.length !== 1 ? 's' : ''} available
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
            </div>
          ) : publishedVideos.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-12">No videos published yet.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {paginatedVideos.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => navigate(`/search?q=${encodeURIComponent(video.title)}`)}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-brand-300 hover:shadow-md transition-all group text-left"
                  >
                    <div className="aspect-video bg-slate-100 relative overflow-hidden">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-brand-600/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle className="w-10 h-10 text-white drop-shadow-md" />
                      </div>
                    </div>
                    <div className="p-4">
                      <span className="inline-flex px-2 py-0.5 bg-brand-50 text-brand-600 text-xs font-semibold rounded-full mb-2">
                        {video.category}
                      </span>
                      <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 group-hover:text-brand-600 transition-colors">
                        {video.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{video.description}</p>
                    </div>
                  </button>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        className={`min-w-[36px] h-9 px-2 text-sm font-medium rounded-lg transition-colors ${
                          p === currentPage
                            ? 'bg-brand-600 text-white'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-brand-50 hover:text-brand-600'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
