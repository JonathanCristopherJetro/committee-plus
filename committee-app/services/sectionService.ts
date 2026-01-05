import { supabase } from './supabase';
import {
  SectionType,
  EventSection,
  EventSectionWithItems,
  CreateSectionData,
  UpdateSectionData,
  CreateMilestoneData,
  CreateTimelineData,
  CreateDocumentData,
  CreateNotesData,
  MilestoneItem,
  TimelineItem,
  DocumentItem,
  NotesItem,
  SectionsResponse,
  SectionResponse
} from '../types/section.types';

export class SectionService {
  // Get all sections for an event
  static async getEventSections(eventId: string): Promise<SectionsResponse> {
    try {
      const { data: sections, error } = await supabase
        .from('event_sections')
        .select('*')
        .eq('event_id', eventId)
        .order('position');

      if (error) throw error;

      // Get items for each section
      const sectionsWithItems: EventSectionWithItems[] = await Promise.all(
        (sections || []).map(async (section) => {
          const items = await this.getSectionItems(section.id, section.type);
          return {
            ...section,
            items
          } as EventSectionWithItems;
        })
      );

      return {
        sections: sectionsWithItems,
        total: sectionsWithItems.length
      };
    } catch (error) {
      console.error('Error fetching event sections:', error);
      throw error;
    }
  }

  // Get items for a specific section based on type
  private static async getSectionItems(sectionId: string, type: SectionType) {
    const tableName = this.getItemsTableName(type);
    
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .eq('section_id', sectionId)
      .order('position');

    if (error) throw error;
    return data || [];
  }

  // Get the correct table name for section items
  private static getItemsTableName(type: SectionType): string {
    const tableMap = {
      milestone: 'milestone_items',
      timeline: 'timeline_items',
      documents: 'document_items',
      notes: 'notes_items'
    };
    return tableMap[type];
  }

  // Create a new section
  static async createSection(eventId: string, sectionData: CreateSectionData): Promise<SectionResponse> {
    try {
      // Get the next position
      const { data: maxPosition } = await supabase
        .from('event_sections')
        .select('position')
        .eq('event_id', eventId)
        .order('position', { ascending: false })
        .limit(1)
        .single();

      const nextPosition = (maxPosition?.position || 0) + 1;

      const { data: section, error } = await supabase
        .from('event_sections')
        .insert({
          event_id: eventId,
          type: sectionData.type,
          title: sectionData.title,
          description: sectionData.description,
          position: nextPosition
        })
        .select()
        .single();

      if (error) throw error;

      return {
        section: {
          ...section,
          items: []
        } as EventSectionWithItems
      };
    } catch (error) {
      console.error('Error creating section:', error);
      throw error;
    }
  }

  // Update a section
  static async updateSection(sectionId: string, updateData: UpdateSectionData): Promise<SectionResponse> {
    try {
      const { data: section, error } = await supabase
        .from('event_sections')
        .update(updateData)
        .eq('id', sectionId)
        .select()
        .single();

      if (error) throw error;

      // Get items for the updated section
      const items = await this.getSectionItems(sectionId, section.type);

      return {
        section: {
          ...section,
          items
        } as EventSectionWithItems
      };
    } catch (error) {
      console.error('Error updating section:', error);
      throw error;
    }
  }

  // Delete a section
  static async deleteSection(sectionId: string): Promise<void> {
    try {
      // First, delete all items in the section
      const section = await this.getSectionById(sectionId);
      if (!section) throw new Error('Section not found');

      const tableName = this.getItemsTableName(section.type);
      await supabase.from(tableName).delete().eq('section_id', sectionId);

      // Then delete the section
      const { error } = await supabase
        .from('event_sections')
        .delete()
        .eq('id', sectionId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting section:', error);
      throw error;
    }
  }

  // Get section by ID
  private static async getSectionById(sectionId: string): Promise<EventSection | null> {
    const { data, error } = await supabase
      .from('event_sections')
      .select('*')
      .eq('id', sectionId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // No rows returned
      throw error;
    }

    return data;
  }

  // Reorder sections
  static async reorderSections(eventId: string, sectionIds: string[]): Promise<void> {
    try {
      const updates = sectionIds.map((sectionId, index) => ({
        id: sectionId,
        position: index + 1
      }));

      for (const update of updates) {
        await supabase
          .from('event_sections')
          .update({ position: update.position })
          .eq('id', update.id);
      }
    } catch (error) {
      console.error('Error reordering sections:', error);
      throw error;
    }
  }

  // Add item to section
  static async addSectionItem(sectionId: string, itemData: any): Promise<any> {
    try {
      const section = await this.getSectionById(sectionId);
      if (!section) throw new Error('Section not found');

      const tableName = this.getItemsTableName(section.type);

      // Get the next position
      const { data: maxPosition } = await supabase
        .from(tableName)
        .select('position')
        .eq('section_id', sectionId)
        .order('position', { ascending: false })
        .limit(1)
        .single();

      const nextPosition = (maxPosition?.position || 0) + 1;

      const { data, error } = await supabase
        .from(tableName)
        .insert({
          ...itemData,
          section_id: sectionId,
          position: nextPosition
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding section item:', error);
      throw error;
    }
  }

  // Update section item
  static async updateSectionItem(itemId: string, sectionId: string, updateData: any): Promise<any> {
    try {
      const section = await this.getSectionById(sectionId);
      if (!section) throw new Error('Section not found');

      const tableName = this.getItemsTableName(section.type);

      const { data, error } = await supabase
        .from(tableName)
        .update(updateData)
        .eq('id', itemId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating section item:', error);
      throw error;
    }
  }

  // Delete section item
  static async deleteSectionItem(itemId: string, sectionId: string): Promise<void> {
    try {
      const section = await this.getSectionById(sectionId);
      if (!section) throw new Error('Section not found');

      const tableName = this.getItemsTableName(section.type);

      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', itemId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting section item:', error);
      throw error;
    }
  }

  // Helper methods for specific section types
  static async addMilestone(sectionId: string, milestoneData: CreateMilestoneData): Promise<MilestoneItem> {
    return this.addSectionItem(sectionId, {
      title: milestoneData.title,
      description: milestoneData.description,
      target_date: milestoneData.target_date.toISOString()
    });
  }

  static async addTimelineItem(sectionId: string, timelineData: CreateTimelineData): Promise<TimelineItem> {
    return this.addSectionItem(sectionId, {
      title: timelineData.title,
      description: timelineData.description,
      start_date: timelineData.start_date.toISOString(),
      end_date: timelineData.end_date?.toISOString(),
      location: timelineData.location,
      event_type: timelineData.event_type
    });
  }

  static async addDocument(sectionId: string, documentData: CreateDocumentData): Promise<DocumentItem> {
    let fileUrl = undefined;

    // Upload file to Supabase Storage if provided
    if (documentData.file) {
      try {
        const fileName = `documents/${Date.now()}-${documentData.file.name}`;
        const filePath = `event-documents/${fileName}`;

        // Read file as blob for upload
        const response = await fetch(documentData.file.uri);
        const blob = await response.blob();

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('event-files')
          .upload(filePath, blob, {
            contentType: documentData.file.type || 'application/octet-stream',
            upsert: false
          });

        if (uploadError) {
          console.error('File upload error:', uploadError);
          throw new Error(`Failed to upload file: ${uploadError.message}`);
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('event-files')
          .getPublicUrl(filePath);

        fileUrl = publicUrl;
      } catch (error) {
        console.error('Error uploading document file:', error);
        throw new Error('Failed to upload document file');
      }
    }

    return this.addSectionItem(sectionId, {
      title: documentData.title,
      description: documentData.description,
      external_link: documentData.external_link,
      file_url: fileUrl,
      file_name: documentData.file?.name,
      file_type: documentData.file?.type,
      file_size: documentData.file?.size
    });
  }

  static async addNote(sectionId: string, notesData: CreateNotesData): Promise<NotesItem> {
    return this.addSectionItem(sectionId, {
      content: notesData.content
    });
  }
}

export default SectionService;
