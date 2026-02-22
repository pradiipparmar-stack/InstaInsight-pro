import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, Dimensions, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, PieChart } from 'react-native-gifted-charts';

import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService';
import { GlassCard } from '../components/GlassCard';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';
import { AnalyticsData } from '../types';


const { width } = Dimensions.get('window');

export const CompetitiveDashboard: React.FC = () => {
    const navigation = useNavigation();
    const { theme, sessionCookies } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [fakeScore, setFakeScore] = useState(0);
    const [contentPillars, setContentPillars] = useState<any[]>([]);

    const textStyle = { color: textColor };
    const bgStyle = { backgroundColor: bgColor };

    // Aligned with Native Search Box
    const searchBoxBg = isDark ? '#222' : '#fff';
    const searchBoxBorder = isDark ? '#333' : '#eee';

    const inputStyle = {
        backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#333' : '#fff'),
        color: textColor,
        borderColor: isGlass ? colors.glassBorder : (isDark ? '#444' : '#ddd')
    };


    const handleAnalyze = async () => {
        if (!username) {
            Alert.alert('Error', 'Please enter a username');
            return;
        }

        setLoading(true);
        setData(null);
        try {
            // Check if we can fetch
            const res = await InstagramService.fetchProfile(username, sessionCookies);
            setData(res);

            // Calculate extra metrics
            const score = InstagramService.getFakeFollowerScore(res.profile.followers, res.engagementRate);
            setFakeScore(score);

            const pillars = InstagramService.getCompetitorContentPillars(res.recentPosts);
            setContentPillars(pillars);

        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to analyze competitor');
        } finally {
            setLoading(false);
        }
    };

    const getFakeScoreColor = (score: number) => {
        if (score > 80) return colors.success;
        if (score > 50) return '#FFC107'; // Warning
        return colors.error;
    };

    return (
        <View style={[styles.container, bgStyle]}>
            {isGlass && <DoodleBackground />}
            <View style={[styles.container, { backgroundColor: 'transparent' }]}>
                {/* Header */}
                <Header
                    title="Competitor Analysis"
                    subtitle={username ? `Analyzing @${username}` : "Track & Compare Rivals"}
                    showBackButton={true}
                    onBackPress={() => navigation.goBack()}
                    scrollY={scrollY}
                />

                <Animated.ScrollView
                    contentContainerStyle={{ padding: 16 }}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                >
                    {/* Search Input */}
                    <View style={[styles.searchBox, { backgroundColor: searchBoxBg, borderColor: searchBoxBorder }]}>
                        <Ionicons name="search" size={20} color="#888" style={{ marginRight: 8 }} />
                        <TextInput
                            style={[styles.input, { color: isDark ? '#fff' : '#000' }]}
                            placeholder="Enter competitor username"
                            placeholderTextColor="#888"
                            value={username}
                            onChangeText={setUsername}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={handleAnalyze} disabled={loading}>
                            {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Analyze</Text>}
                        </TouchableOpacity>
                    </View>

                    {data && (
                        <View style={{ marginTop: 20 }}>
                            {/* 1. Fake Follower Detection */}
                            <GlassCard style={styles.card}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <View>
                                        <Text style={[styles.cardTitle, textStyle]}>Audience Quality</Text>
                                        <Text style={{ color: '#888', fontSize: 12 }}>Fake Follower Detection</Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={{ fontSize: 32, fontWeight: 'bold', color: getFakeScoreColor(fakeScore) }}>
                                            {fakeScore}/100
                                        </Text>
                                        <Text style={{ fontSize: 12, color: getFakeScoreColor(fakeScore) }}>
                                            {fakeScore > 80 ? 'Excellent' : fakeScore > 50 ? 'Suspicious' : 'High Bot Detect'}
                                        </Text>
                                    </View>
                                </View>
                                <View style={{ height: 6, backgroundColor: '#333', borderRadius: 3, marginTop: 10, overflow: 'hidden' }}>
                                    <View style={{ width: `${fakeScore}%`, height: '100%', backgroundColor: getFakeScoreColor(fakeScore) }} />
                                </View>
                            </GlassCard>

                            {/* 2. Engagement Comparison */}
                            <GlassCard style={styles.card}>
                                <Text style={[styles.cardTitle, textStyle]}>Engagement Rate</Text>
                                <Text style={{ color: '#888', marginBottom: 15 }}>Vs Industry Average (~1.5%)</Text>

                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    <BarChart
                                        data={[
                                            { value: 1.5, label: 'Industry', frontColor: '#888' },
                                            { value: data.engagementRate, label: data.profile.username, frontColor: colors.primary, topLabelComponent: () => <Text style={{ color: textStyle.color, fontSize: 10 }}>{data.engagementRate}%</Text> }
                                        ]}
                                        barWidth={60}
                                        height={150}
                                        width={width - 80} // Keep fixed as only 2 bars
                                        minHeight={5}
                                        spacing={40}
                                        hideRules
                                        yAxisTextStyle={{ color: '#888' }}
                                        xAxisLabelTextStyle={{ color: '#888' }}
                                    />
                                </ScrollView>
                            </GlassCard>

                            {/* 3. Content Pillars */}
                            <GlassCard style={styles.card}>
                                <Text style={[styles.cardTitle, textStyle]}>Content Pillars</Text>
                                <Text style={{ color: '#888', marginBottom: 20 }}>Topic Distribution</Text>

                                {contentPillars.length > 0 ? (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
                                        <PieChart
                                            data={contentPillars}
                                            donut
                                            radius={60}
                                            innerRadius={40}
                                            textSize={10}
                                            textColor="white"
                                        />
                                        <View>
                                            {contentPillars.map((p: any) => (
                                                <View key={p.text} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
                                                    <View style={{ width: 10, height: 10, backgroundColor: p.color, borderRadius: 5, marginRight: 8 }} />
                                                    <Text style={{ color: isDark ? '#ccc' : '#444', fontSize: 12 }}>{p.text} ({p.value})</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                ) : (
                                    <Text style={{ color: '#888', textAlign: 'center' }}>Not enough data to categorize</Text>
                                )}
                            </GlassCard>

                            {/* 4. Hashtag Efficiency */}
                            <GlassCard style={styles.card}>
                                <Text style={[styles.cardTitle, textStyle]}>Top Hashtags</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                                    {InstagramService.extractHashtagPerformance(data.recentPosts).slice(0, 5).map(tag => (
                                        <View key={tag.tag} style={{ backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
                                            <Text style={{ color: colors.secondary }}>{tag.tag}</Text>
                                        </View>
                                    ))}
                                </ScrollView>
                            </GlassCard>
                        </View>
                    )}
                </Animated.ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        height: 56,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
    },
    input: {
        flex: 1,
        fontSize: 16,
    },
    card: {
        marginBottom: 20,
        padding: 16,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.2)', // Slightly darker for glass effect
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    }
});
