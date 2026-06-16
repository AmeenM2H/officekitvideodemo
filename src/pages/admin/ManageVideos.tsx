import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Trash2, Plus, AlertTriangle, Loader2 } from 'lucide-react';
import { useVideos } from '../../context/VideosContext';

export function ManageVideos() {
  const { videos, loading, error, getQuestionsForVideo, deleteVideo } = useVideos();
  const navigate = useNavigate();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const targetVideoTitle = videos.find((v) => v.id === deleteTargetId)?.title || '';

  const handleDelete = async () => {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Manage Videos</h1>
        <button
          onClick={() => navigate('/admin/upload')}
          className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Upload New Video
        </button>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">
          Database error: {error}. Check your Supabase connection and run the migration.
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Video Title</th>
                <th className="px-6 py-4 font-medium">Questions</th>
                <th className="px-6 py-4 font-medium">Upload / Edit Time</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {videos.map((video) => {
                const qCount = getQuestionsForVideo(video.id).length;
                return (
                  <tr key={video.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">{video.title}</td>
                    <td className="px-6 py-4 text-slate-600">{qCount} mapped</td>
                    <td className="px-6 py-4 text-slate-500 text-sm">
                      <div className="flex flex-col gap-1">
                        <div>
                          <span className="font-semibold text-slate-700">Posted:</span> {video.uploadDate}
                        </div>
                        {video.editDate && (
                          <div className="text-xs text-slate-400">
                            <span className="font-semibold text-slate-500">Edited:</span> {video.editDate}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/admin/edit/${video.id}`)}
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-md transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTargetId(video.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {videos.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                    No videos uploaded yet. Click "Upload New Video" to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {deleteTargetId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setDeleteTargetId(null)}
          />
          <div className="bg-white rounded-2xl shadow-xl border border-slate-150 max-w-md w-full p-6 relative z-10 mx-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-50 rounded-xl text-red-600 flex-shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-900 mb-1">Confirm Delete</h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-slate-800">"{targetVideoTitle}"</span>? This action
                  cannot be undone.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Video'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
