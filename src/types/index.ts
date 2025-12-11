// ユーザープロフィール型定義
export interface UserProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

// ページ型定義
export interface Page {
  id: string;
  keyword: string;
  title: string;
  creator_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  view_count: number;
}

// ページセクション型定義
export type SectionType = "overview" | "biography" | "detail" | "related" | "references";

export interface PageSection {
  id: string;
  page_id: string;
  section_type: SectionType;
  content: string;
  order: number;
  updated_at: string;
}

// ページ画像型定義
export interface PageImage {
  id: string;
  page_id: string;
  image_url: string;
  caption: string | null;
  uploaded_by: string;
  uploaded_at: string;
  file_size: number;
}

// 編集履歴型定義
export type EditType = "create" | "update" | "delete" | "regenerate";

export interface EditHistory {
  id: string;
  page_id: string;
  section_id: string | null;
  editor_id: string;
  edit_type: EditType;
  previous_content: Record<string, unknown> | null;
  new_content: Record<string, unknown>;
  edited_at: string;
}

// AI生成コンテンツの型定義
export interface GeneratedPageContent {
  title: string;
  sections: {
    overview: string;
    biography: string;
    detail: string;
    related: string;
    references: string;
  };
}

// ページ詳細APIレスポンス型定義
export interface PageDetailResponse {
  page: {
    id: string;
    keyword: string;
    title: string;
    created_at: string;
    updated_at: string;
    view_count: number;
    creator: {
      id: string;
      username: string;
      avatar_url: string | null;
    };
  };
  sections: PageSection[];
  images: PageImage[];
}
