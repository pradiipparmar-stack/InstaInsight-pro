import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../components/Header';
import { LineChart } from '../components/LineChart';
import { BarChart } from '../components/BarChart';
import { colors } from '../theme/colors';
import { globalStyles, spacing, typography, borderRadius } from '../theme/styles';
import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService';
import { Ionicons } from '@expo/vector-icons';
import { DoodleBackground } from '../components/DoodleBackground';
import { GlassCard } from '../components/GlassCard';


export const AnalyticsScreen: React.FC = () => {
    const { currentData, theme } = useAppContext();
    const [timeRange, setTimeRange] = useState<'7d' | '30d'>('7d');
    const scrollY = useRef(new Animated.Value(0)).current;

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const bgStyle = { backgroundColor: bgColor };
    const textStyle = { color: textColor };
    const cardStyle = {
        backgroundColor: cardColor,
        borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : colors.border),
        borderWidth: isGlass ? 1 : 0
    };
    const subTextStyle = { color: subTextColor };

    if (!currentData) {
        return (
            <View style={[globalStyles.safeArea, bgStyle]}>
                {isGlass && <DoodleBackground />}
                <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                    <Header title="Analytics" subtitle="Detailed Performance Metrics" />
                    <View style={styles.emptyState}>
                        <Ionicons name="stats-chart" size={64} color={isDark ? '#333' : colors.border} />
                        <Text style={[styles.emptyText, textStyle]}>Analyze a profile first to see analytics</Text>
                    </View>
                </View>
            </View>
        );
    }

    const { profile, recentPosts, engagementRate } = currentData;

    // Filter posts based on time range (mock logic since we only have 12 posts)
    // In a real app, you'd filter recentPosts by timestamp
    const filteredPosts = recentPosts;

    const growthData = InstagramService.calculateGrowthTrends(filteredPosts);
    const engagementData = InstagramService.calculateEngagementTrends(filteredPosts, profile.followers);
    const bestTimeData = InstagramService.findBestPostingTimes(filteredPosts);

    return (
        <View style={[globalStyles.safeArea, bgStyle]}>
            {isGlass && <DoodleBackground />}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                <Header title="Analytics" subtitle="Detailed Performance Metrics" scrollY={scrollY} />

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
                    {/* Time Range Selector */}
                    <View style={[styles.filterContainer, isGlass ? { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: colors.glassBorder, borderWidth: 1 } : (isDark ? { backgroundColor: colors.darkCard } : {})]}>
                        <TouchableOpacity
                            style={[styles.filterButton, timeRange === '7d' && styles.filterButtonActive]}
                            onPress={() => setTimeRange('7d')}
                        >
                            <Text style={[styles.filterText, timeRange === '7d' && styles.filterTextActive]}>
                                Last 7 Days
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.filterButton, timeRange === '30d' && styles.filterButtonActive]}
                            onPress={() => setTimeRange('30d')}
                        >
                            <Text style={[styles.filterText, timeRange === '30d' && styles.filterTextActive]}>
                                Last 30 Days
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Summary Stats */}
                    <GlassCard style={[styles.summaryCard, { borderBottomWidth: 0 }] as any}>
                        <Text style={[styles.summaryTitle, textStyle]}>Performance Summary</Text>
                        <View style={styles.summaryGrid}>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryValue}>{profile.posts}</Text>
                                <Text style={[styles.summaryLabel, subTextStyle]}>Total Posts</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryValue}>{engagementRate}%</Text>
                                <Text style={[styles.summaryLabel, subTextStyle]}>Avg Engagement</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryValue}>{profile.following}</Text>
                                <Text style={[styles.summaryLabel, subTextStyle]}>Following</Text>
                            </View>
                        </View>
                    </GlassCard>

                    {/* Charts & Detailed Analysis */}{
                        recentPosts.length > 0 ? (
                            <>
                                <GlassCard style={{ marginBottom: spacing.md } as any}>
                                    <LineChart
                                        title="Growth Trend"
                                        data={growthData}
                                    />
                                </GlassCard>

                                <GlassCard style={{ marginBottom: spacing.md } as any}>
                                    <LineChart
                                        title="Engagement Rate Over Time"
                                        data={engagementData}
                                        suffix="%"
                                    />
                                </GlassCard>

                                <GlassCard style={{ marginBottom: spacing.md } as any}>
                                    <BarChart
                                        title="Best Time to Post"
                                        data={bestTimeData}
                                        suffix=" engg."
                                    />
                                </GlassCard>

                                {/* Day of Week Performance */}
                                <GlassCard style={{ marginBottom: spacing.md } as any}>
                                    <BarChart
                                        title="Engagement by Day"
                                        data={InstagramService.calculateDayOfWeekPerformance(filteredPosts)}
                                        suffix=""
                                    />
                                </GlassCard>

                                {/* Media Type Performance */}
                                <GlassCard style={[styles.summaryCard, { marginTop: 16 }] as any}>
                                    <Text style={[styles.summaryTitle, textStyle]}>Media Performance</Text>
                                    {(() => {
                                        const mediaStats = InstagramService.calculateMediaTypePerformance(filteredPosts);
                                        return (
                                            <View>
                                                {mediaStats.breakdown.map((item, index) => (
                                                    <View key={index} style={{ marginBottom: 12 }}>
                                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                                            <Text style={textStyle}>{item.type} ({item.count})</Text>
                                                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>{item.avgEngagement} avg.</Text>
                                                        </View>
                                                        <View style={{ height: 8, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                                            <View style={{
                                                                height: '100%',
                                                                width: `${(item.avgEngagement / (Math.max(...mediaStats.data) || 1)) * 100}%`,
                                                                backgroundColor: item.type === 'Video' ? '#E1306C' : '#833AB4'
                                                            }} />
                                                        </View>
                                                    </View>
                                                ))}
                                            </View>
                                        );
                                    })()}
                                </GlassCard>

                                {/* Top Hashtags */}
                                <GlassCard style={styles.summaryCard as any}>
                                    <Text style={[styles.summaryTitle, textStyle]}>Top Hashtags</Text>
                                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                        {InstagramService.extractHashtagPerformance(filteredPosts).map((item, index) => (
                                            <View key={index} style={{
                                                backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#f0f0f0',
                                                paddingHorizontal: 10,
                                                paddingVertical: 6,
                                                borderRadius: 16,
                                                flexDirection: 'row',
                                                alignItems: 'center'
                                            }}>
                                                <Text style={[{ fontWeight: '600', marginRight: 4 }, textStyle]}>{item.tag}</Text>
                                                <Text style={{ fontSize: 10, color: colors.primary }}>{item.avgLikes} ❤️</Text>
                                            </View>
                                        ))}
                                    </View>
                                </GlassCard>
                            </>
                        ) : (
                            <View style={[styles.emptyState, { padding: spacing.xl, marginTop: spacing.md }]}>
                                <Ionicons name="images-outline" size={48} color={isDark ? '#333' : colors.textLight} />
                                <Text style={[styles.emptyText, textStyle, { textAlign: 'center' }]}>
                                    No posts available for detailed analysis.
                                </Text>
                            </View>
                        )
                    }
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
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        marginTop: spacing.md,
        color: colors.textLight,
        fontSize: 16,
    },
    filterContainer: {
        flexDirection: 'row',
        marginBottom: spacing.md,
        backgroundColor: colors.cardBackground,
        borderRadius: borderRadius.md,
        padding: 4,
    },
    filterButton: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: borderRadius.sm,
    },
    filterButtonActive: {
        backgroundColor: colors.primary,
    },
    filterText: {
        color: colors.textLight,
        fontWeight: '600',
    },
    filterTextActive: {
        color: 'white',
    },
    summaryCard: {
        marginBottom: spacing.md,
    },
    summaryTitle: {
        ...typography.h3,
        marginBottom: spacing.md,
    },
    summaryGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    summaryItem: {
        flex: 1,
        alignItems: 'center',
    },
    summaryValue: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.primary,
        marginBottom: 4,
    },
    summaryLabel: {
        ...typography.bodySmall,
        textAlign: 'center',
    },
});
