import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Header } from '../components/Header';
import { useAppContext } from '../context/AppContext';
import { colors } from '../theme/colors';
import { globalStyles, spacing } from '../theme/styles';
import { UserShort } from '../types';
import { InstagramService } from '../services/instagramService';
import { GlassCard } from '../components/GlassCard';
import { DoodleBackground } from '../components/DoodleBackground';
import { LinearGradient } from 'expo-linear-gradient';

export const FollowersListScreen: React.FC = () => {
    const { currentData, isLoggedIn, sessionCookies, theme } = useAppContext();
    const navigation = useNavigation();
    const scrollY = useRef(new Animated.Value(0)).current;

    // We only have audience data for now
    const displayList = currentData?.audience || [];
    const listTitle = isLoggedIn ? "Active Audience & Followers" : "Active Audience (Public Mode)";

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const bgStyle = { backgroundColor: isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background) };
    const textStyle = { color: isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text) };
    const subTextStyle = { color: isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary) };
    const cardStyle = { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? colors.darkCard : colors.cardBackground) };
    const borderStyle = { borderBottomColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : colors.border) };

    return (
        <View style={[globalStyles.safeArea, bgStyle]}>
            {!isGlass ? (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#0a0a0a'] as const : ['#f5f7fa', '#c3cfe2'] as const}
                    style={StyleSheet.absoluteFill}
                />
            ) : (
                <DoodleBackground />
            )}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                <Header title="Activity" subtitle="Track Followers & Audience" scrollY={scrollY} />

                {!isLoggedIn && (
                    <TouchableOpacity
                        style={[styles.loginBanner, isGlass && { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1 }]}
                        onPress={() => (navigation as any).navigate('Login')}
                    >
                        <MaterialCommunityIcons name="login" size={24} color="#fff" />
                        <View style={styles.bannerTextContainer}>
                            <Text style={styles.bannerTitle}>Login to view more details</Text>
                            <Text style={styles.bannerSubtitle}>Public mode only shows active commenters</Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={24} color="#fff" />
                    </TouchableOpacity>
                )}

                <Animated.ScrollView
                    contentContainerStyle={[globalStyles.scrollContent, { paddingBottom: 100 }]}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                >
                    {/* Summary Cards */}
                    <View style={globalStyles.row}>
                        <GlassCard style={[styles.card, { flex: 1, marginRight: 8, backgroundColor: isGlass ? 'transparent' : '#E1306C' }] as any}>
                            <Text style={[styles.cardLabel, isGlass && { color: subTextStyle.color }]}>Total Count</Text>
                            <Text style={[styles.cardValue, isGlass && { color: textStyle.color }]}>{currentData?.profile.followers.toLocaleString() || 0}</Text>
                        </GlassCard>
                        <GlassCard style={[styles.card, { flex: 1, marginLeft: 8, backgroundColor: isGlass ? 'transparent' : '#833AB4' }] as any}>
                            <Text style={[styles.cardLabel, isGlass && { color: subTextStyle.color }]}>Active</Text>
                            <Text style={[styles.cardValue, isGlass && { color: textStyle.color }]}>{displayList.length}</Text>
                        </GlassCard>
                    </View>

                    <Text style={[styles.sectionTitle, textStyle]}>{listTitle}</Text>

                    {displayList.map((user, index) => (
                        <View key={index} style={[styles.userRow, borderStyle, isGlass && { backgroundColor: 'rgba(255,255,255,0.03)', paddingHorizontal: 12, borderRadius: 12, marginBottom: 8, borderBottomWidth: 0 }]}>
                            <Image source={{ uri: user.profilePic }} style={styles.avatar} />
                            <View style={styles.userInfo}>
                                <Text style={[styles.username, textStyle]}>{user.username}</Text>
                                {user.fullName ? <Text style={[styles.fullName, subTextStyle]}>{user.fullName}</Text> : null}
                            </View>
                            {/* Tag */}
                            <View style={[styles.tag, isGlass && { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1 }]}>
                                <Text style={[styles.tagText, isGlass && { color: textStyle.color }]}>Active</Text>
                            </View>
                        </View>
                    ))}

                    {displayList.length === 0 && (
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="account-search" size={48} color={subTextStyle.color} />
                            <Text style={[styles.emptyText, textStyle]}>No active audience found yet.</Text>
                            <Text style={[styles.emptySubText, subTextStyle]}>Try analyzing a profile with recent comments.</Text>
                        </View>
                    )}
                </Animated.ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        // borderRadius: 12,
        // padding: 16,
        marginBottom: 16,
        alignItems: 'center',
    },
    cardLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        marginBottom: 4,
    },
    cardValue: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 16,
        marginTop: 8,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 12,
        backgroundColor: '#eee',
    },
    userInfo: {
        flex: 1,
    },
    username: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    fullName: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    tag: {
        backgroundColor: 'rgba(131, 58, 180, 0.1)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    tagText: {
        color: colors.primary,
        fontSize: 12,
        fontWeight: '600',
    },
    loginBanner: {
        backgroundColor: colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        margin: 16,
        borderRadius: 12,
        elevation: 4,
    },
    bannerTextContainer: {
        flex: 1,
        marginLeft: 12,
    },
    bannerTitle: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    bannerSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
    },
    center: {
        alignItems: 'center',
        padding: 20,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
        marginTop: 12,
    },
    emptySubText: {
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 4,
    },
});
