import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { LineChart, PieChart, BarChart } from 'react-native-gifted-charts';

import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService';
import { GlassCard } from '../components/GlassCard';
import { GlowingProgress } from '../components/GlowingProgress';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';


const { width } = Dimensions.get('window');

export const ProfessionalDashboard: React.FC = () => {
    const navigation = useNavigation();
    const { theme, currentData } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);

    const bgStyle = { backgroundColor: bgColor };
    const textStyle = { color: textColor };

    const [loading, setLoading] = useState(false);
    const [retentionData, setRetentionData] = useState<any[]>([]);
    const [demographics, setDemographics] = useState<any>(null);
    const [stickiness, setStickiness] = useState(0);
    const [bestTimeLabel, setBestTimeLabel] = useState('Analyzing history...');


    useEffect(() => {
        loadData();
    }, [currentData]);

    const loadData = async () => {
        try {
            if (!currentData) return;

            setLoading(true);
            const username = currentData.profile.username;

            // Seeded Data based on username
            const retention = InstagramService.getRetentionHeatmap(username);
            setRetentionData(retention.map(d => ({ value: d.value, label: `${d.second}s` })));

            const demo = InstagramService.getDemographics(username);
            setDemographics(demo);

            const stick = InstagramService.getAudienceStickiness(
                currentData.profile.followers,
                currentData.averageLikes
            );
            setStickiness(stick);

            // Best Time (Real Data)
            const bestTimeData = InstagramService.findBestPostingTimes(currentData.recentPosts);
            if (bestTimeData.labels.length > 0) {
                // Find top hour
                const topIndex = bestTimeData.data.indexOf(Math.max(...bestTimeData.data));
                const topTime = bestTimeData.labels[topIndex];
                setBestTimeLabel(`Based on your history: ${topTime}`);
            } else {
                setBestTimeLabel('Need more posts to analyze');
            }

        } catch (e) {
            console.error("Error loading professional data", e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, bgStyle, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <View style={[styles.container, bgStyle]}>
            {!isGlass ? (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#2d2d2d'] as const : ['#f5f5f5', '#ffffff'] as const}
                    style={StyleSheet.absoluteFill}
                />
            ) : (
                <DoodleBackground />
            )}

            <View style={[styles.container, { backgroundColor: 'transparent' }]}>


                {/* Header */}
                <Header
                    title="Professional Insights"
                    subtitle={currentData ? `Analyzing @${currentData.profile.username}` : "Advanced Account Metrics"}
                    showBackButton={true}
                    onBackPress={() => navigation.goBack()}
                    scrollY={scrollY}
                />

                <Animated.ScrollView
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                >

                    {/* 1. Audience Stickiness */}
                    <GlassCard style={styles.card}>
                        <Text style={[styles.cardTitle, textStyle]}>Audience Stickiness</Text>
                        <Text style={[styles.cardSubtitle, { color: isDark ? '#aaa' : '#666' }]}>
                            % of followers engaging with content
                        </Text>
                        <View style={{ alignItems: 'center', marginVertical: 20 }}>
                            <GlowingProgress percentage={stickiness > 100 ? 100 : stickiness} color="#FF3E3E" />
                            <Text style={[textStyle, { marginTop: 10, fontSize: 16, fontWeight: 'bold' }]}>
                                {stickiness > 5 ? 'High Stickiness 🔥' : 'Moderate Stickiness'}
                            </Text>
                        </View>
                    </GlassCard>

                    {/* 2. Reels Retention Heatmap */}
                    <GlassCard style={styles.card}>
                        <Text style={[styles.cardTitle, textStyle]}>Reels Retention (Avg)</Text>
                        <Text style={[styles.cardSubtitle, { color: isDark ? '#aaa' : '#666' }]}>
                            Audience drop-off over first 30 seconds
                        </Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <LineChart
                                data={retentionData}
                                height={150}
                                width={Math.max(width - 80, retentionData.length * 20)} // Dynamic width
                                spacing={10}
                                color={colors.primary}
                                thickness={3}
                                startFillColor="rgba(225, 48, 108, 0.3)"
                                endFillColor="rgba(225, 48, 108, 0.01)"
                                startOpacity={0.9}
                                endOpacity={0.2}
                                initialSpacing={0}
                                noOfSections={4}
                                yAxisTextStyle={{ color: isDark ? '#aaa' : '#666' }}
                                xAxisLabelTextStyle={{ color: isDark ? '#aaa' : '#666', fontSize: 10 }}
                                hideRules
                                hideDataPoints
                                areaChart
                            />
                        </ScrollView>
                    </GlassCard>

                    {/* 3. Demographics - Gender */}
                    {demographics && (
                        <GlassCard style={styles.card}>
                            <Text style={[styles.cardTitle, textStyle]}>Audience Demographics</Text>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 10 }}>
                                <PieChart
                                    data={demographics.gender}
                                    donut
                                    radius={60}
                                    innerRadius={40}
                                    showText
                                    textColor="white"
                                    textSize={12}
                                    fontWeight="bold"
                                />
                                <View>
                                    {demographics.gender.map((g: any) => (
                                        <View key={g.text} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                                            <View style={{ width: 12, height: 12, backgroundColor: g.color, borderRadius: 6, marginRight: 8 }} />
                                            <Text style={{ color: isDark ? '#ccc' : '#444' }}>{g.text} ({g.value}%)</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        </GlassCard>
                    )}

                    {/* 4. Best Time to Post */}
                    <GlassCard style={styles.card}>
                        <Text style={[styles.cardTitle, textStyle]}>Predictive Best Time</Text>
                        <Text style={{ color: colors.secondary, marginVertical: 10, fontSize: 16, fontWeight: 'bold' }}>
                            {bestTimeLabel}
                        </Text>
                        <View style={{ height: 10, backgroundColor: '#333', borderRadius: 5, overflow: 'hidden', marginTop: 5 }}>
                            <View style={{ width: '75%', height: '100%', backgroundColor: colors.secondary }} />
                        </View>
                        <Text style={{ color: isDark ? '#aaa' : '#666', fontSize: 12, marginTop: 5 }}>
                            75% higher probability of comments
                        </Text>
                    </GlassCard>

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
    card: {
        marginBottom: 20,
        padding: 16,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    cardSubtitle: {
        fontSize: 12,
        marginBottom: 10,
    }
});
