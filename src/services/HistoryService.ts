import AsyncStorage from '@react-native-async-storage/async-storage';

import { AnalyticsData, UserShort } from '../types';

export interface HistorySnapshot {
    timestamp: number;
    followers: number;
    following: number;
    posts: number;
    engagementRate: number;
    audienceList?: UserShort[]; // Captured audience
}

export interface GrowthStats {
    followersGained: number;
    followingChange: number;
    postsMade: number;
    engagementChange: number;
    daysTracked: number;
    gainedUsers: UserShort[];
    lostUsers: UserShort[];
}

const HISTORY_KEY_PREFIX = 'ig_history_';

export class HistoryService {

    /**
     * Save a snapshot of the current profile data
     */
    static async saveSnapshot(username: string, data: AnalyticsData): Promise<void> {
        try {
            const key = `${HISTORY_KEY_PREFIX}${username.toLowerCase()}`;
            const existing = await AsyncStorage.getItem(key);
            let history: HistorySnapshot[] = existing ? JSON.parse(existing) : [];

            // Add new snapshot
            const snapshot: HistorySnapshot = {
                timestamp: Date.now(),
                followers: data.profile.followers,
                following: data.profile.following,
                posts: data.profile.posts,
                engagementRate: data.engagementRate,
                audienceList: data.audience || [], // Save the list
            };

            // Keep only last 30 snapshots/days to save space
            history.push(snapshot);
            if (history.length > 30) {
                history = history.slice(-30);
            }

            await AsyncStorage.setItem(key, JSON.stringify(history));
        } catch (error) {
            console.error('Failed to save history:', error);
        }
    }

    /**
     * Get growth stats comparing now vs X days ago
     */
    static async getGrowthStats(username: string, currentData: AnalyticsData, daysAgo: number = 7): Promise<GrowthStats | null> {
        try {
            const key = `${HISTORY_KEY_PREFIX}${username.toLowerCase()}`;
            const existing = await AsyncStorage.getItem(key);

            if (!existing) return null;

            const history: HistorySnapshot[] = JSON.parse(existing);
            if (history.length === 0) return null;

            // Find snapshot closest to X days ago
            const targetTime = Date.now() - (daysAgo * 24 * 60 * 60 * 1000);

            // Find the snapshot that is closest to our target time
            // We want the snapshot that is OLDER than or equal to targetTime, but closest to it
            // Or just the oldest one we have if we don't have enough history
            const oldSnapshot = history.find(h => h.timestamp >= targetTime) || history[0];

            if (!oldSnapshot) return null;

            const daysTracked = Math.round((Date.now() - oldSnapshot.timestamp) / (1000 * 60 * 60 * 24));

            // Compare Audience Lists
            const currentAudience = currentData.audience || [];
            const oldAudience = oldSnapshot.audienceList || [];

            const currentUsernames = new Set(currentAudience.map(u => u.username));
            const oldUsernames = new Set(oldAudience.map(u => u.username));

            // Gained: In Current but not Old
            const gainedUsers = currentAudience.filter(u => !oldUsernames.has(u.username)).map(u => ({ ...u, isNew: true }));

            // Lost: In Old but not Current
            const lostUsers = oldAudience.filter(u => !currentUsernames.has(u.username)).map(u => ({ ...u, isUnfollower: true }));

            return {
                followersGained: currentData.profile.followers - oldSnapshot.followers,
                followingChange: currentData.profile.following - oldSnapshot.following,
                postsMade: currentData.profile.posts - oldSnapshot.posts,
                engagementChange: Number(((currentData.engagementRate || 0) - (oldSnapshot.engagementRate || 0)).toFixed(2)),
                daysTracked: Math.max(1, daysTracked),
                gainedUsers,
                lostUsers,
            };
        } catch (error) {
            console.error('Failed to get growth stats:', error);
            return null;
        }
    }

    /**
     * Get full history log for a user
     */
    static async getHistoryLog(username: string): Promise<HistorySnapshot[]> {
        try {
            const key = `${HISTORY_KEY_PREFIX}${username.toLowerCase()}`;
            const existing = await AsyncStorage.getItem(key);
            return existing ? JSON.parse(existing) : [];
        } catch (error) {
            console.error('Failed to get history log:', error);
            return [];
        }
    }
}
