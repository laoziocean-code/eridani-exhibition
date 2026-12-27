export type WingId = 'observatory' | 'outer-wilds' | 'project-hail-mary' | 'convergence';
export type SpoilerCode = 'S0' | 'S1' | 'S2' | 'S3';

export interface SpoilerLevel {
  code: SpoilerCode;
  rank: number;
  label: string;
  desc: string;
}

export interface Exhibit {
  id: string;
  wing_id: string;
  room_id: string;
  room_title: string;
  title: string;
  filename: string;
  media_kind: 'image' | 'video' | 'pdf' | 'audio' | string;
  is_gif?: boolean;
  url: string;
  thumb_url?: string;
  resolution?: string;
  width?: number;
  height?: number;
  format?: string;
  size_bytes?: number;
  size_str?: string;
  sha256_short?: string;
  spoiler_level: SpoilerCode;
  author?: string;
  credit?: string;
  copyright?: string;
  license?: string;
  source_url?: string;
  accent?: string;
}

export interface RoomInfo {
  id: string;
  title: string;
  en: string;
  accent: string;
  blurb: string;
  rec_track_id?: string;
  count: number;
}

export interface Track {
  id: string;
  track_no: number;
  title: string;
  artist: string;
  album: string;
  wing_id: string;
  format: string;
  size_str?: string;
  duration_str?: string;
  note?: string;
  spoiler_level: SpoilerCode;
  audio_url: string;
  flac_url?: string;
  mp3_url?: string;
  cover_url?: string;
}

export interface CuratedEssay {
  num: string;
  title: string;
  body: string;
  track_id?: string;
  track_label?: string;
}

export interface WorldPostcard {
  roman: string;
  room_id: string;
  zh_name: string;
  en_name: string;
  palette: string;
  blurb: string;
  rec_track_id?: string;
  count: number;
  exhibit: Exhibit;
}

export interface ComparisonPair {
  id: string;
  title: string;
  before_label: string;
  after_label: string;
  note: string;
  spoiler_level: SpoilerCode;
  before: Exhibit;
  after: Exhibit;
}

export interface ArtbookInfo {
  exhibit_id: string;
  title: string;
  subtitle: string;
  desc: string;
  pdf_url: string;
  size_str?: string;
  cover_url?: string;
  spread_ids?: string[];
}

export interface OuterWildsWing {
  id: 'outer-wilds';
  number: string;
  title: string;
  en: string;
  composer: string;
  accent: string;
  hero_image: string;
  cover_url: string;
  case_cover?: string;
  disc_art?: string;
  preface: string;
  rooms: RoomInfo[];
  exhibits: Exhibit[];
  tracks: Track[];
  curated_walk?: {
    essays: CuratedEssay[];
    world_postcards: WorldPostcard[];
    artbook?: ArtbookInfo;
    comparison_pairs: ComparisonPair[];
  };
}

export interface ProjectHailMaryWing {
  id: 'project-hail-mary';
  number: string;
  title: string;
  en: string;
  composer: string;
  accent: string;
  hero_image: string;
  cover_url: string;
  case_cover?: string;
  disc_art?: string;
  preface: string;
  rooms: RoomInfo[];
  exhibits: Exhibit[];
  tracks: Track[];
  curated_walk?: {
    essays: CuratedEssay[];
    comparison_pairs: ComparisonPair[];
    filmstrip: Exhibit[];
    filmstrip_track_id?: string;
  };
}

export interface ConvergenceAct {
  act: string;
  title: string;
  start: number;
  end: number;
  range_str: string;
  lufs: string;
  rms: string;
  desc: string;
  accent: string;
}

export interface VisitorComment {
  id: number | string;
  nickname: string;
  content: string;
  liked_str?: string;
  date_str?: string;
  source_label?: string;
  accent?: string;
  avatar_url?: string;
  order?: number;
}

export interface ConvergenceWing {
  id: 'convergence';
  number: string;
  title: string;
  en: string;
  composer: string;
  accent: string;
  hero_image: string;
  cover_url: string;
  case_cover?: string;
  disc_art?: string;
  preface: string;
  mashup_track: Track;
  acts: ConvergenceAct[];
  energy_url?: string;
  comments: VisitorComment[];
  exhibits: Exhibit[];
  specs: Record<string, string>;
}

export interface MuseumManifest {
  generated_at: string;
  museum: {
    title: string;
    subtitle: string;
    tagline: string;
    total_exhibits: number;
    total_tracks: number;
    total_comments: number;
  };
  spoiler_levels: SpoilerLevel[];
  featured_exhibits: Exhibit[];
  wings: {
    'outer-wilds': OuterWildsWing;
    'project-hail-mary': ProjectHailMaryWing;
    convergence: ConvergenceWing;
  };
  all_tracks: Track[];
}
