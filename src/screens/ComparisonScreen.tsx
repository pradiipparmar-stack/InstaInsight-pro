import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';

import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService';
import { GlassCard } from '../components/GlassCard';
import { AnalyticsData } from '../types';

export const ComparisonScreen: React.FC = () => {
    const navigation = useNavigation();
    const { theme, sessionCookies } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const bgStyle = { backgroundColor: bgColor };
    const cardStyle = { backgroundColor: cardColor };
    const textStyle = { color: textColor };
    const subTextStyle = { color: subTextColor };
    const inputStyle = {
        backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#333' : '#f0f0f0'),
        color: textColor,
        borderColor: isGlass ? colors.glassBorder : (isDark ? '#444' : '#ddd')
    };

    const [usernameA, setUsernameA] = useState('');
    const [usernameB, setUsernameB] = useState('');
    const [loading, setLoading] = useState(false);
    const [dataA, setDataA] = useState<AnalyticsData | null>(null);
    const [dataB, setDataB] = useState<AnalyticsData | null>(null);


    const handleCompare = async () => {
        if (!usernameA || !usernameB) {
            Alert.alert('Error', 'Please enter two usernames');
            return;
        }

        setLoading(true);
        setDataA(null);
        setDataB(null);

        try {
            const [resA, resB] = await Promise.all([
                InstagramService.fetchProfile(usernameA, sessionCookies),
                InstagramService.fetchProfile(usernameB, sessionCookies)
            ]);
            setDataA(resA);
            setDataB(resB);
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to compare profiles');
        } finally {
            setLoading(false);
        }
    };

    const renderStatRow = (label: string, valueA: string | number, valueB: string | number, highlightBetter = false) => {
        let styleA = {};
        let styleB = {};

        if (highlightBetter && typeof valueA === 'number' && typeof valueB === 'number') {
            if (valueA > valueB) styleA = { color: colors.primary, fontWeight: 'bold' };
            if (valueB > valueA) styleB = { color: colors.primary, fontWeight: 'bold' };
        }

        return (
            <View style={{ flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: isDark ? '#333' : '#eee' }}>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[textStyle, { fontSize: 16 }, styleA]}>{valueA}</Text>
                </View>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[subTextStyle, { fontSize: 12, textTransform: 'uppercase' }]}>{label}</Text>
                </View>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={[textStyle, { fontSize: 16 }, styleB]}>{valueB}</Text>
                </View>
            </View>
        );
    };

    return (
        <View style={[styles.container, bgStyle]}>
            {isGlass && <DoodleBackground />}
            <View style={[styles.container, { backgroundColor: 'transparent' }]}>
                {/* Header */}
                <Header
                    title="Compare Profiles"
                    subtitle={usernameA && usernameB ? `Comparing @${usernameA} vs @${usernameB}` : "Compare Instagram Accounts"}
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
                    {/* Inputs */}
                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
                        <View style={{ flex: 1 }}>
                            <Text style={[subTextStyle, { marginBottom: 4 }]}>Profile A</Text>
                            <TextInput
                                style={[styles.input, inputStyle]}
                                placeholder="Username"
                                placeholderTextColor={isDark ? '#888' : '#aaa'}
                                value={usernameA}
                                onChangeText={setUsernameA}
                                autoCapitalize="none"
                            />
                        </View>
                        <View style={{ justifyContent: 'center', paddingTop: 20 }}>
                            <Text style={{ color: colors.primary, fontWeight: 'bold' }}>VS</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[subTextStyle, { marginBottom: 4 }]}>Profile B</Text>
                            <TextInput
                                style={[styles.input, inputStyle]}
                                placeholder="Username"
                                placeholderTextColor={isDark ? '#888' : '#aaa'}
                                value={usernameB}
                                onChangeText={setUsernameB}
                                autoCapitalize="none"
                            />
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.button, { opacity: loading ? 0.7 : 1 }]}
                        onPress={handleCompare}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Compare</Text>
                        )}
                    </TouchableOpacity>

                    {dataA && dataB && (
                        <GlassCard style={styles.resultsCard}>
                            {/* Headers */}
                            <View style={{ flexDirection: 'row', marginBottom: 16, alignItems: 'center' }}>
                                <View style={{ flex: 1, alignItems: 'center' }}>
                                    <Text style={[textStyle, { fontWeight: 'bold', fontSize: 16 }]}>{dataA.profile.username}</Text>
                                </View>
                                <View style={{ flex: 1 }} />
                                <View style={{ flex: 1, alignItems: 'center' }}>
                                    <Text style={[textStyle, { fontWeight: 'bold', fontSize: 16 }]}>{dataB.profile.username}</Text>
                                </View>
                            </View>

                            {/* Stats */}
                            {renderStatRow('Followers', dataA.profile.followers, dataB.profile.followers, true)}
                            {renderStatRow('Engagement', `${dataA.engagementRate}%`, `${dataB.engagementRate}%`, true)}
                            {renderStatRow('Avg Likes', dataA.averageLikes, dataB.averageLikes, true)}
                            {renderStatRow('Avg Comments', dataA.averageComments, dataB.averageComments, true)}
                            {renderStatRow('Total Posts', dataA.profile.posts, dataB.profile.posts)}

                        </GlassCard>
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
    input: {
        height: 48,
        borderRadius: 8,
        paddingHorizontal: 12,
        borderWidth: 1,
    },
    button: {
        backgroundColor: colors.primary,
        height: 48,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    buttonText: {
        fontSize: 16,
    },
    resultsCard: {
        marginBottom: 24,
    }
});
