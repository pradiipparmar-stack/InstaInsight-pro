import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, Image, Dimensions, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Ionicons } from '@expo/vector-icons';
import ImageViewing from 'react-native-image-viewing'; // Import ImageViewing
import { Header } from '../components/Header';
import { MetricCard } from '../components/MetricCard';
import { PostCard } from '../components/PostCard';
import { LineChart } from '../components/LineChart';
import { colors } from '../theme/colors';
import { globalStyles, spacing, typography, borderRadius } from '../theme/styles';
import { InstagramService } from '../services/instagramService';
import { DownloadService } from '../services/DownloadService';
import { HistoryService, GrowthStats } from '../services/HistoryService';
import { useAppContext } from '../context/AppContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { InstagramStory } from '../types';
// import { ActionButton } from '../components/ActionButton'; // If exists, else keep current
import { AdvancedAnalytics } from '../components/AdvancedAnalytics';
import { DoodleBackground } from '../components/DoodleBackground';
import { GlassCard } from '../components/GlassCard';
import { SectionInfoModal } from '../components/SectionInfoModal';

const { width, height } = Dimensions.get('window');

import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type DashboardNavigationProp = StackNavigationProp<RootStackParamList>;

export const DashboardScreen: React.FC = () => {
    const navigation = useNavigation<DashboardNavigationProp>();
    const {
        currentUsername,
        setCurrentUsername: setContextUsername,
        currentData,
        setCurrentData,
        savedProfiles,
        toggleSaveProfile
    } = useAppContext();

    const [username, setUsername] = useState(currentUsername);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [growthStats, setGrowthStats] = useState<GrowthStats | null>(null);
    const [showProfileModal, setShowProfileModal] = useState(false);

    const [pdfLoading, setPdfLoading] = useState(false);
    const [infoModal, setInfoModal] = useState({ visible: false, title: '', description: '' });

    const showInfo = (title: string, description: string) => {
        setInfoModal({ visible: true, title, description });
    };

    const route = useRoute<any>(); // Add useRoute

    // Update local state if context changes or route params passed
    useEffect(() => {
        if (route.params?.username) {
            setUsername(route.params.username);
            setContextUsername(route.params.username);
            // Trigger analyze after a short delay to ensure state and navigation settle
            setTimeout(() => {
                handleAnalyze(route.params.username);
            }, 100);
            // Clear params to prevent re-triggering? (Not easily possible with simple route params, but the dependency array helps)
        } else if (currentUsername) {
            setUsername(currentUsername);
        }
    }, [route.params?.username, currentUsername]);

    // Fetch growth stats when data changes
    useEffect(() => {
        const fetchGrowth = async () => {
            if (currentData && currentUsername) {
                const stats = await HistoryService.getGrowthStats(currentUsername, currentData);
                setGrowthStats(stats);
            }
        };
        fetchGrowth();
    }, [currentData, currentUsername]);

    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const { sessionCookies, theme } = useAppContext(); // Get cookies and theme

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const bgStyle = { backgroundColor: bgColor };
    const textStyle = { color: textColor };
    const subTextStyle = { color: subTextColor };
    const cardStyle = {
        backgroundColor: cardColor,
        borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : '#eee'),
        borderWidth: isGlass ? 1 : 1
    };
    const inputStyle = {
        backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#222' : '#fff'),
        color: textColor,
        borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : '#eee')
    };

    useEffect(() => {
        loadRecentSearches();
    }, []);

    const loadRecentSearches = async () => {
        try {
            const saved = await AsyncStorage.getItem('recent_searches');
            if (saved) setRecentSearches(JSON.parse(saved));
        } catch (e) { console.error(e); }
    };

    const saveRecentSearch = async (user: string) => {
        try {
            const updated = [user, ...recentSearches.filter(u => u !== user)].slice(0, 5);
            setRecentSearches(updated);
            await AsyncStorage.setItem('recent_searches', JSON.stringify(updated));
        } catch (e) { console.error(e); }
    };

    const handleAnalyze = async (arg?: string | any) => {
        // If arg is a string (direct call), use it. Otherwise use state username.
        const userToAnalyze = (typeof arg === 'string' && arg) ? arg : username;

        if (!userToAnalyze.trim()) {
            Alert.alert('Error', 'Please enter a username');
            return;
        }

        setLoading(true);
        setError(null);
        setGrowthStats(null);

        try {
            const data = await InstagramService.fetchProfile(userToAnalyze, sessionCookies); // Pass cookies
            setCurrentData(data);
            setContextUsername(userToAnalyze);
            saveRecentSearch(userToAnalyze); // Save search

            // If logged in and we have a nextMaxId, automatically load more posts
            if (sessionCookies && data.nextMaxId && data.profile.id) {
                console.log('Auto-loading more posts for logged-in user...');

                // Load 2-3 more batches to get ~50+ posts total
                let currentMaxId: string | undefined = data.nextMaxId;
                let allPosts = [...data.recentPosts];

                for (let i = 0; i < 3 && currentMaxId; i++) {
                    try {
                        const result = await InstagramService.fetchUserFeed(data.profile.id, sessionCookies, currentMaxId);

                        if (result.posts.length > 0) {
                            // Add new posts, avoiding duplicates
                            result.posts.forEach(post => {
                                if (!allPosts.find(p => p.id === post.id)) {
                                    allPosts.push(post);
                                }
                            });

                            currentMaxId = result.nextMaxId;
                            console.log(`Loaded batch ${i + 1}, total posts: ${allPosts.length}`);
                        } else {
                            break; // No more posts
                        }
                    } catch (err) {
                        console.error(`Error loading batch ${i + 1}:`, err);
                        break;
                    }
                }

                // Update with all loaded posts
                setCurrentData({
                    ...data,
                    recentPosts: allPosts,
                    nextMaxId: currentMaxId || undefined
                });

                console.log(`Finished auto-loading. Total posts: ${allPosts.length}`);
            }

            // Try to fetch history immediately after
            const stats = await HistoryService.getGrowthStats(userToAnalyze, data);
            setGrowthStats(stats);

        } catch (err: any) {
            let errorMessage = err.message || 'Failed to fetch profile';

            // Attempt to extract cleaner message from JSON response if present
            // e.g. "Failed ... : {"message": "useragent mismatch"}" -> "useragent mismatch"
            if (errorMessage.includes('{')) {
                try {
                    const jsonMatch = errorMessage.match(/\{.*\}/);
                    if (jsonMatch) {
                        const parsed = JSON.parse(jsonMatch[0]);
                        if (parsed.message) {
                            errorMessage = parsed.message;
                        } else if (parsed.error_message) {
                            errorMessage = parsed.error_message;
                        }
                    }
                } catch (e) {
                    // Start looking for "message" key specifically if regex failed or simple parse failed
                }
            }

            setError(errorMessage);
            Alert.alert('Error', errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleProfilePicPress = async () => {
        if (!currentData) return;

        Alert.alert(
            'Profile Options',
            'Choose an action',
            [
                {
                    text: 'View Profile Picture',
                    onPress: () => setShowProfileModal(true),
                },
                {
                    text: 'Download Profile Picture',
                    onPress: () => {
                        if (currentData.profile.profileImage) {
                            DownloadService.downloadMedia(currentData.profile.profileImage, 'image', `profile_${currentData.profile.username}`);
                        }
                    }
                },
                {
                    text: 'View Story',
                    onPress: async () => {
                        if (currentData.stories && currentData.stories.length > 0) {
                            navigation.navigate('StoryViewer' as any, { stories: currentData.stories });
                        } else {
                            // Check if we can fetch them now (if logged in)
                            if (sessionCookies && currentData.profile.id) {
                                try {
                                    const stories = await InstagramService.fetchStories(currentData.profile.id, sessionCookies);
                                    if (stories.length > 0) {
                                        navigation.navigate('StoryViewer' as any, { stories });
                                    } else {
                                        Alert.alert('No Stories', 'This user has no active stories.');
                                    }
                                } catch (e) {
                                    Alert.alert('Error', 'Failed to fetch stories');
                                }
                            } else {
                                Alert.alert('Login Required', 'You need to be logged in to view stories if they are not already loaded.');
                            }
                        }
                    }
                },
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
            ]
        );
    };


    const getFollowerGrowthData = () => {
        if (!currentData) return { labels: [], data: [] };
        // Use engagement trends for the chart
        return InstagramService.calculateEngagementTrends(currentData.recentPosts, currentData.profile.followers);
    };

    // const [pdfLoading, setPdfLoading] = useState(false);

    const handleDirectShare = async () => {
        if (!currentData) {
            Alert.alert('No Data', 'Please analyze a profile first.');
            return;
        }

        setPdfLoading(true);
        try {
            // Dynamic import
            const { generatePDFUri } = require('../utils/pdfGenerator');
            const { shareAsync } = require('expo-sharing');

            const uri = await generatePDFUri(currentData);

            // Stop loading BEFORE opening share sheet
            setPdfLoading(false);

            await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
        } catch (e) {
            setPdfLoading(false); // Ensure loader stops on error
            Alert.alert('Error', 'Failed to generate PDF');
            console.error(e);
        }
    };

    return (
        <View style={[globalStyles.safeArea, bgStyle]}>
            {isGlass && <DoodleBackground />}
            <ScrollView
                style={[globalStyles.container, { backgroundColor: 'transparent' }]}
                contentContainerStyle={{ paddingBottom: 120 }}
            >
                {/* Custom Header with Share Button */}
                <Header
                    title="Dashboard"
                    subtitle="Analyze with InstaSpot"
                    rightAction={currentData && (
                        <TouchableOpacity
                            onPress={handleDirectShare}
                            disabled={pdfLoading}
                            style={{ padding: 8, backgroundColor: isGlass ? colors.glassCard : colors.cardBackground, borderRadius: 20 }}
                        >
                            {pdfLoading ? (
                                <ActivityIndicator size="small" color={colors.primary} />
                            ) : (
                                <Ionicons name="share-social-outline" size={24} color={colors.primary} />
                            )}
                        </TouchableOpacity>
                    )}
                />

                {/* Search Bar */}
                <GlassCard style={styles.searchContainer as any}>
                    <View style={[styles.inputWrapper, { backgroundColor: inputStyle.backgroundColor, borderColor: inputStyle.borderColor }]}>
                        <View style={styles.searchIcon}>
                            <Ionicons name="search" size={20} color={subTextStyle.color} />
                        </View>
                        <TextInput
                            style={[styles.input, { color: textStyle.color }]}
                            placeholder="Enter username (e.g. cristiano)"
                            placeholderTextColor={subTextStyle.color}
                            value={username}
                            onChangeText={setUsername}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>
                    <TouchableOpacity
                        style={[styles.analyzeButton, loading && styles.analyzeButtonDisabled]}
                        onPress={handleAnalyze}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="white" size="small" />
                        ) : (
                            <Text style={styles.analyzeButtonText}>Analyze</Text>
                        )}
                    </TouchableOpacity>
                </GlassCard>

                <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
                    <Text style={{ color: subTextStyle.color, marginBottom: 10, fontWeight: '600' }}>Quick Actions</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ paddingRight: 16, gap: 10 }}
                    >
                        <TouchableOpacity
                            onPress={() => navigation.navigate('Comparison')}
                        >
                            <GlassCard style={[styles.actionButton, {}] as any}>
                                <Ionicons name="git-compare-outline" size={20} color={colors.primary} />
                                <Text style={[styles.actionText, textStyle]}>Compare</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Downloader' as any)}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="download-outline" size={20} color={colors.success} />
                                <Text style={[styles.actionText, textStyle]}>Download</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Professional')}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="briefcase-outline" size={20} color="#E1306C" />
                                <Text style={[styles.actionText, textStyle]}>Pro Dash</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Competitive')}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="trophy-outline" size={20} color="#FFC107" />
                                <Text style={[styles.actionText, textStyle]}>Competitors</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Futuristic')}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="rocket-outline" size={20} color="#6C63FF" />
                                <Text style={[styles.actionText, textStyle]}>Futuristic</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('History' as any)}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="time-outline" size={20} color={colors.text} />
                                <Text style={[styles.actionText, textStyle]}>History</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('SavedProfiles' as any)}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="bookmark-outline" size={20} color={colors.secondary} />
                                <Text style={[styles.actionText, textStyle]}>Saved</Text>
                            </GlassCard>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Chatbot' as any)}
                        >
                            <GlassCard style={[styles.actionButton] as any}>
                                <Ionicons name="chatbubbles-outline" size={20} color="#10B981" />
                                <Text style={[styles.actionText, textStyle]}>AI Chat</Text>
                            </GlassCard>
                        </TouchableOpacity>
                    </ScrollView>
                </View>

                {/* Profile Info Section */}
                {currentData && (
                    <GlassCard style={styles.profileContainer as any}>
                        <TouchableOpacity
                            onPress={handleProfilePicPress}
                            style={[
                                styles.avatarContainer,
                                // Simplified logic: if we suspect stories (e.g. logged in), show ring color
                                { borderColor: sessionCookies ? '#E1306C' : (isDark ? '#333' : colors.border) }
                            ]}
                        >
                            <Image
                                source={{ uri: currentData.profile.profileImage }}
                                style={styles.profileAvatar}
                            />
                            {sessionCookies && (
                                <View style={styles.storyBadge}>
                                    <Ionicons name="add" size={12} color="white" />
                                </View>
                            )}
                        </TouchableOpacity>

                        <View style={styles.profileInfo}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Text style={[styles.fullName, textStyle]}>{currentData.profile.fullName}</Text>
                                <TouchableOpacity onPress={() => toggleSaveProfile({
                                    username: currentData.profile.username,
                                    fullName: currentData.profile.fullName,
                                    profilePic: currentData.profile.profileImage
                                })}>
                                    <Ionicons
                                        name={savedProfiles.some(p => p.username === currentData.profile.username) ? "star" : "star-outline"}
                                        size={24}
                                        color={colors.secondary}
                                    />
                                </TouchableOpacity>
                            </View>
                            <Text style={[styles.username, subTextStyle]}>@{currentData.profile.username}</Text>
                            {currentData.profile.bio ? (
                                <Text style={[styles.bio, textStyle]} numberOfLines={3}>{currentData.profile.bio}</Text>
                            ) : null}
                        </View>
                    </GlassCard>
                )}

                {/* Saved Profiles */}
                {savedProfiles.length > 0 && !currentData && (
                    <View style={styles.recentContainer}>
                        <Text style={styles.sectionTitle}>Saved Profiles</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {savedProfiles.map(user => (
                                <TouchableOpacity
                                    key={user.username}
                                    style={[styles.recentChip, { borderColor: colors.secondary }]}
                                    onPress={() => {
                                        setUsername(user.username);
                                        handleAnalyze(); // Auto-analyze for saved
                                    }}
                                >
                                    <Image source={{ uri: user.profilePic }} style={{ width: 20, height: 20, borderRadius: 10, marginRight: 8 }} />
                                    <Text style={styles.recentText}>{user.username}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                )}

                {/* Recent Searches (Only show if NO data loaded) */}
                {recentSearches.length > 0 && !currentData && (
                    <View style={styles.recentContainer}>
                        <Text style={styles.sectionTitle}>Recent Searches</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {recentSearches.map(user => (
                                <TouchableOpacity
                                    key={user}
                                    style={styles.recentChip}
                                    onPress={() => {
                                        setUsername(user);
                                    }}
                                >
                                    <Text style={styles.recentText}>{user}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                )}


                {/* Note */}
                <Text style={styles.note}>
                    💡 Fetches data directly from Instagram (may be rate-limited)
                </Text>

                {/* Growth Stats Banner */}
                {growthStats && (
                    <TouchableOpacity onPress={() => navigation.navigate('History' as any)}>
                        <GlassCard style={styles.growthCard as any}>
                            <View style={styles.growthHeader}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <Text style={[styles.growthTitle, textStyle]}>
                                        <Ionicons name="trending-up" size={16} color={colors.primary} /> Growth (Last {growthStats.daysTracked} days)
                                    </Text>
                                    <TouchableOpacity onPress={() => showInfo('Growth Analysis', 'This section tracks your account growth over the last 30 days.\n\n• Followers Gained: The net increase in your follower count.\n• Engagement Change: How much your average engagement rate has improved or declined compared to the previous period.')}>
                                        <Ionicons name="information-circle-outline" size={16} color={subTextStyle.color} />
                                    </TouchableOpacity>
                                </View>
                                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                            </View>
                            <View style={styles.growthRow}>
                                <View style={styles.growthItem}>
                                    <Text style={[
                                        styles.growthValue,
                                        { color: growthStats.followersGained >= 0 ? colors.success : colors.error }
                                    ]}>
                                        {growthStats.followersGained > 0 ? '+' : ''}{growthStats.followersGained}
                                    </Text>
                                    <Text style={styles.growthLabel}>Followers</Text>
                                </View>
                                <View style={styles.growthItem}>
                                    <Text style={[
                                        styles.growthValue,
                                        { color: growthStats.engagementChange >= 0 ? colors.success : colors.error }
                                    ]}>
                                        {growthStats.engagementChange > 0 ? '+' : ''}{growthStats.engagementChange}%
                                    </Text>
                                    <Text style={styles.growthLabel}>Engagement</Text>
                                </View>
                            </View>
                        </GlassCard>
                    </TouchableOpacity>
                )}

                {/* Show metrics if data is loaded */}
                {currentData && (
                    <>
                        <View style={[styles.sectionHeader, { marginTop: 20, marginBottom: 10 }]}>
                            <Text style={styles.sectionTitle}>Overview</Text>
                            <TouchableOpacity onPress={() => showInfo('Account Overview', 'Key performance metrics for your profile.\n\n• Engagement Rate: Calculated as (Avg Likes + Avg Comments) / Followers. This is the gold standard for measuring audience interest.\n• Avg Likes/Comments: The average number of interactions per post based on your recent activity.')}>
                                <Ionicons name="information-circle-outline" size={20} color={subTextStyle.color} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.metricsGrid}>
                            <MetricCard
                                label="Followers"
                                value={currentData.profile.followers.toLocaleString()}
                                icon="account-group"
                                change={growthStats?.followersGained}
                            />
                            <MetricCard
                                label="Engagement"
                                value={`${currentData.engagementRate}%`}
                                icon="chart-timeline-variant"
                                change={growthStats?.engagementChange}
                            />
                            <MetricCard
                                label="Avg Likes"
                                value={currentData.averageLikes.toLocaleString()}
                                icon="heart"
                            />
                            <MetricCard
                                label="Avg Comments"
                                value={currentData.averageComments.toLocaleString()}
                                icon="comment-multiple"
                            />
                        </View>

                        {/* Recent Posts Section */}
                        {currentData.recentPosts.length > 0 && (
                            <View style={styles.postsContainer}>
                                <View style={styles.sectionHeader}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={styles.sectionTitle}>Recent Posts ({currentData.recentPosts.length})</Text>
                                        <TouchableOpacity onPress={() => showInfo('Recent Posts', 'The latest posts fetched from your profile. \n\nWe analyze these posts to determine your engagement trends, best posting times, and content performance. Tap "View All" to see detailed stats for every single post.')}>
                                            <Ionicons name="information-circle-outline" size={20} color={subTextStyle.color} />
                                        </TouchableOpacity>
                                    </View>
                                    <TouchableOpacity onPress={() => navigation.navigate('PostsGrid' as any, {
                                        posts: currentData.recentPosts,
                                        title: `@${currentData.profile.username} - All Posts`,
                                        username: currentData.profile.username
                                    })}>
                                        <Text style={styles.viewAllText}>View All</Text>
                                    </TouchableOpacity>
                                </View>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{ paddingHorizontal: spacing.sm }}
                                >
                                    {currentData.recentPosts.map((post) => (
                                        <PostCard key={post.id} post={post} />
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        {/* NEW: Advanced Analytics Sections */}
                        <AdvancedAnalytics
                            data={currentData}
                            theme={theme}
                            onShowInfo={showInfo}
                        />

                        {getFollowerGrowthData().data.length > 0 && (
                            <LineChart
                                title="Engagement Trend"
                                data={getFollowerGrowthData()}
                                suffix="%"
                                onInfoPress={() => showInfo('Engagement Trend', 'This chart visualizes how your engagement rate has fluctuated over your last few posts.\n\nPeaks indicate high-performing content, while dips may suggest posts that didn\'t resonate as well with your audience. Use this to identify what works best.')}
                            />
                        )}
                    </>
                )}

                {!currentData && !loading && !error && (
                    <View style={styles.placeholderContainer}>
                        <Ionicons name="stats-chart" size={64} color={colors.border} />
                        <Text style={styles.placeholderText}>Enter a username to see analytics</Text>
                    </View>
                )}

                {/* Padding at bottom */}
                <View style={{ height: spacing.xl }} />
            </ScrollView>

            {/* Profile Picture Viewer with Zoom */}
            <ImageViewing
                images={currentData?.profile?.profileImage ? [{ uri: currentData.profile.profileImage }] : []}
                imageIndex={0}
                visible={showProfileModal}
                onRequestClose={() => setShowProfileModal(false)}
                doubleTapToZoomEnabled={true}
                swipeToCloseEnabled={false}
                HeaderComponent={({ imageIndex }) => {
                    const insets = useSafeAreaInsets();
                    return (
                        <View style={{ alignItems: 'flex-end', padding: 16, marginTop: insets.top }}>
                            <TouchableOpacity onPress={() => setShowProfileModal(false)} style={{ padding: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20 }}>
                                <Ionicons name="close" size={24} color="white" />
                            </TouchableOpacity>
                        </View>
                    );
                }}
            />

            <SectionInfoModal
                visible={infoModal.visible}
                title={infoModal.title}
                description={infoModal.description}
                onClose={() => setInfoModal(prev => ({ ...prev, visible: false }))}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    searchContainer: {
        flexDirection: 'row',
        //padding: spacing.md,
        marginBottom: spacing.lg,
        gap: spacing.sm,
        margin: spacing.md
    },
    inputWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.cardBackground,
        borderRadius: borderRadius.md,
        paddingHorizontal: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    searchIcon: {
        marginRight: spacing.xs,
    },
    input: {
        flex: 1,
        paddingVertical: spacing.sm,
        color: colors.text,
        fontSize: 16,
    },
    analyzeButton: {
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.lg,
        justifyContent: 'center',
        borderRadius: borderRadius.md,
    },
    analyzeButtonDisabled: {
        opacity: 0.7,
    },
    analyzeButtonText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 16,
    },
    note: {
        textAlign: 'center',
        color: colors.textSecondary,
        fontSize: 12,
        marginBottom: spacing.md,
    },
    metricsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: spacing.sm,
        gap: spacing.sm,
        justifyContent: 'space-between',
        marginBottom: spacing.lg,
    },
    placeholderContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl * 2,
    },
    placeholderText: {
        marginTop: spacing.md,
        color: colors.textSecondary,
        fontSize: 16,
    },
    growthCard: {
        marginHorizontal: spacing.md,
        marginBottom: spacing.lg,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
    },
    growthHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    growthTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
    },
    growthRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    growthItem: {
        alignItems: 'center',
    },
    growthValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    growthLabel: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    recentContainer: {
        paddingHorizontal: spacing.md,
        marginBottom: spacing.lg,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
        marginBottom: spacing.sm,
    },
    recentChip: {
        backgroundColor: colors.cardBackground,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.round,
        marginRight: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
    },
    recentText: {
        color: colors.text,
        fontSize: 14,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        marginBottom: spacing.sm,
    },
    viewAllText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '600',
    },
    postsContainer: {
        marginBottom: spacing.lg,
    },
    profileContainer: {
        flexDirection: 'row',
        padding: spacing.md,
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    avatarContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        padding: 3,
        borderColor: colors.border,
        marginRight: spacing.md,
    },
    profileAvatar: {
        width: '100%',
        height: '100%',
        borderRadius: 40,
    },
    storyBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colors.primary,
        borderRadius: 10,
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    profileInfo: {
        flex: 1,
    },
    fullName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
    },
    username: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 4,
    },
    bio: {
        fontSize: 14,
        color: colors.text,
        lineHeight: 18,
    },
    actionButton: {
        //flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
        // borderRadius: 8,
        //borderWidth: 1,
        gap: 8,
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
    },
});
