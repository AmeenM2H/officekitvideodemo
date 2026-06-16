import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, Plus, Trash2, Save, ArrowLeft, CheckCircle, Video, Image as ImageIcon } from 'lucide-react';
import { useVideos } from '../../context/VideosContext';
import { uploadToCloudinary } from '../../utils/cloudinary';

const DEFAULT_THUMBNAIL =
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800';

export function UploadVideo() {
  const navigate = useNavigate();
  const { addVideo } = useVideos();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<string[]>(['']);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState(DEFAULT_THUMBNAIL);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState('');

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadToCloudinary(file, 'image');
      setThumbnailUrl(url);
    } catch (err) {
      console.error('Image upload failed', err);
      alert(err instanceof Error ? err.message : 'Image upload failed. Please try again.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setUploadProgress(0);
    setUploadDone(false);
    setUploadedVideoUrl('');
    setUploading(true);

    try {
      const url = await uploadToCloudinary(file, 'video', setUploadProgress);
      setUploadedVideoUrl(url);
      setUploadDone(true);
    } catch (error) {
      console.error('Upload failed', error);
      alert(error instanceof Error ? error.message : 'Video upload failed. Please try again.');
      setSelectedFile(null);
      setPreviewUrl(null);
    } finally {
      setUploading(false);
    }
  };

  const handleAddQuestion = () => setQuestions([...questions, '']);
  const handleQuestionChange = (index: number, val: string) => {
    const newQ = [...questions];
    newQ[index] = val;
    setQuestions(newQ);
  };
  const handleRemoveQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alert('Please enter a video title.');
      return;
    }
    if (!uploadedVideoUrl) {
      alert('Please wait for the video upload to complete before saving.');
      return;
    }

    setSaving(true);
    try {
      const validQuestions = questions.filter((q) => q.trim() !== '');
      await addVideo(
        {
          title,
          description,
          detailedDescription: description,
          category: 'General',
          subcategory: 'General',
          videoUrl: uploadedVideoUrl,
          thumbnail: thumbnailUrl,
          status: 'Published',
          tags: [],
          durationMin: 5,
          views: 0,
          helpfulCount: 0,
          uploadDate: new Date().toLocaleString(),
        },
        validQuestions
      );
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      navigate('/admin/manage');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save video.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            navigate('/admin/manage');
          }}
          className="p-2 -ml-2 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          title="Back to Manage Videos"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-2xl font-bold text-slate-900">Upload New Video</h1>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Video File <span className="text-slate-400 font-normal">(MP4, MOV, AVI, WebM, and more)</span>
          </label>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="video/*"
            className="hidden"
          />
          {!selectedFile ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 rounded-xl p-10 flex flex-col items-center justify-center text-center hover:bg-slate-50 hover:border-brand-400 transition-all cursor-pointer group"
            >
              <div className="w-16 h-16 rounded-full bg-slate-100 group-hover:bg-brand-50 flex items-center justify-center mb-4 transition-colors">
                <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-brand-600 transition-colors" />
              </div>
              <span className="text-base font-semibold text-slate-800">Click to browse video file</span>
              <span className="text-xs text-slate-400 mt-1">Supports all major video formats</span>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-black aspect-video">
                <video src={previewUrl!} controls className="w-full h-full object-contain" />
              </div>
              <div className="p-4 bg-slate-50">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-brand-50 rounded-lg">
                    <Video className="w-5 h-5 text-brand-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{selectedFile.name}</p>
                    <p className="text-xs text-slate-400">{(selectedFile.size / (1024 * 1024)).toFixed(1)} MB</p>
                  </div>
                  {uploadDone && <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />}
                </div>
                {uploading && (
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Uploading to Cloudinary…</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-600 rounded-full transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                {uploadDone && (
                  <p className="text-xs text-green-600 font-semibold">✓ Upload complete — ready to save</p>
                )}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 text-xs text-brand-600 hover:text-brand-700 font-medium hover:underline"
                >
                  Choose a different file
                </button>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Thumbnail Image <span className="text-slate-400 font-normal">(Optional — JPG, PNG)</span>
          </label>
          <input
            type="file"
            ref={imageInputRef}
            onChange={handleImageChange}
            accept="image/*"
            className="hidden"
          />
          <div className="flex items-center gap-4">
            <div
              className="w-32 h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0 cursor-pointer"
              onClick={() => imageInputRef.current?.click()}
            >
              <img src={thumbnailUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
            </div>
            <button
              onClick={() => imageInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              <ImageIcon className="w-4 h-4" /> Change Thumbnail
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Video Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
            placeholder="e.g. How to Apply Leave"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Short Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none resize-none"
            placeholder="Briefly describe what this video covers..."
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4 mb-8">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Search Questions</h2>
          <p className="text-sm text-slate-500">
            Add the natural language questions users might search to find this video.
          </p>
        </div>
        <div className="space-y-3">
          {questions.map((q, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={q}
                onChange={(e) => handleQuestionChange(i, e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                placeholder="e.g. How do I request leave?"
              />
              <button
                onClick={() => handleRemoveQuestion(i)}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={handleAddQuestion}
          className="flex items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          <Plus className="w-4 h-4" /> Add Question
        </button>
      </div>

      <div className="flex justify-end gap-3">
        <button
          onClick={() => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            navigate('/admin/manage');
          }}
          className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={uploading || saving || !uploadDone}
          className="flex items-center gap-2 px-6 py-2.5 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Video'}
        </button>
      </div>
    </div>
  );
}
