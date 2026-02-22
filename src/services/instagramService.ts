import { HistoryService } from './HistoryService';
import { AnalyticsData, InstagramPost, InstagramProfile, UserShort } from '../types';

import { config } from '../config';
import { generateCaptionFromLibrary, CaptionStyle } from '../data/captionLibrary';

/**
 * Instagram Service - Direct Fetching (No Python Required)
 * Uses native fetch API - fully compatible with React Native
 */
export class InstagramService {

    /**
     * Fetch profile data directly from Instagram
     */
    static async fetchProfile(username: string, cookies?: string): Promise<AnalyticsData> {
        const cleanUsername = username.replace('@', '').trim();
        try {
            // --- ENHANCEMENT: Fetch More from Feed API if Authenticated ---
            let nextMaxId: string | undefined;

            if (!cleanUsername) {
                throw new Error('Please enter a valid username');
            }

            console.log(`Fetching profile for: ${cleanUsername} (Auth: ${!!cookies})`);

            // Instagram API endpoint
            const url = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${cleanUsername}`;

            // Extract CSRF token if available
            const csrfToken = cookies ? cookies.match(/csrftoken=([^;]+)/)?.[1] : null;

            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'X-IG-App-ID': '936619743392459',
                'X-ASBD-ID': '129477',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': `https://www.instagram.com/${cleanUsername}/`,
            };

            // DEBUG: Show what UA we are using
            // Alert.alert('Debug UA', headers['User-Agent']); 
            console.log('Using User-Agent:', headers['User-Agent']);

            if (cookies) {
                // Ensure cookies are not URL encoded (common when copying from DevTools)
                if (cookies.includes('%')) {
                    try {
                        cookies = decodeURIComponent(cookies);
                        console.log('Decoded cookies for request.');
                    } catch (e) {
                        console.warn('Failed to decode cookies:', e);
                    }
                }
                headers['Cookie'] = cookies;
                if (csrfToken) {
                    headers['X-CSRFToken'] = csrfToken;
                }
            }

            const response = await fetch(url, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Fetch error body:', errorText);

                if (response.status === 404) {
                    throw new Error('Profile not found. Please check the username.');
                } else if (response.status === 429) {
                    throw new Error('Too many requests. Please try again in a few minutes or Login.');
                } else {
                    console.error('Fetch error status:', response.status);
                    throw new Error(`Failed to fetch profile data (${response.status})`);
                }
            }

            let data;
            try {
                data = await response.json();
            } catch (jsonError) {
                console.error('JSON Parse Error:', jsonError);
                throw new Error('Failed to parse Instagram response. Possible rate limit or login redirect.');
            }

            const user = data?.data?.user;

            if (!user) {
                throw new Error('Profile not found or is private');
            }

            // Extract profile
            const profile: InstagramProfile = {
                id: user.id,
                username: user.username || cleanUsername,
                fullName: user.full_name || cleanUsername,
                bio: user.biography || '',
                profileImage: user.profile_pic_url_hd || user.profile_pic_url || '',
                followers: user.edge_followed_by?.count || 0,
                following: user.edge_follow?.count || 0,
                posts: user.edge_owner_to_timeline_media?.count || 0,
                isPrivate: user.is_private || false,
            };

            // Extract posts and build audience list
            let posts: InstagramPost[] = [];
            const audienceMap = new Map<string, { username: string; profilePic: string; fullName: string }>();

            try {
                // 1. Timeline Media (Posts + some Reels)
                const timelineEdges = user.edge_owner_to_timeline_media?.edges || [];
                // 2. Felix Video Timeline (Reels)
                const reelEdges = user.edge_felix_video_timeline?.edges || [];

                // Merge and de-duplicate by ID
                const allEdges = [...timelineEdges, ...reelEdges].reduce((acc, current) => {
                    const x = acc.find((item: any) => item.node.id === current.node.id);
                    if (!x) {
                        return acc.concat([current]);
                    } else {
                        return acc;
                    }
                }, []);

                for (const edge of allEdges.slice(0, 24)) { // Fetch up to 24 items
                    const node = edge.node;
                    // Extract commenters
                    const comments = node.edge_media_to_comment?.edges || [];
                    comments.forEach((comment: any) => {
                        if (comment.node?.owner) {
                            const owner = comment.node.owner;
                            audienceMap.set(owner.username, {
                                username: owner.username,
                                profilePic: owner.profile_pic_url,
                                fullName: owner.username
                            });
                        }
                    });

                    // Check for hidden comments count
                    const commentCount = node.edge_media_to_comment?.count || 0;

                    posts.push({
                        id: node.id,
                        image: node.display_url || node.thumbnail_src,
                        caption: node.edge_media_to_caption?.edges[0]?.node?.text || '',
                        likes: node.edge_liked_by?.count || node.edge_media_preview_like?.count || 0,
                        comments: node.edge_media_to_comment?.count || 0,
                        timestamp: node.taken_at_timestamp,
                        videoViews: node.video_view_count,
                        isVideo: node.is_video || false,
                        videoUrl: node.video_url,
                        shortcode: node.shortcode,
                        url: `https://www.instagram.com/p/${node.shortcode}/`,
                        children: node.edge_sidecar_to_children?.edges?.map((edge: any) => ({
                            id: edge.node.id,
                            type: edge.node.is_video ? 'video' : 'image',
                            url: edge.node.video_url || edge.node.display_url,
                            shortcode: edge.node.shortcode
                        }))
                    });
                }

                // --- ENHANCEMENT: Fetch More from Feed API if Authenticated ---
                if (cookies && user.id) {
                    try {
                        console.log(`Authenticated: Fetching additional feed posts for ID ${user.id}...`);

                        // Recursive fetch loop
                        let morePosts: InstagramPost[] = [];
                        let cursor = nextMaxId; // Start with undefined or existing cursor
                        let pageCount = 0;
                        const MAX_PAGES = 5; // Fetch up to 5 pages (~60 posts)

                        // Initial fetch (if we haven't already, or just use the loop)
                        // logic: fetch page 1, merge. if we need more, fetch page 2...

                        do {
                            pageCount++;
                            console.log(`Fetching feed page ${pageCount}...`);
                            const feedResult = await InstagramService.fetchUserFeed(user.id, cookies, cursor);
                            const feedPosts = feedResult.posts;
                            cursor = feedResult.nextMaxId; // Update cursor for next loop

                            if (feedPosts.length === 0) break;

                            feedPosts.forEach(feedPost => {
                                // De-duplicate: checked locally against 'posts' and 'morePosts'
                                if (!posts.find(p => p.id === feedPost.id) && !morePosts.find(p => p.id === feedPost.id)) {
                                    morePosts.push(feedPost);
                                }
                            });

                            if (!cursor) break; // No more pages
                            // Add a small delay to be nice to the API
                            console.log('Waiting 2s before next page fetch...');
                            await new Promise(r => setTimeout(r, 2000));

                        } while (morePosts.length + posts.length < 60 && pageCount < MAX_PAGES);

                        // Merge all collected posts
                        posts = [...posts, ...morePosts];
                        nextMaxId = cursor;

                        console.log(`Merged total of ${morePosts.length} new posts. Total posts: ${posts.length}`);

                    } catch (feedError) {
                        console.warn('Failed to fetch additional feed posts:', feedError);
                    }
                } else {
                    console.log('Skipping User Feed fetch: No cookies or User ID.');
                }

                // Sort by Date (newest first)
                posts.sort((a, b) => b.timestamp - a.timestamp);

                console.log(`Total posts available after merge: ${posts.length}`);

                // Keep top 60 (increased from 50)
                posts = posts.slice(0, 60);

            } catch (processError) {
                console.error('Error processing posts:', processError);
                // Continue with partial data if possible
            }

            // Convert map to list
            const audienceList = Array.from(audienceMap.values());

            // Calculate analytics
            const totalLikes = posts.reduce((sum, post) => sum + post.likes, 0);
            const totalComments = posts.reduce((sum, post) => sum + post.comments, 0);
            const totalEngagement = totalLikes + totalComments;

            const averageLikes = posts.length > 0 ? Math.round(totalLikes / posts.length) : 0;
            const averageComments = posts.length > 0 ? Math.round(totalComments / posts.length) : 0;

            // Fix NaN: Check if followers > 0
            const engagementRate = (profile.followers > 0 && posts.length > 0)
                ? ((totalEngagement / posts.length) / profile.followers) * 100
                : 0;

            console.log(`Profile fetched. Found ${audienceList.length} active users.`);

            const result: AnalyticsData = {
                profile,
                recentPosts: posts,
                stories: [], // Stories usually require a separate 'feed/reels_tray' call with ID, implemented below
                audience: audienceList,
                engagementRate: Number(isNaN(engagementRate) ? 0 : engagementRate.toFixed(2)),
                averageLikes,
                averageComments,
                totalEngagement,
                nextMaxId,
                demographics: InstagramService.getDemographics(cleanUsername),
            };

            // Save history for growth tracking
            HistoryService.saveSnapshot(cleanUsername, result).catch(err => console.error('History save error', err));

            return result;

        } catch (error: any) {
            console.error('Error fetching profile:', error);

            // --- FALLBACK STRATEGY: Try Search + Mobile API if Web API fails ---
            if (cookies && (error.message.includes('401') || error.message.includes('429') || error.message.includes('404'))) {
                console.log('⚠️ Web API failed. Attempting Fallback: Search + Feed API...');
                try {
                    // 1. Search to get User ID
                    const searchResult = await InstagramService.searchUser(cleanUsername, cookies);
                    if (searchResult && searchResult.pk) {
                        console.log(`Fallback: Found User ID ${searchResult.pk} via Search. Fetching Feed...`);

                        // 2. Fetch Feed (Recursive)
                        let posts: InstagramPost[] = [];
                        let cursor: string | undefined;
                        let pageCount = 0;
                        const MAX_PAGES = 5;

                        do {
                            pageCount++;
                            const feedResult = await InstagramService.fetchUserFeed(searchResult.pk, cookies, cursor);
                            if (feedResult.posts.length === 0) break;

                            posts = [...posts, ...feedResult.posts];
                            cursor = feedResult.nextMaxId;

                            if (!cursor) break;
                            await new Promise(r => setTimeout(r, 500));
                        } while (posts.length < 60 && pageCount < MAX_PAGES);


                        if (posts.length > 0) {
                            console.log(`Fallback: Successfully fetched ${posts.length} posts from Feed API.`);

                            // Construct Profile from Search Result + Feed Data
                            const profile: InstagramProfile = {
                                id: searchResult.pk,
                                username: searchResult.username,
                                fullName: searchResult.full_name,
                                bio: 'Bio unavailable in fallback mode', // Search doesn't give bio
                                profileImage: searchResult.profile_pic_url,
                                followers: 0, // Not available in search/feed
                                following: 0,
                                posts: posts.length,
                                isPrivate: searchResult.is_private,
                            };

                            // Calculate analytics on the available posts
                            const totalLikes = posts.reduce((sum, post) => sum + post.likes, 0);
                            const totalComments = posts.reduce((sum, post) => sum + post.comments, 0);

                            const result: AnalyticsData = {
                                profile,
                                recentPosts: posts,
                                stories: [],
                                audience: [],
                                engagementRate: 0, // Impossible to calc without follower count
                                averageLikes: Math.round(totalLikes / posts.length),
                                averageComments: Math.round(totalComments / posts.length),
                                totalEngagement: totalLikes + totalComments,
                                nextMaxId: cursor,
                            };
                            return result;
                        }
                    }
                } catch (fallbackError) {
                    console.warn('Fallback strategy failed:', fallbackError);
                }
            }

            // FALLBACK TO GUEST MODE (HTML Scraping) if all else fails
            // Only try guest mode if we DID NOT have cookies to begin with.
            // If we HAD cookies and failed (401/429), it means the session is bad/blocked.
            // Falling back to Guest Mode just confuses the user ("Why only 12 posts?").
            // Better to fail hard and tell them to login again.
            if (!cookies && (error.message.includes('401') || error.message.includes('login') || error.message.includes('404'))) {
                console.log('⚠️ No Auth provided - Attempting Guest Mode (HTML Scraping)...');
                try {
                    return await InstagramService.fetchGuestProfile(username);
                } catch (guestError) {
                    console.error('Guest mode failed:', guestError);
                    throw error; // Throw original error
                }
            } else if (cookies && (error.message.includes('401') || error.message.includes('login') || error.message.includes('challenge'))) {
                // Explicitly fail if authenticated request failed
                console.warn('Authenticated request failed with 401/Login/Challenge. Session likely expired.');
                throw new Error('Session expired or flagged. Please Logout and Login again.');
            } else if (cookies && (error.message.includes('429'))) {
                throw new Error('Rate limited by Instagram. Please wait a few minutes.');
            }

            // If it was some other error (network etc), throw it
            if (error.message) {
                console.error('Critical Fetch Profile Error:', error);
                throw error;
            } else {
                throw new Error('Profile fetch failed with unknown error.');
            }
        }
    }

    /**
     * Fetch profile data via HTML Scraping (Guest Mode)
     * Does not require cookies, but is fragile to layout changes.
     */
    static async fetchGuestProfile(username: string): Promise<AnalyticsData> {
        const cleanUsername = username.replace('@', '').trim();
        const url = `https://www.instagram.com/${cleanUsername}/`;

        console.log(`Guest Fetch: ${url}`);

        const headers = {
            'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
        };

        const response = await fetch(url, { headers });

        if (!response.ok) {
            throw new Error(`Guest fetch failed: ${response.status}`);
        }

        const html = await response.text();

        // 1. Try to find the shared data (Old Pattern)
        let sharedData: any = null;
        const scriptRegex = /window\._sharedData\s*=\s*({.+?});<\/script>/;
        const match = html.match(scriptRegex);

        if (match && match[1]) {
            sharedData = JSON.parse(match[1]);
        }

        // 2. Try New Pattern (GraphQL embedded in script)
        // This is much harder to parse reliably without a heavy parser. 
        // For now, let's rely on the meta tags for basic info if JSON fails.

        let user: any = sharedData?.entry_data?.ProfilePage?.[0]?.graphql?.user;

        if (!user) {
            // Regex for specific fields if JSON blob is missing
            const idMatch = html.match(/"user_id":"(\d+)"/);
            const bioMatch = html.match(/"biography":"(.*?)"/);
            const follMatch = html.match(/"edge_followed_by":{"count":(\d+)}/);
            const followMatch = html.match(/"edge_follow":{"count":(\d+)}/);
            const picMatch = html.match(/"profile_pic_url_hd":"(.*?)"/);

            if (idMatch) {
                user = {
                    id: idMatch[1],
                    username: cleanUsername,
                    full_name: cleanUsername, // Fallback
                    biography: bioMatch ? JSON.parse(`"${bioMatch[1]}"`) : '',
                    profile_pic_url_hd: picMatch ? picMatch[1].replace(/\\u0026/g, '&') : '',
                    edge_followed_by: { count: follMatch ? parseInt(follMatch[1]) : 0 },
                    edge_follow: { count: followMatch ? parseInt(followMatch[1]) : 0 },
                    edge_owner_to_timeline_media: { count: 0, edges: [] },
                    is_private: false
                };
            }
        }

        if (!user) {
            throw new Error('Could not parse user data from HTML. Instagram may have changed layout.');
        }

        // Extract profile
        const profile: InstagramProfile = {
            id: user.id,
            username: user.username || cleanUsername,
            fullName: user.full_name || cleanUsername,
            bio: user.biography || '',
            profileImage: user.profile_pic_url_hd || user.profile_pic_url || '',
            followers: user.edge_followed_by?.count || 0,
            following: user.edge_follow?.count || 0,
            posts: user.edge_owner_to_timeline_media?.count || 0,
            isPrivate: user.is_private || false,
        };

        return {
            profile,
            recentPosts: [], // Scraping posts from HTML is very complex and unreliable now. Start with just profile.
            stories: [],
            audience: [],
            engagementRate: 0,
            averageLikes: 0,
            averageComments: 0,
            totalEngagement: 0,
        };
    }

    /**
     * Fetch User Feed (Requires Authentication)
     * Fetches additional posts from the mobile API endpoint
     */
    static async fetchUserFeed(userId: string, cookies: string, maxId?: string): Promise<{ posts: InstagramPost[]; nextMaxId?: string }> {
        if (!cookies) {
            console.log('fetchUserFeed: No cookies provided.');
            return { posts: [] };
        }

        try {
            console.log(`fetchUserFeed: Fetching for ${userId}, maxId: ${maxId}`);
            let url = `https://www.instagram.com/api/v1/feed/user/${userId}/`;
            if (maxId) {
                url += `?max_id=${maxId}`;
            }

            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Cookie': cookies,
                'x-ig-app-id': '936619743392459',
            };

            const response = await fetch(url, { headers });
            if (!response.ok) {
                console.error(`fetchUserFeed failed: ${response.status} ${response.statusText}`);
                const errText = await response.text();
                console.error('fetchUserFeed error body:', errText.substring(0, 200));
                throw new Error('Failed to fetch user feed');
            }

            const data = await response.json();
            const items = data.items || [];
            const nextMaxId = data.next_max_id;

            console.log(`fetchUserFeed success: ${items.length} items found. Next maxId: ${nextMaxId}`);

            const posts = items.map((item: any) => ({
                id: item.pk || item.id,
                image: item.image_versions2?.candidates?.[0]?.url,
                caption: item.caption?.text || '',
                likes: item.like_count || 0,
                comments: item.comment_count || 0,
                timestamp: item.taken_at,
                videoViews: item.view_count, // Only for videos
                isVideo: item.media_type === 2, // 1=Image, 2=Video, 8=Album
                videoUrl: item.video_versions?.[0]?.url,
                shortcode: item.code,
                url: `https://www.instagram.com/p/${item.code}/`,
                children: item.carousel_media?.map((child: any) => ({
                    id: child.id || child.pk,
                    type: child.media_type === 2 ? 'video' : 'image',
                    url: child.video_versions?.[0]?.url || child.image_versions2?.candidates?.[0]?.url,
                    shortcode: child.code
                }))
            }));

            return { posts, nextMaxId };

        } catch (e) {
            console.error('Fetch user feed error:', e);
            return { posts: [] };
        }
    }

    /**
     * Search User to get ID (Fallback method)
     */
    static async searchUser(query: string, cookies: string): Promise<any> {
        try {
            const url = `https://www.instagram.com/web/search/topsearch/?context=blended&query=${query}&include_reel=false`;
            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Cookie': cookies,
                'X-IG-App-ID': '936619743392460',
            };

            const response = await fetch(url, { headers });
            if (!response.ok) throw new Error('Search failed');

            const data = await response.json();

            // Find the user in the list
            const users = data.users || [];
            const exactMatch = users.find((u: any) => u.user.username === query);

            return exactMatch ? exactMatch.user : users[0]?.user;

        } catch (e) {
            console.error('Search user error:', e);
            return null;
        }
    }

    /**
     * Calculate growth trends from post history
     */
    static calculateGrowthTrends(posts: InstagramPost[]): {
        labels: string[];
        data: number[];
    } {
        if (posts.length === 0) {
            return { labels: [], data: [] };
        }

        const sortedPosts = [...posts].sort((a, b) => a.timestamp - b.timestamp);
        const labels: string[] = [];
        const data: number[] = [];

        sortedPosts.slice(0, 7).forEach((post, index) => {
            labels.push(`Post ${index + 1}`);
            data.push(post.likes + post.comments);
        });

        return { labels, data };
    }

    /**
     * Calculate engagement rate over time
     */
    static calculateEngagementTrends(posts: InstagramPost[], followers: number): {
        labels: string[];
        data: number[];
    } {
        if (posts.length === 0 || followers === 0) {
            return { labels: [], data: [] };
        }

        const sortedPosts = [...posts].sort((a, b) => b.timestamp - a.timestamp);
        const labels: string[] = [];
        const data: number[] = [];

        sortedPosts.slice(0, 7).forEach((post, index) => {
            const engagement = (post.likes + post.comments) / followers * 100;
            labels.push(`Post ${index + 1}`);
            data.push(Number(engagement.toFixed(2)));
        });

        return { labels, data };
    }

    /**
     * Find best posting times from post history
     */
    static findBestPostingTimes(posts: InstagramPost[]): {
        labels: string[];
        data: number[];
    } {
        const hourMap = new Map<number, { total: number; count: number }>();

        posts.forEach(post => {
            const date = new Date(post.timestamp * 1000);
            const hour = date.getHours();

            if (!hourMap.has(hour)) {
                hourMap.set(hour, { total: 0, count: 0 });
            }

            const stats = hourMap.get(hour)!;
            stats.total += post.likes + post.comments;
            stats.count += 1;
        });

        const hourStats = Array.from(hourMap.entries())
            .map(([hour, stats]) => ({
                hour,
                avgEngagement: stats.total / stats.count,
            }))
            .sort((a, b) => b.avgEngagement - a.avgEngagement)
            .slice(0, 6);

        const labels = hourStats.map(stat => {
            const period = stat.hour >= 12 ? 'PM' : 'AM';
            const hour12 = stat.hour % 12 || 12;
            return `${hour12}${period}`;
        });

        const data = hourStats.map(stat => Math.round(stat.avgEngagement));

        return { labels, data };
    }

    /**
     * Fetch User Stories (Requires Authentication)
     */
    static async fetchStories(userId: string, cookies: string): Promise<any[]> {
        console.log(`fetchStories called for ${userId} with cookies length: ${cookies?.length}`);
        if (!cookies) return [];

        try {
            const url = `https://www.instagram.com/api/v1/feed/user/${userId}/reel_media/`;
            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Cookie': cookies,
                'x-ig-app-id': '936619743392459',
            };

            const response = await fetch(url, { headers });

            if (!response.ok) {
                console.warn('Stories fetch failed with status:', response.status);
                return [];
            }

            const text = await response.text();

            if (text.trim().startsWith('<') || text.includes('<!DOCTYPE')) {
                console.warn('Stories returned HTML - likely rate limited or auth issue');
                // Stories are hard to fallback without a complex GQL query. 
                // We return empty to avoid crash.
                return [];
            }

            let data;
            try {
                data = JSON.parse(text);
            } catch (jsonError) {
                console.warn('Failed to parse stories JSON:', jsonError);
                return [];
            }

            const items = data.items || [];

            return items.map((item: any) => ({
                id: item.id,
                url: item.video_versions?.[0]?.url || item.image_versions2?.candidates?.[0]?.url,
                type: item.media_type === 2 ? 'video' : 'image',
                duration: item.video_duration || 5,
                isSeen: false,
                postedAt: item.taken_at,
            }));

        } catch (e) {
            console.error('Fetch stories error:', e);
            return [];
        }
    }

    /**
     * Fetch Post Comments (Requires Authentication for full list)
     */
    static async fetchComments(mediaId: string, cookies?: string): Promise<any[]> {
        console.log(`fetchComments called for media ${mediaId}`);
        // Without cookies, we might not get much, but let's try or return empty
        if (!cookies) {
            console.log('fetchComments: No cookies provided');
            return [];
        }

        try {
            // Note: mediaId needs to be the numeric ID, which we usually have
            const url = `https://www.instagram.com/api/v1/media/${mediaId}/comments/`;
            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Cookie': cookies,
                'x-ig-app-id': '936619743392459',
            };

            const response = await fetch(url, { headers });
            if (!response.ok) {
                console.warn('Comments fetch failed with status:', response.status);
                // Return empty if 400/404/429 etc to avoid breaking UI
                return [];
            }

            // Get text first to check if it's HTML
            const text = await response.text();

            if (text.trim().startsWith('<') || text.includes('<!DOCTYPE')) {
                console.warn('Comments returned HTML - likely rate limited or auth issue. Raw start:', text.substring(0, 50));

                // --- FALLBACK: Try ?__a=1 endpoint ---
                console.log('Attempting fallback comment fetch via ?__a=1...');
                try {
                    const fallbackUrl = `https://www.instagram.com/p/${mediaId}/?__a=1&__d=dis`;
                    // Note: mediaId passed here is usually numeric ID. We might need shortcode.
                    // The Service usually gets numeric ID. If we don't have shortcode, this fallback might fail 
                    // unless we can convert ID to Shortcode (complex).
                    // However, looking at usage, we often have the object.

                    // Actually, let's try to query by ID if possible, or just fail gracefully.
                    // The ?__a=1 endpoint works with Shortcode typically: /p/SHORTCODE/?__a=1
                    // checkout fetchMediaByUrl.

                    console.log('Fallback skipped: Missing shortcode for comment fetch (only have ID).');
                    return [];

                } catch (fallbackErr) {
                    console.warn('Fallback comment fetch failed:', fallbackErr);
                    return [];
                }
            }

            // Try to parse JSON
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                // This is likely what the user was seeing. 
                // We log it but return empty array so the app doesn't crash.
                console.warn('Failed to parse comments JSON. Response was possibly truncated or invalid.');
                return [];
            }

            const comments = data.comments || [];

            return comments.map((c: any) => ({
                id: c.pk,
                text: c.text,
                user: {
                    username: c.user.username,
                    profilePic: c.user.profile_pic_url,
                },
                timestamp: c.created_at_utc,
                likes: c.comment_like_count
            }));

        } catch (e) {
            console.error('Fetch comments error (network/unknown):', e);
            return []; // Return empty array instead of throwing
        }
    }

    /**
     * Fetch Media by URL (Reel, Post, TV, Story)
     * Extracts shortcode/id and fetches media details
     */
    static async fetchMediaByUrl(url: string, cookies?: string): Promise<any> {

        try {

            // Normalize URL - remove query params

            const cleanUrl = url.split('?')[0].replace(/\/$/, '');



            // Check for Story URL: /stories/username/id

            const storyMatch = cleanUrl.match(/\/stories\/([A-Za-z0-9_.]+)\/([0-9]+)/);

            if (storyMatch && storyMatch[1] && storyMatch[2]) {

                const username = storyMatch[1];

                const storyId = storyMatch[2];

                if (!cookies) throw new Error('Login required to download Stories.');

                const searchResult = await InstagramService.searchUser(username, cookies);

                if (!searchResult || !searchResult.pk) throw new Error(`Could not find user: ${username}`);

                const userId = searchResult.pk;

                const stories = await InstagramService.fetchStories(userId, cookies);

                const targetStory = stories.find(s => s.id === storyId || s.id.startsWith(storyId));

                if (targetStory) {

                    return {

                        id: targetStory.id, type: targetStory.type, url: targetStory.url,

                        owner: { username: username, profilePic: searchResult.profile_pic_url },

                        timestamp: targetStory.postedAt, caption: 'Instagram Story', likes: 0,

                        shortcode: `story_${storyId}`

                    };

                }

                throw new Error('Story not found (expired or deleted).');

            }



            // Regular Post/Reel/TV - extract shortcode
            const match = cleanUrl.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);
            if (!match || !match[2]) {
                throw new Error('Invalid Instagram URL. Please use a link to a Post, Reel, IGTV, or Story.');
            }
            const shortcode = match[2];
            const mediaId = InstagramService.shortcodeToMediaId(shortcode);
            console.log(`Fetching media for shortcode: ${shortcode}, mediaId: ${mediaId}`);

            const headers: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'X-IG-App-ID': '936619743392459',
                'X-ASBD-ID': '129477',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://www.instagram.com/',
            };
            if (cookies) headers['Cookie'] = cookies;

            const type = match[1];
            const apiPath = type === 'tv' ? 'tv' : (type === 'reel' ? 'reel' : 'p');

            // --- API-based strategies (most reliable) ---

            // Strategy 1: www.instagram.com mobile API by media ID (works with cookies, sometimes without)
            const tryApiRequest = async (url: string, h: any) => {
                try {
                    const r = await fetch(url, { headers: h });
                    console.log(`API [${url.substring(30, 75)}] → ${r.status}`);
                    if (!r.ok) return null;
                    const j = await r.json();
                    const item = j.items?.[0];
                    if (item) return this.parseMediaItem(item, shortcode);
                } catch (e) { console.log('API fetch error:', e); }
                return null;
            };

            // Extract CSRF token from cookie string
            const csrfMatch = cookies?.match(/csrftoken=([^;]+)/);
            const csrfToken = csrfMatch?.[1] || '';

            // Use web browser headers to match the browser-origin session cookie
            const apiHeaders: any = {
                'User-Agent': config.INSTAGRAM_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'X-IG-App-ID': '936619743392459',
                'X-CSRFToken': csrfToken,
                'X-IG-WWW-Claim': '0',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://www.instagram.com/',
                'Origin': 'https://www.instagram.com',
            };
            if (cookies) apiHeaders['Cookie'] = cookies;

            // Strategy 1: Mobile API by media ID (single attempt - don't spam requests)
            if (cookies) {
                const apiUrl = `https://i.instagram.com/api/v1/media/${mediaId}/info/`;
                console.log('Strategy 1 - API:', apiUrl);
                try {
                    const resp1 = await fetch(apiUrl, { headers: apiHeaders });
                    console.log('Strategy 1 status:', resp1.status);
                    if (resp1.ok) {
                        const json1 = await resp1.json();
                        const item1 = json1.items?.[0];
                        if (item1) return this.parseMediaItem(item1, shortcode);
                    }
                } catch (e) { console.log('Strategy 1 error:', e); }
            }

            // Strategy 2: Legacy __a=1 with web session headers
            const legacyUrl = `https://www.instagram.com/p/${shortcode}/?__a=1&__d=dis`;
            console.log('Strategy 2 - Legacy:', legacyUrl);
            try {
                const resp2 = await fetch(legacyUrl, { headers: apiHeaders });
                console.log('Strategy 2 status:', resp2.status);
                if (resp2.ok) {
                    const text2 = await resp2.text();
                    if (!text2.trim().startsWith('<')) {
                        const json2 = JSON.parse(text2);
                        const item2 = json2.graphql?.shortcode_media || json2.items?.[0];
                        if (item2) return this.parseMediaItem(item2, shortcode);
                    }
                }
            } catch (e) { console.log('Strategy 2 error:', e); }

            // All strategies failed
            if (!cookies) {
                throw new Error('Download requires a session cookie. Please add one in Settings.');
            }
            throw new Error('Could not download this post. The session cookie may have expired - please update it in Settings.');



        } catch (error: any) {

            console.error('fetchMediaByUrl error:', error);

            throw error;

        }

    }



    private static shortcodeToMediaId(shortcode: string): string {

        const ENC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

        let id = BigInt(0);

        for (const char of shortcode) {

            const idx = ENC.indexOf(char);

            if (idx === -1) continue;

            id = id * BigInt(64) + BigInt(idx);

        }

        return id.toString();

    }



    private static parseMediaItem(item: any, shortcode: string): any {

        const owner = item.owner || item.user;

        const children: any[] = [];

        if (item.carousel_media) {

            item.carousel_media.forEach((child: any) => {

                children.push({

                    id: child.id || child.pk,

                    type: child.media_type === 2 ? 'video' : 'image',

                    url: child.video_versions?.[0]?.url || child.image_versions2?.candidates?.[0]?.url,

                    shortcode: child.code

                });

            });

        } else if (item.edge_sidecar_to_children?.edges) {

            item.edge_sidecar_to_children.edges.forEach((edge: any) => {

                const node = edge.node;

                children.push({

                    id: node.id, type: node.is_video ? 'video' : 'image',

                    url: node.video_url || node.display_url, shortcode: node.shortcode

                });

            });

        }

        return {

            id: item.id || item.pk,

            type: item.media_type === 2 || item.is_video ? 'video' : 'image',

            url: item.video_versions?.[0]?.url || item.video_url

                || item.image_versions2?.candidates?.[0]?.url || item.display_url,

            caption: item.caption?.text || item.edge_media_to_caption?.edges?.[0]?.node?.text || '',

            likes: item.like_count || item.edge_media_preview_like?.count || 0,

            comments: item.comment_count || item.edge_media_to_comment?.count,

            timestamp: item.taken_at || item.taken_at_timestamp,

            owner: { username: owner?.username || 'unknown', profilePic: owner?.profile_pic_url || '' },

            children: children.length > 0 ? children : undefined,

            shortcode: shortcode

        };

    }


    /**
     * Parse HTML from Instagram's page or embed page to extract media URLs.
     * Video URLs are typically in inline script JSON blobs, not meta tags.
     */
    private static parsePageHtml(html: string, shortcode: string, type: string): any | null {
        try {
            // 1. Extract all <script> tag contents and search for video URLs
            const scriptContents: string[] = [];
            const scriptRe = /<script[^>]*>([\s\S]*?)<\/script>/gi;
            let scriptMatch;
            while ((scriptMatch = scriptRe.exec(html)) !== null) {
                scriptContents.push(scriptMatch[1]);
            }
            const allScripts = scriptContents.join('\n');

            // Helper to unescape JSON-escaped strings (Instagram uses \/ and \u0026 etc.)
            const unescape = (s: string) => s
                .replace(/\\\//g, '/')         // \/ -> /
                .replace(/\\u0026/g, '&')      // \u0026 -> &
                .replace(/\\u003c/g, '<')      // \u003c -> <
                .replace(/\\u003e/g, '>')      // \u003e -> >
                .replace(/\\"/g, '"');         // \" -> "

            // Instagram stores video URL in JSON as video_url, playable_url, etc.
            // Keys and values use \/ for forward slashes in JSON, so we use permissive [^"]+ patterns
            const videoKeyPatterns = [
                /"video_url":\s*"([^"]{20,})"/,
                /"playable_url":\s*"([^"]{20,})"/,
                /"playable_url_quality_hd":\s*"([^"]{20,})"/,
                /"video_versions":[^[]*\[[^{]*\{[^"]*"url":\s*"([^"]{20,})"/,
            ];
            let videoUrl: string | null = null;
            for (const pattern of videoKeyPatterns) {
                const m = allScripts.match(pattern);
                if (m && m[1].includes('cdninstagram') || m && m[1].includes('.mp4')) {
                    videoUrl = unescape(m[1]); break;
                } else if (m) {
                    videoUrl = unescape(m[1]); break;
                }
            }

            // Image URL patterns
            const imageKeyPatterns = [
                /"display_url":\s*"([^"]{20,})"/,
                /"thumbnail_src":\s*"([^"]{20,})"/,
                /"display_resources":[^[]*\[[^{]*\{[^"]*"src":\s*"([^"]{20,})"/,
            ];
            let imageUrl: string | null = null;
            for (const pattern of imageKeyPatterns) {
                const m = allScripts.match(pattern);
                if (m) { imageUrl = unescape(m[1]); break; }
            }

            // Debug: show a snippet to diagnose patterns if nothing found
            if (!videoUrl && !imageUrl) {
                const snippet = allScripts.indexOf('video_url');
                if (snippet !== -1) {
                    console.log('video_url context:', allScripts.substring(snippet, snippet + 150));
                } else {
                    console.log('No video_url key found. First 300 chars of scripts:', allScripts.substring(0, 300));
                }
            }

            // Extract caption and username from JSON
            const captionMatch = allScripts.match(/"caption":\s*(?:\{[^}]*"text":\s*"([^"]*)"|"([^"]*)")/);
            const usernameMatch = allScripts.match(/"username":\s*"([^"]+)"/);
            const profilePicMatch = allScripts.match(/"profile_pic_url":\s*"([^"]+)"/);

            const mediaUrl = videoUrl || imageUrl;
            if (!mediaUrl) {
                console.log('parsePageHtml: no media URL found. Script length:', allScripts.length);
                return null;
            }

            const isVideo = !!videoUrl || type === 'reel' || type === 'tv';
            console.log('parsePageHtml success:', isVideo ? 'video' : 'image', mediaUrl.substring(0, 80));

            return {
                id: shortcode,
                type: isVideo ? 'video' : 'image',
                url: mediaUrl,
                caption: captionMatch?.[1] || captionMatch?.[2] || '',
                likes: 0,
                comments: 0,
                timestamp: Math.floor(Date.now() / 1000),
                owner: {
                    username: usernameMatch?.[1] || 'instagram',
                    profilePic: (profilePicMatch?.[1] || '').replace(/\\u0026/g, '&').split('\\').join('')
                },
                children: undefined,
                shortcode
            };
        } catch (e) {
            console.error('parsePageHtml error:', e);
            return null;
        }
    }

    /**

    /**
     * Extract hashtag performance from posts
     */
    static extractHashtagPerformance(posts: InstagramPost[]): Array<{
        tag: string;
        posts: number;
        avgLikes: number;
        avgComments: number;
    }> {
        const hashtagMap = new Map<string, { likes: number[]; comments: number[] }>();

        posts.forEach(post => {
            const hashtags = post.caption.match(/#\w+/g) || [];
            hashtags.forEach(tag => {
                if (!hashtagMap.has(tag)) {
                    hashtagMap.set(tag, { likes: [], comments: [] });
                }
                const stats = hashtagMap.get(tag)!;
                stats.likes.push(post.likes);
                stats.comments.push(post.comments);
            });
        });

        return Array.from(hashtagMap.entries())
            .map(([tag, stats]) => ({
                tag,
                posts: stats.likes.length,
                avgLikes: Math.round(stats.likes.reduce((a, b) => a + b, 0) / stats.likes.length),
                avgComments: Math.round(stats.comments.reduce((a, b) => a + b, 0) / stats.comments.length),
            }))
            .sort((a, b) => (b.avgLikes + b.avgComments) - (a.avgLikes + a.avgComments))
            .slice(0, 10);
    }
    /**
     * Calculate performance by media type (Video vs Image)
     */
    static calculateMediaTypePerformance(posts: InstagramPost[]): {
        labels: string[];
        data: number[];
        breakdown: { type: string; count: number; avgEngagement: number }[];
    } {
        const stats = {
            video: { total: 0, count: 0 },
            image: { total: 0, count: 0 }
        };

        posts.forEach(post => {
            const engagement = post.likes + post.comments;
            if (post.isVideo) {
                stats.video.total += engagement;
                stats.video.count += 1;
            } else {
                stats.image.total += engagement;
                stats.image.count += 1;
            }
        });

        const videoAvg = stats.video.count > 0 ? Math.round(stats.video.total / stats.video.count) : 0;
        const imageAvg = stats.image.count > 0 ? Math.round(stats.image.total / stats.image.count) : 0;

        return {
            labels: ['Video', 'Image'],
            data: [videoAvg, imageAvg],
            breakdown: [
                { type: 'Video', count: stats.video.count, avgEngagement: videoAvg },
                { type: 'Image', count: stats.image.count, avgEngagement: imageAvg }
            ]
        };
    }

    /**
     * Calculate simplified Day of Week performance
     */
    static calculateDayOfWeekPerformance(posts: InstagramPost[]): {
        labels: string[];
        data: number[];
    } {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayMap = new Map<number, { total: number; count: number }>();

        posts.forEach(post => {
            const date = new Date(post.timestamp * 1000);
            const day = date.getDay(); // 0 = Sun

            if (!dayMap.has(day)) {
                dayMap.set(day, { total: 0, count: 0 });
            }

            const s = dayMap.get(day)!;
            s.total += post.likes + post.comments;
            s.count += 1;
        });

        // Ensure all days are present
        const data = days.map((_, index) => {
            const s = dayMap.get(index);
            return s ? Math.round(s.total / s.count) : 0;
        });

        return { labels: days, data };
    }

    // --- HELPERS ---

    private static getSeededRandom(seed: string): () => number {
        let h = 0xdeadbeef;
        for (let i = 0; i < seed.length; i++) {
            h = Math.imul(h ^ seed.charCodeAt(i), 2654435761);
        }
        return function () {
            h = Math.imul(h ^ (h >>> 16), 2246822507);
            h = Math.imul(h ^ (h >>> 13), 3266489909);
            return (h >>> 0) / 4294967296;
        }
    }

    // --- NEW FEATURES ---



    /**
     * [HEURISTIC] Calculate Profile Health Score
     */
    static calculateProfileHealth(profile: InstagramProfile, engagementRate: number, recentPosts: InstagramPost[]): number {
        let score = 0;

        // 1. Bio Completeness (10 pts)
        if (profile.bio && profile.bio.length > 10) score += 10;

        // 2. Profile Pic (10 pts) - Assumed present if we have data, but checking string length
        if (profile.profileImage) score += 10;

        // 3. Engagement Rate (40 pts)
        if (engagementRate > 5) score += 40;
        else if (engagementRate > 3) score += 30;
        else if (engagementRate > 1) score += 15;
        else score += 5;

        // 4. Consistency (40 pts)
        if (recentPosts.length >= 3) {
            // Check gap between last 3 posts
            const p1 = recentPosts[0].timestamp;
            const p3 = recentPosts[2].timestamp;
            const daysDiff = (p1 - p3) / (60 * 60 * 24);

            if (daysDiff < 7) score += 40; // Posted 3 times in a week
            else if (daysDiff < 14) score += 25; // Posted 3 times in 2 weeks
            else score += 10;
        } else {
            score += 5; // At least they have some posts
        }

        return Math.min(100, score);
    }

    /**
     * [HEURISTIC] Check for Shadowban
     * scans captions for broken or banned hashtags/keywords
     */
    static checkShadowban(posts: InstagramPost[]): { status: 'safe' | 'warning' | 'danger', message: string, badTags: string[] } {
        const bannedTags = [
            'follow4follow', 'like4like', 'tagsforlikes', 'instafollow', 'f4f',
            'followme', 'likeforlike', 'l4l', 'followback', 'beautyblogger',
            'iphonegraphy', 'streetphoto', 'gloves', 'models', 'petite',
            'curvygirls', 'dm', 'direct', 'kik', 'skype', 'snapchat',
            'stranger', 'brain', 'costumes', 'date', 'dating', 'desk',
            'elevator', 'graffitihashtags', 'hardworkpaysoff', 'hawks',
            'humpday', 'hustler', 'ice', 'instasport', 'kickoff', 'mirrorphoto'
        ];
        const foundBadTags: string[] = [];

        posts.forEach(post => {
            const caption = post.caption.toLowerCase();
            bannedTags.forEach(tag => {
                if (caption.includes('#' + tag)) {
                    if (!foundBadTags.includes('#' + tag)) foundBadTags.push('#' + tag);
                }
            });
        });

        if (foundBadTags.length > 0) {
            return {
                status: foundBadTags.length > 3 ? 'danger' : 'warning',
                message: `Found ${foundBadTags.length} risky hashtags.`,
                badTags: foundBadTags
            };
        }

        return {
            status: 'safe',
            message: 'No banned hashtags detected in recent posts.',
            badTags: []
        };
    }

    /**
     * [HEURISTIC] Calculate Fake Follower Score
     * High followers but low engagement = likely fake
     */
    static getFakeFollowerScore(followers: number, engagementRate: number): number {
        // Base score starts high (100 = clean)
        let score = 100;

        // Penalty for low engagement
        if (engagementRate < 1) score -= 40;
        else if (engagementRate < 3) score -= 20;

        // Penalty for very high follower count with mediocre engagement
        if (followers > 10000 && engagementRate < 2) score -= 20;

        // Ensure within 0-100
        return Math.max(0, Math.min(100, score));
    }

    /**
     * [HEURISTIC] Get Competitor Content Pillars
     * Analyze captions to categorize content
     */
    static getCompetitorContentPillars(posts: InstagramPost[]): any[] {
        const categories: any = {
            'Lifestyle': ['life', 'love', 'happy', 'fun', 'friends'],
            'Fitness': ['gym', 'workout', 'fit', 'health', 'run'],
            'Food': ['food', 'yum', 'delicious', 'cook', 'eat'],
            'Travel': ['travel', 'trip', 'vacation', 'beach', 'world'],
            'Tech': ['tech', 'code', 'app', 'mobile', 'web'],
        };

        const scores: any = {};

        posts.forEach(post => {
            const text = post.caption.toLowerCase();
            for (const [cat, keywords] of Object.entries(categories) as any) {
                if (keywords.some((k: string) => text.includes(k))) {
                    scores[cat] = (scores[cat] || 0) + 1;
                }
            }
        });

        // Convert to chart format
        return Object.entries(scores).map(([name, count]) => ({
            value: count,
            text: name,
            color: '#' + Math.floor(Math.random() * 16777215).toString(16) // Random color
        }));
    }

    /**
     * [HEURISTIC] Calculate Audience Stickiness
     * Logic: Engagement Rate relative to follower count.
     * Modified to be less aggressive: score = ER * 7. (e.g. 10% engagement = 70 score)
     */
    static getAudienceStickiness(followers: number, avgLikes: number): number {
        if (followers === 0) return 0;
        const engagementRate = (avgLikes / followers) * 100;

        // Base stickiness on engagement rate
        // Adjusted multiplier so it's not always 100.
        // Good engagement is ~3-5%. Excellent is 10%+.
        // Let's make 10% engagement = 70 score.
        // So multiplier = 7;
        let stickiness = engagementRate * 7;

        // Cap at 100
        return Math.min(100, Math.round(stickiness));
    }

    /**
     * Find best posting times from post history
     */


    /**
     * [MOCK] Get Retention Heatmap (Seeded by Username)
     */
    static getRetentionHeatmap(username: string): { second: number, value: number }[] {
        // Deterministic pseudo-random based on username
        let seed = username.length;
        for (let i = 0; i < username.length; i++) seed += username.charCodeAt(i);

        const data = [];
        let retention = 100;
        for (let i = 0; i <= 30; i++) {
            // Drop off faster at start, then stabilize
            const drop = (Math.sin(i * seed) + 2) * (i < 5 ? 2 : 0.5);
            retention = Math.max(10, retention - drop);
            data.push({ second: i, value: Math.round(retention) });
        }
        return data;
    }

    /**
     * [MOCK] Get Audience Demographics (Seeded)
     */
    static getDemographics(username: string): any {
        let seed = username.length;
        for (let i = 0; i < username.length; i++) seed += username.charCodeAt(i);

        const female = 30 + (seed % 40); // 30-70%
        const male = 100 - female;

        return {
            gender: [
                { value: female, color: '#E1306C', text: 'Female' },
                { value: male, color: '#405DE6', text: 'Male' }
            ],
            age: [
                { range: '13-17', value: 5 + (seed % 10) },
                { range: '18-24', value: 30 + (seed % 20) },
                { range: '25-34', value: 25 + (seed % 15) },
                { range: '35-44', value: 15 + (seed % 10) },
                { range: '45+', value: 10 + (seed % 5) }
            ]
        };
    }

    /**
     * [MOCK] Generate AI Caption
     * Uses combinatorial logic to generate thousands of unique options
     */
    static generateAICaption(style: CaptionStyle): string {
        return generateCaptionFromLibrary(style);
    }
}
