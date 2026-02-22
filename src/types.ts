export interface InstagramProfile {
    id: string;
    username: string;
    fullName: string;
    bio: string;
    profileImage: string;
    followers: number;
    following: number;
    posts: number;
    isPrivate: boolean;
}

export interface InstagramPost {
    id: string;
    image: string;
    caption: string;
    likes: number;
    comments: number;
    timestamp: number;
    videoViews?: number;
    isVideo: boolean;
    videoUrl?: string;
    shortcode?: string;
    url?: string;
    children?: {
        id: string;
        type: 'image' | 'video';
        url: string;
        shortcode?: string;
    }[];
}

export interface InstagramStory {
    id: string;
    imageUrl: string;
    videoUrl?: string;
    isVideo: boolean;
    takenAt: number;
    type?: 'image' | 'video';
    duration?: number;
    isSeen?: boolean;
    postedAt?: number;
}

export interface UserShort {
    username: string;
    profilePic: string;
    fullName: string;
    isUnfollower?: boolean; // UI flag
    isNew?: boolean; // UI flag
}

export interface Demographics {
    gender: { value: number; color: string; text: string }[];
    age: { range: string; value: number }[];
}

export interface AnalyticsData {
    profile: InstagramProfile;
    recentPosts: InstagramPost[];
    stories: InstagramStory[]; // Active stories
    audience: UserShort[]; // Known active users
    engagementRate: number;
    averageLikes: number;
    averageComments: number;
    totalEngagement: number;
    nextMaxId?: string;
    demographics?: Demographics;
}
