import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { DoodleBackground } from '../components/DoodleBackground';
import { GlassCard } from '../components/GlassCard';

import { Header } from '../components/Header';
import { colors } from '../theme/colors';
import { globalStyles, spacing, borderRadius, typography } from '../theme/styles';
import { HistoryService, HistorySnapshot } from '../services/HistoryService';
import { useAppContext } from '../context/AppContext';
import { formatTimestamp } from '../utils/formatters';

// Helper to format date nicely
const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const HistoryScreen: React.FC = () => {
    const { currentUsername, theme } = useAppContext();
    const [history, setHistory] = useState<HistorySnapshot[]>([]);
    const [filter, setFilter] = useState<'all' | 'week' | 'month'>('all');

    const scrollY = React.useRef(new Animated.Value(0)).current;

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgStyle = { backgroundColor: isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background) };
    const textStyle = { color: isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text) };
    const subTextStyle = { color: isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary) };
    useEffect(() => {
        const loadHistory = async () => {
            if (currentUsername) {
                const log = await HistoryService.getHistoryLog(currentUsername);
                setHistory(log.reverse()); // Show newest first
            }
        };
        loadHistory();
    }, [currentUsername]);

    const getFilteredHistory = () => {
        const now = Date.now();
        switch (filter) {
            case 'week':
                return history.filter(h => now - h.timestamp < 7 * 24 * 60 * 60 * 1000);
            case 'month':
                return history.filter(h => now - h.timestamp < 30 * 24 * 60 * 60 * 1000);
            default:
                return history;
        }
    };

    const renderItem = ({ item, index }: { item: HistorySnapshot, index: number }) => {
        // Since sorted desc (newest first), previous entry is at index + 1
        const prevItem = history[index + 1];
        const change = prevItem ? item.followers - prevItem.followers : 0;

        return (
            <View style={styles.row}>
                <View style={styles.dateCol}>
                    <Text style={[styles.dateText, textStyle]}>{formatDate(item.timestamp)}</Text>
                </View>
                <View style={styles.statCol}>
                    <Text style={[styles.followersText, textStyle]}>{item.followers.toLocaleString()}</Text>
                    <Text style={styles.label}>Followers</Text>
                </View>
                <View style={styles.changeCol}>
                    <View style={[styles.badge, change > 0 ? styles.badgeSuccess : (change < 0 ? styles.badgeError : styles.badgeNeutral)]}>
                        <Ionicons name={change > 0 ? "arrow-up" : (change < 0 ? "arrow-down" : "remove")} size={12} color={change > 0 ? colors.success : (change < 0 ? colors.error : colors.textSecondary)} />
                        <Text style={[styles.changeText, { color: change > 0 ? colors.success : (change < 0 ? colors.error : colors.textSecondary) }]}>
                            {Math.abs(change)}
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={[globalStyles.safeArea, bgStyle]}>
            {isGlass && <DoodleBackground />}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                {/* Header with Scroll Animation */}
                <Header
                    title="History Log"
                    subtitle={currentUsername ? `Tracking @${currentUsername}` : "Track Follower Changes"}
                    scrollY={scrollY}
                />

                {!currentUsername ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="time-outline" size={64} color={isDark ? '#333' : colors.border} />
                        <Text style={[styles.emptyText, textStyle]}>Analyze a profile to start tracking history</Text>
                    </View>
                ) : (
                    <Animated.FlatList
                        data={getFilteredHistory()}
                        renderItem={renderItem}
                        keyExtractor={(item) => item.timestamp.toString()}
                        contentContainerStyle={[styles.listContent, { paddingBottom: 100 }]}
                        onScroll={Animated.event(
                            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                            { useNativeDriver: true }
                        )}
                        scrollEventThrottle={16}
                        ListHeaderComponent={
                            <>
                                {/* Filter Tabs */}
                                <GlassCard style={styles.tabs as any}>
                                    <TouchableOpacity
                                        style={[styles.tab, filter === 'all' && styles.activeTab, isDark && filter !== 'all' && { backgroundColor: 'rgba(255,255,255,0.05)' }]}
                                        onPress={() => setFilter('all')}
                                    >
                                        <Text style={[styles.tabText, filter === 'all' && styles.activeTabText]}>All Time</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.tab, filter === 'week' && styles.activeTab, isDark && filter !== 'week' && { backgroundColor: 'rgba(255,255,255,0.05)' }]}
                                        onPress={() => setFilter('week')}
                                    >
                                        <Text style={[styles.tabText, filter === 'week' && styles.activeTabText]}>Week</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.tab, filter === 'month' && styles.activeTab, isDark && filter !== 'month' && { backgroundColor: 'rgba(255,255,255,0.05)' }]}
                                        onPress={() => setFilter('month')}
                                    >
                                        <Text style={[styles.tabText, filter === 'month' && styles.activeTabText]}>Month</Text>
                                    </TouchableOpacity>
                                </GlassCard>

                                {/* Table Header */}
                                <View style={styles.tableHeader}>
                                    <Text style={[styles.headerText, { flex: 2 }, subTextStyle]}>Date</Text>
                                    <Text style={[styles.headerText, { flex: 2, textAlign: 'center' }, subTextStyle]}>Count</Text>
                                    <Text style={[styles.headerText, { flex: 1, textAlign: 'right' }, subTextStyle]}>Change</Text>
                                </View>
                            </>
                        }
                        ListEmptyComponent={
                            <View style={styles.emptyList}>
                                <Text style={[styles.emptyText, textStyle]}>No history data available yet.</Text>
                                <Text style={[styles.subText, subTextStyle]}>Check back tomorrow to see growth!</Text>
                            </View>
                        }
                    />
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        color: colors.textSecondary,
        fontSize: 16,
        marginTop: spacing.sm,
    },
    subText: {
        color: colors.textSecondary,
        fontSize: 14,
        marginTop: 4,
    },
    tabs: {
        flexDirection: 'row',
        //padding: spacing.md,
        margin: spacing.md,
    },
    tab: {
        marginRight: spacing.md,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
        borderRadius: 20, // Replaced borderRadius.pill
        backgroundColor: colors.background,
    },
    activeTab: {
        backgroundColor: colors.primary,
    },
    tabText: {
        color: colors.textSecondary,
        fontWeight: '600',
    },
    activeTabText: {
        color: 'white',
    },
    tableHeader: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md * 2,
        paddingBottom: spacing.sm,
    },
    headerText: {
        color: colors.textSecondary, // Fixed textLight
        fontWeight: '600',
        fontSize: 12,
        textTransform: 'uppercase',
    },
    listContent: {
        paddingBottom: spacing.xl,
    },
    row: {
        flexDirection: 'row',
        marginHorizontal: spacing.md,
        marginBottom: spacing.xs,
        alignItems: 'center',
    },
    dateCol: {
        flex: 2,
    },
    dateText: {
        color: colors.text,
        fontSize: 14,
    },
    statCol: {
        flex: 2,
        alignItems: 'center',
    },
    followersText: {
        color: colors.text,
        fontWeight: 'bold',
        fontSize: 16,
    },
    label: {
        color: colors.textSecondary, // Fixed textLight
        fontSize: 10,
    },
    changeCol: {
        flex: 1,
        alignItems: 'flex-end',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: borderRadius.sm,
    },
    badgeSuccess: {
        backgroundColor: 'rgba(52, 199, 89, 0.1)',
    },
    badgeError: {
        backgroundColor: 'rgba(255, 59, 48, 0.1)',
    },
    badgeNeutral: {
        backgroundColor: colors.background,
    },
    changeText: {
        fontWeight: 'bold',
        fontSize: 12,
        marginLeft: 2,
    },
    initialText: {
        color: colors.textSecondary, // Fixed textLight
        fontSize: 12,
        fontStyle: 'italic',
    },
    emptyList: {
        padding: spacing.xl,
        alignItems: 'center',
    },
});
