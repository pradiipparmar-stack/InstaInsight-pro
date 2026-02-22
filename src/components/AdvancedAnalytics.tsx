import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnalyticsData } from '../types';
import { InstagramService } from '../services/instagramService';
import { colors } from '../theme/colors';
import { globalStyles, borderRadius, spacing } from '../theme/styles';
import { GlassCard } from './GlassCard';

interface AdvancedAnalyticsProps {
    data: AnalyticsData;
    theme: 'light' | 'dark' | 'glass';
    onShowInfo: (title: string, description: string) => void;
}

export const AdvancedAnalytics: React.FC<AdvancedAnalyticsProps> = ({ data, theme, onShowInfo }) => {
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textStyle = { color: isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text) };
    const subTextStyle = { color: isGlass ? colors.glassTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary) };
    const cardStyle = {
        backgroundColor: cardColor,
        borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : colors.border),
        borderWidth: isGlass ? 0 : 1 // GlassCard handles border
    };

    // Memoize calculations to prevent re-renders
    const stats = useMemo(() => {
        if (!data.recentPosts || data.recentPosts.length === 0) return null;

        const healthScore = InstagramService.calculateProfileHealth(data.profile, data.engagementRate, data.recentPosts);
        const shadowban = InstagramService.checkShadowban(data.recentPosts);
        const fakeScore = InstagramService.getFakeFollowerScore(data.profile.followers, data.engagementRate);
        const mediaPerformance = InstagramService.calculateMediaTypePerformance(data.recentPosts);
        const bestTimes = InstagramService.findBestPostingTimes(data.recentPosts);
        const hashtags = InstagramService.extractHashtagPerformance(data.recentPosts);

        return { healthScore, shadowban, fakeScore, mediaPerformance, bestTimes, hashtags };
    }, [data]);

    if (!stats) return null;

    const renderHealthBar = (score: number, label: string, color: string) => (
        <View style={styles.metricRow}>
            <View style={{ flex: 1 }}>
                <Text style={[styles.metricLabel, subTextStyle]}>{label}</Text>
                <View style={styles.progressBarBg}>
                    <View style={[styles.progressBarFill, { width: `${score}%`, backgroundColor: color }]} />
                </View>
            </View>
            <Text style={[styles.metricValue, { color }]}>{score}/100</Text>
        </View>
    );

    const CardWrapper = ({ children, style }: { children: React.ReactNode, style?: any }) => {
        if (isGlass) {
            return <GlassCard style={style}>{children}</GlassCard>;
        }
        return <View style={[styles.sectionCard, cardStyle, style]}>{children}</View>;
    };

    return (
        <View style={styles.container}>

            {/* 1. Health & Safety Section */}
            <CardWrapper style={{ gap: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
                        <Text style={[styles.cardTitle, textStyle]}>Profile Health & Safety</Text>
                    </View>
                    <TouchableOpacity onPress={() => onShowInfo('Profile Health', 'This score indicates the overall quality of your account based on engagement consistency, follower authenticity samples, and shadowban indicators.\n\n• Health Score: A weighted average of your key metrics stability.\n• Audience Authenticity: Estimates what percentage of your audience consists of real, active users vs. bots or inactive accounts.')}>
                        <Ionicons name="information-circle-outline" size={20} color={subTextStyle.color} />
                    </TouchableOpacity>
                </View>

                {renderHealthBar(stats.healthScore, 'Overall Health Score', stats.healthScore > 70 ? colors.success : colors.warning)}
                {renderHealthBar(stats.fakeScore, 'Audience Authenticity', stats.fakeScore > 80 ? colors.success : colors.error)}

                <View style={[styles.alertBox, { backgroundColor: stats.shadowban.status === 'safe' ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 87, 34, 0.1)' }]}>
                    <Ionicons
                        name={stats.shadowban.status === 'safe' ? "checkmark-circle" : "warning"}
                        size={18}
                        color={stats.shadowban.status === 'safe' ? colors.success : colors.error}
                    />
                    <Text style={[styles.alertText, { color: stats.shadowban.status === 'safe' ? colors.success : colors.error }]}>
                        {stats.shadowban.message}
                    </Text>
                </View>
            </CardWrapper>

            {/* 2. Content Strategy Section */}
            <CardWrapper style={{ gap: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="bulb" size={20} color="#FFC107" />
                        <Text style={[styles.cardTitle, textStyle]}>Content Strategy</Text>
                    </View>
                    <TouchableOpacity onPress={() => onShowInfo('Content Strategy', 'Comparison of average performance between your Videos/Reels and Images.\n\n• Media performance: See which format gathers more likes and comments on average.\n• Best Times: Predicted optimal posting times calculated from the timestamps of your highest-performing recent posts.')}>
                        <Ionicons name="information-circle-outline" size={20} color={subTextStyle.color} />
                    </TouchableOpacity>
                </View>

                <View style={styles.row}>
                    <View style={[styles.statBox, { borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : '#eee') }]}>
                        <Ionicons name="videocam" size={24} color="#E1306C" />
                        <Text style={[styles.statLabel, subTextStyle]}>Video Avg</Text>
                        <Text style={[styles.statBigValue, textStyle]}>{stats.mediaPerformance.data[0].toLocaleString()}</Text>
                    </View>
                    <View style={[styles.statBox, { borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : '#eee') }]}>
                        <Ionicons name="image" size={24} color="#405DE6" />
                        <Text style={[styles.statLabel, subTextStyle]}>Image Avg</Text>
                        <Text style={[styles.statBigValue, textStyle]}>{stats.mediaPerformance.data[1].toLocaleString()}</Text>
                    </View>
                </View>

                {/* <View style={styles.divider} /> */}

                <View>

                    <Text style={[styles.subSectionTitle, subTextStyle]}>Best Times to Post</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                        {stats.bestTimes.labels.map((label, index) => (
                            <View key={index} style={[styles.timeChip, { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#333' : '#f0f0f0') }]}>
                                <Text style={[styles.timeText, textStyle]}>{label}</Text>
                                <Text style={[styles.timeValue, { color: colors.primary }]}>{stats.bestTimes.data[index]}</Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            </CardWrapper>

            {/* 3. Hashtag Insights Section */}
            {stats.hashtags.length > 0 && (
                <CardWrapper style={{ gap: 16 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={styles.cardHeader}>
                            <Ionicons name="pricetags" size={20} color="#5851DB" />
                            <Text style={[styles.cardTitle, textStyle]}>Top Hashtags</Text>
                        </View>
                        <TouchableOpacity onPress={() => onShowInfo('Hashtags', 'The hashtags that are associated with your highest engagement posts.\n\nWe analyze your top posts to find which tags appear most frequently in high-performing content. Use these to boost visibility.')}>
                            <Ionicons name="information-circle-outline" size={20} color={subTextStyle.color} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {stats.hashtags.map((tag, index) => (
                            <View key={index} style={[styles.tagCard, { backgroundColor: isGlass ? 'rgba(255,255,255,0.03)' : (isDark ? '#222' : '#F8F9FA'), borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : '#eee') }]}>
                                <Text style={styles.tagName}>{tag.tag}</Text>
                                <View style={styles.tagStats}>
                                    <Text style={[styles.tagStatText, subTextStyle]}>❤️ {tag.avgLikes}</Text>
                                    <Text style={[styles.tagStatText, subTextStyle]}>💬 {tag.avgComments}</Text>
                                </View>
                            </View>
                        ))}
                    </ScrollView>
                </CardWrapper>
            )}

        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: spacing.md,
        gap: spacing.md,
        marginBottom: spacing.lg,
    },
    sectionCard: {
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        gap: spacing.md,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.xs,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    metricRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    metricLabel: {
        fontSize: 12,
        marginBottom: 4,
    },
    progressBarBg: {
        height: 6,
        backgroundColor: 'rgba(0,0,0,0.1)',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    metricValue: {
        fontWeight: 'bold',
        fontSize: 14,
        minWidth: 50,
        textAlign: 'right',
    },
    alertBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        gap: spacing.sm,
        marginTop: spacing.xs,
    },
    alertText: {
        fontSize: 13,
        fontWeight: '500',
        flex: 1,
    },
    row: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        borderWidth: 1,
        gap: 4,
    },
    statLabel: {
        fontSize: 12,
    },
    statBigValue: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(0,0,0,0.1)',
        marginVertical: spacing.xs,
    },
    subSectionTitle: {
        fontSize: 13,
        fontWeight: '600',
    },
    timeChip: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: borderRadius.md,
        alignItems: 'center',
        marginRight: spacing.sm,
        minWidth: 70,
    },
    timeText: {
        fontSize: 12,
        fontWeight: '600',
    },
    timeValue: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    tagCard: {
        padding: spacing.md,
        borderRadius: borderRadius.md,
        borderWidth: 1,
        marginRight: spacing.sm,
        minWidth: 120,
    },
    tagName: {
        color: colors.primary,
        fontWeight: 'bold',
        marginBottom: spacing.xs,
    },
    tagStats: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    tagStatText: {
        fontSize: 11,
    }
});
