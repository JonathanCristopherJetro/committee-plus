// Event Section Types
export type SectionType = 'milestone' | 'timeline' | 'documents' | 'notes';

export interface EventSection {
  id: string;
  event_id: string;
  type: SectionType;
  title: string;
  description?: string;
  position: number;
  created_at: string;
  updated_at: string;
}

// Milestone Section
export interface MilestoneItem {
  id: string;
  section_id: string;
  title: string;
  description?: string;
  target_date: string;
  completed_date?: string;
  progress: number; // 0-100
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  position: number;
  created_at: string;
  updated_at: string;
}

export interface MilestoneSection extends EventSection {
  type: 'milestone';
  items: MilestoneItem[];
}

// Timeline Section
export interface TimelineItem {
  id: string;
  section_id: string;
  title: string;
  description?: string;
  start_date: string;
  end_date?: string;
  location?: string;
  event_type: 'meeting' | 'deadline' | 'activity' | 'milestone' | 'other';
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TimelineSection extends EventSection {
  type: 'timeline';
  items: TimelineItem[];
}

// Documents Section
export interface DocumentItem {
  id: string;
  section_id: string;
  title: string;
  description?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
  external_link?: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentsSection extends EventSection {
  type: 'documents';
  items: DocumentItem[];
}

// Notes Section
export interface NotesItem {
  id: string;
  section_id: string;
  content: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface NotesSection extends EventSection {
  type: 'notes';
  items: NotesItem[];
}

// Union type for all section types
export type EventSectionWithItems = MilestoneSection | TimelineSection | DocumentsSection | NotesSection;

// Form data types for creating/updating sections
export interface CreateSectionData {
  type: SectionType;
  title: string;
  description?: string;
}

export interface UpdateSectionData {
  title?: string;
  description?: string;
}

// Form data for section items
export interface CreateMilestoneData {
  title: string;
  description?: string;
  target_date: Date;
}

export interface CreateTimelineData {
  title: string;
  description?: string;
  start_date: Date;
  end_date?: Date;
  location?: string;
  event_type: 'meeting' | 'deadline' | 'activity' | 'milestone' | 'other';
}

export interface CreateDocumentData {
  title: string;
  description?: string;
  file?: any; // File object for upload
  external_link?: string;
}

export interface CreateNotesData {
  content: string;
}

// API Response types
export interface SectionsResponse {
  sections: EventSectionWithItems[];
  total: number;
}

export interface SectionResponse {
  section: EventSectionWithItems;
}
