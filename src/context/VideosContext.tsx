import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  AppVideo,
  QuestionMapping,
  SearchSuggestion,
  dbQuestionToMapping,
  dbVideoToAppVideo,
} from '../types/video';

interface VideosContextType {
  videos: AppVideo[];
  publishedVideos: AppVideo[];
  questionMappings: QuestionMapping[];
  loading: boolean;
  error: string | null;
  refreshVideos: () => Promise<void>;
  addVideo: (video: Omit<AppVideo, 'id'>, questions: string[]) => Promise<void>;
  updateVideo: (id: string, video: Partial<AppVideo>, questions: string[]) => Promise<void>;
  deleteVideo: (id: string) => Promise<void>;
  getQuestionsForVideo: (id: string) => string[];
  searchVideos: (query: string) => Promise<AppVideo[]>;
  getSuggestions: (query: string) => Promise<SearchSuggestion[]>;
}

const VideosContext = createContext<VideosContextType | undefined>(undefined);

export function getDirectVideoUrl(url: string): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com')) return url;
  if (url.includes('drive.google.com')) {
    const fileDMatch = url.match(/\/file\/d\/([^/]+)/);
    if (fileDMatch?.[1]) {
      return `https://drive.google.com/uc?export=download&id=${fileDMatch[1]}`;
    }
    const idMatch = url.match(/[?&]id=([^&]+)/);
    if (idMatch?.[1]) {
      return `https://drive.google.com/uc?export=download&id=${idMatch[1]}`;
    }
  }
  return url;
}

function clientSearch(query: string, videos: AppVideo[], questionMappings: QuestionMapping[]): AppVideo[] {
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return [];

  const scored = new Map<string, number>();

  questionMappings.forEach((qm) => {
    const qLower = qm.question.toLowerCase();
    if (qLower.includes(lowerQuery) || lowerQuery.includes(qLower)) {
      const score = qLower.startsWith(lowerQuery) ? 10 : 5;
      scored.set(qm.videoId, Math.max(scored.get(qm.videoId) ?? 0, score));
    }
  });

  videos.forEach((v) => {
    if (v.status !== 'Published') return;
    let score = 0;
    if (v.title.toLowerCase() === lowerQuery) score = 20;
    else if (v.title.toLowerCase().startsWith(lowerQuery)) score = 15;
    else if (v.title.toLowerCase().includes(lowerQuery)) score = 8;
    else if (v.description.toLowerCase().includes(lowerQuery)) score = 4;
    else if (v.tags.some((t) => t.toLowerCase().includes(lowerQuery))) score = 3;
    if (score > 0) scored.set(v.id, Math.max(scored.get(v.id) ?? 0, score));
  });

  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => videos.find((v) => v.id === id))
    .filter(Boolean) as AppVideo[];
}

function clientSuggestions(
  query: string,
  videos: AppVideo[],
  questionMappings: QuestionMapping[]
): SearchSuggestion[] {
  const lowerQuery = query.toLowerCase().trim();
  if (lowerQuery.length < 2) return [];

  const results: SearchSuggestion[] = [];
  const seen = new Set<string>();

  questionMappings.forEach((qm) => {
    if (qm.question.toLowerCase().includes(lowerQuery) && !seen.has(qm.question)) {
      const video = videos.find((v) => v.id === qm.videoId);
      if (video?.status === 'Published') {
        seen.add(qm.question);
        results.push({
          suggestion: qm.question,
          videoId: qm.videoId,
          videoTitle: video.title,
          matchType: 'question',
        });
      }
    }
  });

  videos.forEach((v) => {
    if (v.status === 'Published' && v.title.toLowerCase().includes(lowerQuery) && !seen.has(v.title)) {
      seen.add(v.title);
      results.push({
        suggestion: v.title,
        videoId: v.id,
        videoTitle: v.title,
        matchType: 'title',
      });
    }
  });

  return results.slice(0, 8);
}

export function VideosProvider({ children }: { children: React.ReactNode }) {
  const { sessionToken } = useAuth();
  const [videos, setVideos] = useState<AppVideo[]>([]);
  const [questionMappings, setQuestionMappings] = useState<QuestionMapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const publishedVideos = useMemo(
    () => videos.filter((v) => v.status === 'Published'),
    [videos]
  );

  const refreshVideos = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (sessionToken) {
      const [videosRes, questionsRes] = await Promise.all([
        supabase.rpc('admin_get_videos', { p_token: sessionToken }),
        supabase.rpc('admin_get_question_mappings', { p_token: sessionToken }),
      ]);

      if (videosRes.error) {
        setError(videosRes.error.message);
        setLoading(false);
        return;
      }
      if (questionsRes.error) {
        setError(questionsRes.error.message);
        setLoading(false);
        return;
      }

      setVideos((videosRes.data ?? []).map(dbVideoToAppVideo));
      setQuestionMappings((questionsRes.data ?? []).map(dbQuestionToMapping));
      setLoading(false);
      return;
    }

    const [videosRes, questionsRes] = await Promise.all([
      supabase.from('videos').select('*').order('upload_date', { ascending: false }),
      supabase.from('question_mappings').select('*').order('created_at', { ascending: false }),
    ]);

    if (videosRes.error) {
      setError(videosRes.error.message);
      setLoading(false);
      return;
    }
    if (questionsRes.error) {
      setError(questionsRes.error.message);
      setLoading(false);
      return;
    }

    setVideos((videosRes.data ?? []).map(dbVideoToAppVideo));
    setQuestionMappings((questionsRes.data ?? []).map(dbQuestionToMapping));
    setLoading(false);
  }, [sessionToken]);

  useEffect(() => {
    refreshVideos();
  }, [refreshVideos]);

  const requireToken = () => {
    if (!sessionToken) throw new Error('Admin session expired. Please sign in again.');
    return sessionToken;
  };

  const addVideo = async (videoData: Omit<AppVideo, 'id'>, questions: string[]) => {
    const token = requireToken();
    const validQuestions = questions.filter((q) => q.trim() !== '');

    const { error: insertError } = await supabase.rpc('admin_insert_video', {
      p_token: token,
      p_title: videoData.title,
      p_category: videoData.category,
      p_subcategory: videoData.subcategory,
      p_description: videoData.description,
      p_detailed_description: videoData.detailedDescription,
      p_video_url: videoData.videoUrl,
      p_thumbnail: videoData.thumbnail,
      p_status: videoData.status,
      p_tags: videoData.tags,
      p_duration_min: videoData.durationMin,
      p_questions: validQuestions,
    });

    if (insertError) throw new Error(insertError.message);
    await refreshVideos();
  };

  const updateVideo = async (
    id: string,
    videoData: Partial<AppVideo>,
    questions: string[]
  ) => {
    const token = requireToken();
    const existing = videos.find((v) => v.id === id);
    if (!existing) throw new Error('Video not found');

    const validQuestions = questions.filter((q) => q.trim() !== '');

    const { error: updateError } = await supabase.rpc('admin_update_video', {
      p_token: token,
      p_video_id: id,
      p_title: videoData.title ?? existing.title,
      p_category: videoData.category ?? existing.category,
      p_subcategory: videoData.subcategory ?? existing.subcategory,
      p_description: videoData.description ?? existing.description,
      p_detailed_description: videoData.detailedDescription ?? existing.detailedDescription,
      p_video_url: videoData.videoUrl ?? existing.videoUrl,
      p_thumbnail: videoData.thumbnail ?? existing.thumbnail,
      p_status: videoData.status ?? existing.status,
      p_tags: videoData.tags ?? existing.tags,
      p_duration_min: videoData.durationMin ?? existing.durationMin,
      p_questions: validQuestions,
    });

    if (updateError) throw new Error(updateError.message);
    await refreshVideos();
  };

  const deleteVideo = async (id: string) => {
    const token = requireToken();
    const { error: deleteError } = await supabase.rpc('admin_delete_video', {
      p_token: token,
      p_video_id: id,
    });
    if (deleteError) throw new Error(deleteError.message);
    await refreshVideos();
  };

  const getQuestionsForVideo = (id: string) =>
    questionMappings.filter((m) => m.videoId === id).map((m) => m.question);

  const searchVideos = useCallback(
    async (query: string): Promise<AppVideo[]> => {
      if (!query.trim()) return [];

      const { data, error: searchError } = await supabase.rpc('search_videos', {
        search_query: query.trim(),
      });

      if (searchError) {
        console.warn('Search RPC fallback:', searchError.message);
        return clientSearch(query, videos, questionMappings);
      }

      return (data ?? []).map(dbVideoToAppVideo);
    },
    [videos, questionMappings]
  );

  const getSuggestions = useCallback(
    async (query: string): Promise<SearchSuggestion[]> => {
      if (!query.trim() || query.trim().length < 2) return [];

      const { data, error: suggestError } = await supabase.rpc('get_search_suggestions', {
        partial_query: query.trim(),
        limit_count: 8,
      });

      if (suggestError) {
        return clientSuggestions(query, videos, questionMappings);
      }

      return (data ?? []).map((row: { suggestion: string; video_id: string; video_title: string; match_type: string }) => ({
        suggestion: row.suggestion,
        videoId: row.video_id,
        videoTitle: row.video_title,
        matchType: row.match_type as 'question' | 'title',
      }));
    },
    [videos, questionMappings]
  );

  return (
    <VideosContext.Provider
      value={{
        videos,
        publishedVideos,
        questionMappings,
        loading,
        error,
        refreshVideos,
        addVideo,
        updateVideo,
        deleteVideo,
        getQuestionsForVideo,
        searchVideos,
        getSuggestions,
      }}
    >
      {children}
    </VideosContext.Provider>
  );
}

export function useVideos() {
  const context = useContext(VideosContext);
  if (context === undefined) {
    throw new Error('useVideos must be used within a VideosProvider');
  }
  return context;
}
