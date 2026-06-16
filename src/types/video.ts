export interface Video {
  id: string;
  title: string;
  category: string;
  subcategory: string;
  description: string;
  detailedDescription: string;
  videoUrl: string;
  thumbnail: string;
  status: 'Draft' | 'Published';
  tags: string[];
  durationMin: number;
  views: number;
  helpfulCount: number;
}

export interface QuestionMapping {
  id: string;
  videoId: string;
  question: string;
}

export type AppVideo = Video & {
  uploadDate: string;
  editDate?: string;
};

export interface DbVideo {
  id: string;
  title: string;
  category: string;
  subcategory: string;
  description: string;
  detailed_description: string;
  video_url: string;
  thumbnail: string;
  status: 'Draft' | 'Published';
  tags: string[];
  duration_min: number;
  views: number;
  helpful_count: number;
  upload_date: string;
  edit_date: string | null;
}

export interface DbQuestionMapping {
  id: string;
  video_id: string;
  question: string;
}

export function dbVideoToAppVideo(row: DbVideo): AppVideo {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    subcategory: row.subcategory,
    description: row.description,
    detailedDescription: row.detailed_description,
    videoUrl: row.video_url,
    thumbnail: row.thumbnail,
    status: row.status,
    tags: row.tags ?? [],
    durationMin: row.duration_min,
    views: row.views,
    helpfulCount: row.helpful_count,
    uploadDate: new Date(row.upload_date).toLocaleString(),
    editDate: row.edit_date ? new Date(row.edit_date).toLocaleString() : undefined,
  };
}

export function dbQuestionToMapping(row: DbQuestionMapping): QuestionMapping {
  return {
    id: row.id,
    videoId: row.video_id,
    question: row.question,
  };
}

export interface SearchSuggestion {
  suggestion: string;
  videoId: string;
  videoTitle: string;
  matchType: 'question' | 'title';
}

export interface DbSearchSuggestion {
  suggestion: string;
  video_id: string;
  video_title: string;
  match_type: string;
}
