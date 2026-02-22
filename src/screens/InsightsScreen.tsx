import React, { useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import { DoodleBackground } from '../components/DoodleBackground';
import { GlassCard } from '../components/GlassCard';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../components/Header';
import { PostCard } from '../components/PostCard';
import { BarChart } from '../components/BarChart';
import { colors } from '../theme/colors';
import { globalStyles, spacing, typography, borderRadius } from '../theme/styles';
import { formatNumber } from '../utils/formatters';

import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService';

export const InsightsScreen: React.FC = () => {
    const { currentData, theme } = useAppContext();
    const scrollY = useRef(new Animated.Value(0)).current;

    // Derived state
    const bestTimes = currentData ? InstagramService.findBestPostingTimes(currentData.recentPosts) : { labels: [], data: [] };
    const bestHashtags = currentData ? InstagramService.extractHashtagPerformance(currentData.recentPosts) : [];
    const topPosts = currentData ? [...currentData.recentPosts].sort((a, b) => (b.likes + b.comments) - (a.likes + a.comments)).slice(0, 3) : [];

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const bgStyle = { backgroundColor: bgColor };
    const textStyle = { color: textColor };
    const cardStyle = { backgroundColor: cardColor };

    if (!currentData) {
        return (
            <View style={[globalStyles.safeArea, bgStyle]}>
                {isGlass && <DoodleBackground />}
                <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                    <Header title="Insights" subtitle="Performance & Recommendations" />
                    <View style={styles.placeholderContainer}>
                        <Text style={[styles.placeholderText, textStyle]}>Search for a user to see insights</Text>
                    </View>
                </View>
            </View>

        );
    }

    return (
        <View style={[globalStyles.safeArea, bgStyle]}>
            {isGlass && <DoodleBackground />}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                <Header title="Insights" subtitle="Performance & Recommendations" scrollY={scrollY} />

                <Animated.ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                >
                    {/* Check if we have enough data */}
                    {topPosts.length > 0 ? (
                        <>
                            {/* Best Posting Times */}
                            <GlassCard style={{ marginBottom: spacing.md } as any}>
                                <BarChart
                                    title="Optimal Posting Times"
                                    data={bestTimes}
                                    suffix="%"
                                />
                            </GlassCard>

                            {/* Top Performing Posts */}
                            <View style={styles.section}>
                                <Text style={[styles.sectionTitle, textStyle]}>Top Performing Posts</Text>
                                {topPosts.map((post) => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </View>

                            {/* Top Hashtags */}
                            <View style={styles.section}>
                                <Text style={[styles.sectionTitle, textStyle]}>Best Performing Hashtags</Text>
                                {bestHashtags.length > 0 ? (
                                    bestHashtags.map((hashtag, index) => (
                                        <GlassCard key={index} style={styles.hashtagCard as any}>
                                            <View style={styles.hashtagHeader}>
                                                <Text style={styles.hashtagText}>{hashtag.tag}</Text>
                                                <Text style={[styles.hashtagPosts, { color: subTextColor }]}>{hashtag.posts} posts</Text>
                                            </View>
                                            <View style={styles.hashtagStats}>
                                                <View style={styles.hashtagStat}>
                                                    <Text style={[styles.hashtagStatLabel, { color: subTextColor }]}>Avg Likes</Text>

                                                    <Text style={[styles.hashtagStatValue, textStyle]}>
                                                        {formatNumber(hashtag.avgLikes)}
                                                    </Text>
                                                </View>
                                                <View style={styles.hashtagStat}>
                                                    <Text style={[styles.hashtagStatLabel, { color: subTextColor }]}>Avg Comments</Text>

                                                    <Text style={[styles.hashtagStatValue, textStyle]}>
                                                        {formatNumber(hashtag.avgComments)}
                                                    </Text>
                                                </View>
                                            </View>
                                        </GlassCard>
                                    ))
                                ) : (
                                    <Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>No hashtags found in recent posts.</Text>
                                )}
                            </View>

                            {/* Recommendations */}
                            <GlassCard style={[styles.recommendationCard, { borderLeftWidth: 4, borderLeftColor: colors.info }] as any}>
                                <Text style={[styles.recommendationTitle, textStyle]}>💡 Recommendations</Text>
                                <Text style={[styles.recommendationText, textStyle]}>
                                    • Post around {bestTimes.labels[0]} for maximum engagement{'\n'}
                                    {bestHashtags.length > 0 && `• Use ${bestHashtags[0].tag} hashtag more frequently\n`}
                                    • Focus on {topPosts[0]?.isVideo ? 'Reels' : 'Image'} content for better reach
                                </Text>
                            </GlassCard>
                        </>
                    ) : (
                        <View style={styles.centerContent}>
                            <Text style={{ color: colors.textSecondary, marginTop: spacing.xl, textAlign: 'center' }}>
                                Not enough data to generate insights.
                            </Text>
                        </View>
                    )}

                    {/* Recommendations */}
                    {/* <GlassCard style={[styles.recommendationCard, { borderLeftWidth: 4, borderLeftColor: colors.info }] as any}>
                        <Text style={[styles.recommendationTitle, textStyle]}>💡 Recommendations</Text>
                        <Text style={[styles.recommendationText, textStyle]}>
                            • Post around {bestTimes.labels[0]} for maximum engagement{'\n'}
                            {bestHashtags.length > 0 && `• Use ${bestHashtags[0].tag} hashtag more frequently\n`}
                            • Focus on {topPosts[0]?.isVideo ? 'Reels' : 'Image'} content for better reach
                        </Text>
                    </GlassCard> */}
                </Animated.ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.md,
        paddingBottom: 100,
    },
    section: {
        marginBottom: spacing.md,
    },
    sectionTitle: {
        ...typography.h3,
        marginBottom: spacing.md,
    },
    hashtagCard: {
        marginBottom: spacing.sm,
    },
    hashtagHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    hashtagText: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.primary,
    },
    hashtagPosts: {
        ...typography.bodySmall,
    },
    hashtagStats: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    hashtagStat: {
        alignItems: 'center',
    },
    hashtagStatLabel: {
        ...typography.caption,
        marginBottom: 4,
    },
    hashtagStatValue: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    recommendationCard: {
        marginBottom: spacing.md,
    },
    recommendationTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginBottom: spacing.sm,
    },
    recommendationText: {
        ...typography.body,
        lineHeight: 24,
    },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        ...typography.body,
        color: colors.textSecondary,
    },
});
