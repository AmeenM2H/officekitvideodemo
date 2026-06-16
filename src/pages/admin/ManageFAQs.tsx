import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Edit2,
  Trash2,
  Plus,
  AlertTriangle,
  Loader2,
  Video,
  Save,
  Pencil,
  X,
  List,
  Upload,
} from 'lucide-react';
import { useVideos } from '../../context/VideosContext';
import { UploadVideo } from './UploadVideo';

type Tab = 'list' | 'add';

export function ManageFAQs() {
  const navigate = useNavigate();
  const {
    videos,
    questionMappings,
    loading,
    error,
    deleteVideo,
    getQuestionsForVideo,
    updateVideo,
  } = useVideos();

  const [tab, setTab] = useState<Tab>('list');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [faqError, setFaqError] = useState('');
  const [saving, setSaving] = useState(false);
  const [videoId, setVideoId] = useState('');
  const [question, setQuestion] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const targetVideoTitle = videos.find((v) => v.id === deleteTargetId)?.title || '';

  const faqs = useMemo(
    () =>
      questionMappings.map((m) => ({
        ...m,
        videoTitle: videos.find((v) => v.id === m.videoId)?.title ?? 'Unknown video',
      })),
    [questionMappings, videos]
  );

  const handleDeleteVideo = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await deleteVideo(deleteTargetId);
      setDeleteTargetId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete video.');
    } finally {
      setDeleting(false);
    }
  };

  const resetFaqForm = () => {
    setVideoId('');
    setQuestion('');
    setEditingId(null);
    setEditText('');
    setFaqError('');
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoId || !question.trim()) {
      setFaqError('Select a video and enter a question.');
      return;
    }
    setSaving(true);
    setFaqError('');
    try {
      const existing = getQuestionsForVideo(videoId);
      await updateVideo(videoId, {}, [...existing, question.trim()]);
      resetFaqForm();
    } catch (err) {
      setFaqError(err instanceof Error ? err.message : 'Failed to add FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFaqEdit = async (faq: (typeof faqs)[0]) => {
    if (!editText.trim()) {
      setFaqError('Question cannot be empty.');
      return;
    }
    setSaving(true);
    setFaqError('');
    try {
      const existing = getQuestionsForVideo(faq.videoId);
      const updated = existing.map((q) => (q === faq.question ? editText.trim() : q));
      await updateVideo(faq.videoId, {}, updated);
      resetFaqForm();
    } catch (err) {
      setFaqError(err instanceof Error ? err.message : 'Failed to update FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaq = async (faq: (typeof faqs)[0]) => {
    if (!confirm(`Delete this FAQ?\n"${faq.question}"`)) return;
    setSaving(true);
    setFaqError('');
    try {
      const existing = getQuestionsForVideo(faq.videoId);
      await updateVideo(faq.videoId, {}, existing.filter((q) => q !== faq.question));
      if (editingId === faq.id) resetFaqForm();
    } catch (err) {
      setFaqError(err instanceof Error ? err.message : 'Failed to delete FAQ.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Manage FAQ&apos;s</h2>
          <p className="text-sm text-slate-500 mt-0.5">Videos, search questions, and uploads in one place.</p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              tab === 'list' ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-4 h-4" /> All Content
          </button>
          <button
            type="button"
            onClick={() => setTab('add')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              tab === 'add' ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-4 h-4" /> Add Video
          </button>
        </div>
      </div>

      {tab === 'add' ? (
        <UploadVideo embedded onDone={() => setTab('list')} onCancel={() => setTab('list')} />
      ) : (
        <>
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">{error}</div>
          )}
          {faqError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600">{faqError}</div>
          )}

          {videos.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <div className="w-14 h-14 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Video className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">No content yet</h3>
              <p className="text-sm text-slate-500 mb-5">Upload a video with FAQ questions to get started.</p>
              <button
                type="button"
                onClick={() => setTab('add')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700"
              >
                <Plus className="w-4 h-4" /> Add Video
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <p className="text-sm text-slate-500">{videos.length} video{videos.length !== 1 ? 's' : ''}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3 font-medium">Title</th>
                      <th className="px-5 py-3 font-medium">FAQs</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {videos.map((video) => (
                      <tr key={video.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-medium text-slate-900">{video.title}</td>
                        <td className="px-5 py-3 text-slate-600">{getQuestionsForVideo(video.id).length}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                              video.status === 'Published'
                                ? 'bg-green-50 text-green-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {video.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/edit/${video.id}`)}
                              className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-md"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(video.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Add FAQ</h3>
            <form onSubmit={handleAddFaq} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Video</label>
                <select
                  value={videoId}
                  onChange={(e) => setVideoId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                  required
                >
                  <option value="">Select video…</option>
                  {videos.map((v) => (
                    <option key={v.id} value={v.id}>{v.title}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Question</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g. How do I apply for leave?"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                    required
                  />
                  <button
                    type="submit"
                    disabled={saving || videos.length === 0}
                    className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 disabled:opacity-60 shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100">
              <p className="text-sm text-slate-500">{faqs.length} FAQ{faqs.length !== 1 ? 's' : ''}</p>
            </div>
            {faqs.length === 0 ? (
              <p className="px-5 py-10 text-sm text-slate-400 text-center">No FAQs yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3 font-medium">Question</th>
                      <th className="px-5 py-3 font-medium">Video</th>
                      <th className="px-5 py-3 font-medium text-right w-28">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {faqs.map((faq) => (
                      <tr key={faq.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3">
                          {editingId === faq.id ? (
                            <input
                              type="text"
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              className="w-full px-2 py-1.5 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-brand-500"
                              autoFocus
                            />
                          ) : (
                            <span className="text-slate-800">{faq.question}</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-slate-500 max-w-[200px] truncate">{faq.videoTitle}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {editingId === faq.id ? (
                              <>
                                <button type="button" onClick={() => handleSaveFaqEdit(faq)} disabled={saving} className="p-1.5 text-green-600 hover:bg-green-50 rounded-md">
                                  <Save className="w-4 h-4" />
                                </button>
                                <button type="button" onClick={resetFaqForm} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-md">
                                  <X className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button type="button" onClick={() => { setEditingId(faq.id); setEditText(faq.question); setFaqError(''); }} className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-md">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button type="button" onClick={() => handleDeleteFaq(faq)} disabled={saving} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {deleteTargetId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setDeleteTargetId(null)} />
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 relative z-10 mx-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-50 rounded-xl text-red-600 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Delete video?</h3>
                <p className="text-sm text-slate-500">
                  <span className="font-semibold text-slate-800">&quot;{targetVideoTitle}&quot;</span> will be removed permanently.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setDeleteTargetId(null)} className="px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50">Cancel</button>
              <button onClick={handleDeleteVideo} disabled={deleting} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-60">
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
