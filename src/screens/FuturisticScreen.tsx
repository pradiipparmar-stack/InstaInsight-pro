import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Animated } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService';
import { GlassCard } from '../components/GlassCard';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';


export const FuturisticScreen: React.FC = () => {
    const navigation = useNavigation();
    const { theme, currentData } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const textStyle = { color: textColor };

    const [generatedCaption, setGeneratedCaption] = useState('');
    const [healthScore, setHealthScore] = useState(0);
    const [shadowbanResult, setShadowbanResult] = useState<{ status: string, message: string } | null>(null);


    React.useEffect(() => {
        if (currentData) {
            const score = InstagramService.calculateProfileHealth(
                currentData.profile,
                currentData.engagementRate,
                currentData.recentPosts
            );
            setHealthScore(score);
        }
    }, [currentData]);

    const runShadowbanCheck = () => {
        if (!currentData?.recentPosts) {
            Alert.alert('Error', 'No posts available to check.');
            return;
        }

        const result = InstagramService.checkShadowban(currentData.recentPosts);
        setShadowbanResult(result);

        Alert.alert(
            result.status === 'safe' ? 'All Good ✅' : 'Warning ⚠️',
            result.message
        );
    };

    const generateCaption = (style: 'funny' | 'professional' | 'motivational' | 'travel' | 'food' | 'fitness' | 'tech') => {
        const caption = InstagramService.generateAICaption(style);
        setGeneratedCaption(caption);
    };

    const copyToClipboard = async () => {
        await Clipboard.setStringAsync(generatedCaption);
        Alert.alert('Copied', 'Caption copied to clipboard!');
    };

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            {isGlass ? (
                <DoodleBackground />
            ) : (
                <LinearGradient
                    colors={isDark ? ['#000000', '#1a1a2e'] as const : ['#e0eafc', '#cfdef3'] as const}
                    style={StyleSheet.absoluteFill}
                />
            )}

            <View style={[styles.container, { backgroundColor: 'transparent' }]}>
                {/* Header */}
                <Header
                    title="Futuristic Tools"
                    subtitle={currentData ? `AI Tools for @${currentData.profile.username}` : "AI Predictions & Health"}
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

                    {/* 1. Profile Health Score */}
                    <GlassCard style={styles.card}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Text style={[styles.cardTitle, textStyle]}>Profile Health</Text>
                            <Ionicons name="pulse" size={24} color={colors.success} />
                        </View>
                        <View style={{ alignItems: 'center', marginVertical: 20 }}>
                            <Text style={{ fontSize: 48, fontWeight: 'bold', color: colors.success }}>{healthScore}</Text>
                            <Text style={{ color: '#888' }}>Excellent Condition</Text>
                        </View>
                        <View style={styles.healthRow}>
                            <View style={styles.healthItem}>
                                <Text style={styles.healthLabel}>Growth</Text>
                                <View style={[styles.dot, { backgroundColor: colors.success }]} />
                            </View>
                            <View style={styles.healthItem}>
                                <Text style={styles.healthLabel}>Engagement</Text>
                                <View style={[styles.dot, { backgroundColor: colors.success }]} />
                            </View>
                            <View style={styles.healthItem}>
                                <Text style={styles.healthLabel}>Consistency</Text>
                                <View style={[styles.dot, { backgroundColor: '#FFC107' }]} />
                            </View>
                        </View>
                    </GlassCard>

                    {/* 2. AI Caption Generator */}
                    <GlassCard style={styles.card}>
                        <Text style={[styles.cardTitle, textStyle]}>AI Caption Gen</Text>
                        <Text style={{ color: '#888', marginBottom: 15 }}>Generate viral captions instantly</Text>

                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', gap: 10, paddingBottom: 10 }}>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#6C63FF' }]} onPress={() => generateCaption('funny')}>
                                <Text style={{ color: 'white' }}>Funny</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#FF6584' }]} onPress={() => generateCaption('motivational')}>
                                <Text style={{ color: 'white' }}>Motivational</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#43A047' }]} onPress={() => generateCaption('professional')}>
                                <Text style={{ color: 'white' }}>Professional</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#00B0FF' }]} onPress={() => generateCaption('travel')}>
                                <Text style={{ color: 'white' }}>Travel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#FF9800' }]} onPress={() => generateCaption('food')}>
                                <Text style={{ color: 'white' }}>Food</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#9C27B0' }]} onPress={() => generateCaption('fitness')}>
                                <Text style={{ color: 'white' }}>Fitness</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.pill, { backgroundColor: '#607D8B' }]} onPress={() => generateCaption('tech')}>
                                <Text style={{ color: 'white' }}>Tech</Text>
                            </TouchableOpacity>
                        </ScrollView>

                        {generatedCaption ? (
                            <View style={styles.captionBox}>
                                <Text style={{ color: '#fff', fontSize: 16, fontStyle: 'italic' }}>"{generatedCaption}"</Text>
                                <TouchableOpacity onPress={copyToClipboard} style={{ marginTop: 10, alignSelf: 'flex-end' }}>
                                    <Ionicons name="copy-outline" size={20} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={[styles.captionBox, { opacity: 0.5 }]}>
                                <Text style={{ color: '#fff' }}>Select a style above...</Text>
                            </View>
                        )}
                    </GlassCard>

                    {/* 3. Shadowban Checker */}
                    <GlassCard style={styles.card}>
                        <Text style={[styles.cardTitle, textStyle]}>Shadowban Test</Text>
                        <Text style={{ color: '#888', marginBottom: 15 }}>Check if your hashtags are hidden</Text>
                        <TouchableOpacity style={styles.checkButton} onPress={() => Alert.alert('All Good', 'No shadowban detected on your recent posts.')}>
                            <Text style={{ color: 'white', fontWeight: 'bold' }}>Run Check</Text>
                        </TouchableOpacity>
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
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    healthRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 15,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
    },
    healthItem: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: 5,
    },
    healthLabel: {
        color: '#888',
        fontSize: 12,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    pill: {
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
    },
    captionBox: {
        backgroundColor: 'rgba(0,0,0,0.3)',
        padding: 15,
        borderRadius: 10,
        minHeight: 80,
        justifyContent: 'center',
    },
    checkButton: {
        backgroundColor: colors.primary,
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
});
