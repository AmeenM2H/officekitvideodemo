import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, HelpCircle, Users, ArrowRight, Loader2 } from 'lucide-react';
import { useVideos } from '../../context/VideosContext';

export function Dashboard() {
  const navigate = useNavigate();
  const { videos, questionMappings, loading, publishedVideos } = useVideos();

  const publishedCount = publishedVideos.length;
  const faqCount = questionMappings.length;
  const draftCount = videos.length - publishedCount;

  const recentVideos = videos.slice(0, 5);
  const recentFaqs = questionMappings.slice(0, 5).map((m) => ({
    ...m,
    videoTitle: videos.find((v) => v.id === m.videoId)?.title ?? '—',
  }));

  const stats = [
    { label: 'Total Videos', value: videos.length, icon: Video, color: 'bg-blue-50 text-blue-600' },
    { label: 'Published', value: publishedCount, icon: Video, color: 'bg-green-50 text-green-600' },
    { label: 'FAQs', value: faqCount, icon: HelpCircle, color: 'bg-violet-50 text-violet-600' },
    { label: 'Drafts', value: draftCount, icon: Video, color: 'bg-amber-50 text-amber-600' },
  ];

  const quickActions = [
    { label: "Manage FAQ's", desc: 'Videos, FAQs & uploads', path: '/admin/faqs', icon: HelpCircle },
    { label: 'Admin Users', desc: 'Manage login accounts', path: '/admin/users', icon: Users },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Welcome back</h2>
        <p className="text-sm text-slate-500 mt-0.5">Overview of your video guides and FAQs.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4"
            >
              <div className={`p-2.5 rounded-lg ${stat.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-xs text-slate-500">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.path}
              type="button"
              onClick={() => navigate(action.path)}
              className="bg-white rounded-xl border border-slate-200 p-4 text-left hover:border-brand-300 hover:shadow-sm transition-all group"
            >
              <div className="flex items-start justify-between">
                <div className="p-2 rounded-lg bg-brand-50 text-brand-600">
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-500 transition-colors" />
              </div>
              <p className="font-semibold text-slate-900 mt-3 text-sm">{action.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{action.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent Videos</h3>
            <button
              type="button"
              onClick={() => navigate('/admin/faqs')}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              View all
            </button>
          </div>
          {recentVideos.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No videos yet</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentVideos.map((video) => (
                <li key={video.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{video.title}</p>
                    <p className="text-xs text-slate-400">{video.status}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/edit/${video.id}`)}
                    className="text-xs text-brand-600 hover:underline shrink-0"
                  >
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent FAQs</h3>
            <button
              type="button"
              onClick={() => navigate('/admin/faqs')}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              View all
            </button>
          </div>
          {recentFaqs.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No FAQs yet</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentFaqs.map((faq) => (
                <li key={faq.id} className="px-5 py-3">
                  <p className="text-sm text-slate-800 line-clamp-1">{faq.question}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{faq.videoTitle}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
