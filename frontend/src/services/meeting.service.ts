import { api } from '@/lib/api';
import type { Meeting, Summary } from '@/types';

class MeetingService {
  async create(title: string, description?: string): Promise<Meeting> {
    const res = await api.post<{ success: boolean; data: Meeting }>('/api/meetings', {
      title,
      description,
    });
    return res.data;
  }

  async list(): Promise<Meeting[]> {
    const res = await api.get<{ success: boolean; data: Meeting[] }>('/api/meetings');
    return res.data;
  }

  async getById(id: string): Promise<Meeting> {
    const res = await api.get<{ success: boolean; data: Meeting }>(`/api/meetings/${id}`);
    return res.data;
  }

  async join(id: string): Promise<void> {
    await api.post(`/api/meetings/${id}/join`);
  }

  async leave(id: string): Promise<void> {
    await api.post(`/api/meetings/${id}/leave`);
  }

  async removeParticipant(meetingId: string, participantId: string): Promise<void> {
    await api.delete(`/api/meetings/${meetingId}/participants/${participantId}`);
  }

  async end(id: string): Promise<void> {
    await api.patch(`/api/meetings/${id}/end`);
  }

  async saveLanguagePreference(
    meetingId: string,
    speakLanguage: string,
    hearLanguage: string,
  ): Promise<void> {
    await api.post(`/api/meetings/${meetingId}/language`, { speakLanguage, hearLanguage });
  }

  async getSummary(meetingId: string): Promise<Summary> {
    const res = await api.get<{ success: boolean; data: Summary }>(
      `/api/meetings/${meetingId}/summary`,
    );
    return res.data;
  }

  async sendChatMessage(meetingId: string, content: string): Promise<void> {
    await api.post(`/api/meetings/${meetingId}/chat`, { content });
  }

  async getChatHistory(meetingId: string): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>(
      `/api/meetings/${meetingId}/chat`,
    );
    return res.data;
  }

  async searchTranscripts(
    meetingId: string,
    query: string,
  ): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>(
      `/api/meetings/${meetingId}/transcripts/search`,
      { params: { q: query } },
    );
    return res.data;
  }

  async globalSearch(query: string): Promise<any[]> {
    const res = await api.get<{ success: boolean; data: any[] }>(
      '/api/search',
      { params: { q: query } },
    );
    return res.data;
  }
}

export const meetingService = new MeetingService();
