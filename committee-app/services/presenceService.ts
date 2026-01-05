import { supabase } from './supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

interface OnlineUser {
  user_id: string;
  event_id: string;
  online_at: string;
}

interface OnlineUsersCount {
  [eventId: string]: number;
}

class PresenceService {
  private channels: Map<string, RealtimeChannel> = new Map();
  private onlineCounts: OnlineUsersCount = {};
  private callbacks: Map<string, (count: number) => void> = new Map();

  /**
   * Join a presence channel for an event
   */
  async joinEventPresence(eventId: string, userId: string, onOnlineCountChange?: (count: number) => void): Promise<void> {
    try {
      // Leave existing channel for this event if any
      await this.leaveEventPresence(eventId);

      const channelName = `presence:event_${eventId}`;
      const channel = supabase.channel(channelName, {
        config: {
          presence: {
            key: userId,
          },
        },
      });

      // Store callback
      if (onOnlineCountChange) {
        this.callbacks.set(eventId, onOnlineCountChange);
      }

      // Handle presence state changes
      channel
        .on('presence', { event: 'sync' }, () => {
          const newState = channel.presenceState();
          const onlineCount = Object.keys(newState).length;

          this.onlineCounts[eventId] = onlineCount;

          // Notify callback if exists
          const callback = this.callbacks.get(eventId);
          if (callback) {
            callback(onlineCount);
          }
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }) => {
          this.onlineCounts[eventId] = (this.onlineCounts[eventId] || 0) + 1;

          const callback = this.callbacks.get(eventId);
          if (callback) {
            callback(this.onlineCounts[eventId]);
          }
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          this.onlineCounts[eventId] = Math.max(0, (this.onlineCounts[eventId] || 0) - 1);

          const callback = this.callbacks.get(eventId);
          if (callback) {
            callback(this.onlineCounts[eventId]);
          }
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            // Track user as online
            await channel.track({
              user_id: userId,
              event_id: eventId,
              online_at: new Date().toISOString(),
            });
          }
        });

      this.channels.set(eventId, channel);

    } catch (error) {
      console.error('Error joining event presence:', error);
      throw error;
    }
  }

  /**
   * Leave a presence channel for an event
   */
  async leaveEventPresence(eventId: string): Promise<void> {
    try {
      const channel = this.channels.get(eventId);
      if (channel) {
        await channel.unsubscribe();
        this.channels.delete(eventId);
        delete this.onlineCounts[eventId];
        this.callbacks.delete(eventId);
      }
    } catch (error) {
      console.error('Error leaving event presence:', error);
    }
  }

  /**
   * Update presence state for current user
   */
  async updatePresence(eventId: string, presenceData: Partial<OnlineUser>): Promise<void> {
    try {
      const channel = this.channels.get(eventId);
      if (channel) {
        await channel.track({
          ...presenceData,
          online_at: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Error updating presence:', error);
    }
  }

  /**
   * Get current online count for an event
   */
  getOnlineCount(eventId: string): number {
    return this.onlineCounts[eventId] || 0;
  }

  /**
   * Check if user is online in an event
   */
  isUserOnline(eventId: string, userId: string): boolean {
    const channel = this.channels.get(eventId);
    if (channel) {
      const presenceState = channel.presenceState();
      return userId in presenceState;
    }
    return false;
  }

  /**
   * Leave all presence channels (useful for cleanup)
   */
  async leaveAllPresence(): Promise<void> {
    try {
      const leavePromises = Array.from(this.channels.keys()).map(eventId =>
        this.leaveEventPresence(eventId)
      );
      await Promise.all(leavePromises);
    } catch (error) {
      console.error('Error leaving all presence:', error);
    }
  }
}

// Export singleton instance
export const presenceService = new PresenceService();

// Export types
export type { OnlineUser, OnlineUsersCount };
