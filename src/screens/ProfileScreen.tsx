import React, { useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { DoodleBackground } from '../components/DoodleBackground';
import { GlassCard } from '../components/GlassCard';


const { width, height } = Dimensions.get('window');
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { colors } from '../theme/colors';
import { globalStyles, spacing, typography, borderRadius } from '../theme/styles';
import { formatNumber } from '../utils/formatters';

import { useAppContext } from '../context/AppContext';

export const ProfileScreen: React.FC = () => {
    const { theme, currentData } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const menuItems = [
        { icon: 'account-circle', title: 'Account Settings', subtitle: 'Manage your profile' },
        { icon: 'instagram', title: 'Connected Accounts', subtitle: '1 Instagram account' },
        { icon: 'file-download', title: 'Export Reports', subtitle: 'Download analytics data' },
        { icon: 'bell', title: 'Notifications', subtitle: 'Manage alerts' },
        { icon: 'help-circle', title: 'Help & Support', subtitle: 'Get assistance' },
        { icon: 'information', title: 'About', subtitle: 'Version 1.0.0' },
    ];

    if (!currentData) {
        return (
            <View style={[globalStyles.safeArea, { backgroundColor: bgColor }]}>
                {isGlass && <DoodleBackground />}
                <View style={[globalStyles.container, { backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' }]}>
                    <Header title="Profile" />
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Text style={{ color: subTextColor }}>Please search for a user to see profile details.</Text>
                    </View>
                </View>
            </View>
        );
    }

    const { profile } = currentData;

    return (
        <View style={[globalStyles.safeArea, { backgroundColor: bgColor }]}>
            {isGlass && <DoodleBackground />}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                <Header title="Profile" scrollY={scrollY} />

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
                    {/* Profile Header */}
                    <GlassCard style={styles.profileHeader as any}>
                        <Image
                            source={{ uri: profile.profileImage }}
                            style={styles.profileImage}
                        />
                        <Text style={[styles.username, { color: textColor }]}>{profile.username}</Text>
                        <Text style={[styles.fullName, { color: subTextColor }]}>{profile.fullName}</Text>
                        <Text style={[styles.bio, { color: textColor }]}>{profile.bio}</Text>

                        <View style={styles.statsContainer}>
                            <View style={styles.statItem}>
                                <Text style={[styles.statValue, { color: colors.primary }]}>{formatNumber(profile.followers)}</Text>
                                <Text style={[styles.statLabel, { color: subTextColor }]}>Followers</Text>
                            </View>
                            <View style={[styles.statDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }]} />
                            <View style={styles.statItem}>
                                <Text style={[styles.statValue, { color: colors.primary }]}>{formatNumber(profile.following)}</Text>
                                <Text style={[styles.statLabel, { color: subTextColor }]}>Following</Text>
                            </View>
                            <View style={[styles.statDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }]} />
                            <View style={styles.statItem}>
                                <Text style={[styles.statValue, { color: colors.primary }]}>{formatNumber(profile.posts)}</Text>
                                <Text style={[styles.statLabel, { color: subTextColor }]}>Posts</Text>
                            </View>
                        </View>
                    </GlassCard>

                    {/* Menu Items */}
                    <View style={styles.menuContainer}>
                        {menuItems.map((item, index) => (
                            <TouchableOpacity
                                key={index}
                                activeOpacity={0.7}
                            >
                                <GlassCard style={styles.menuItem as any}>
                                    <View style={[styles.menuIconContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}>
                                        <MaterialCommunityIcons
                                            name={item.icon as any}
                                            size={24}
                                            color={colors.primary}
                                        />
                                    </View>
                                    <View style={styles.menuTextContainer}>
                                        <Text style={[styles.menuTitle, { color: textColor }]}>{item.title}</Text>
                                        <Text style={[styles.menuSubtitle, { color: subTextColor }]}>{item.subtitle}</Text>
                                    </View>
                                    <MaterialCommunityIcons
                                        name="chevron-right"
                                        size={24}
                                        color={subTextColor}
                                    />
                                </GlassCard>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Logout Button */}
                    <TouchableOpacity activeOpacity={0.7}>
                        <GlassCard style={styles.logoutButton as any}>
                            <MaterialCommunityIcons name="logout" size={20} color={colors.error} />
                            <Text style={styles.logoutText}>Logout</Text>
                        </GlassCard>
                    </TouchableOpacity>
                </ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: spacing.xl,
    },
    profileHeader: {
        margin: spacing.md,
        padding: spacing.lg,
        alignItems: 'center',
    },
    profileImage: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: colors.primary,
        marginBottom: spacing.md,
    },
    username: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 4,
    },
    fullName: {
        fontSize: 16,
        fontWeight: '400',
        marginBottom: spacing.sm,
    },
    bio: {
        fontSize: 14,
        fontWeight: '400',
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    statsContainer: {
        flexDirection: 'row',
        padding: spacing.md,
        marginTop: spacing.sm,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        fontWeight: '400',
    },
    menuContainer: {
        paddingHorizontal: spacing.md,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    menuIconContainer: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.md,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    menuTextContainer: {
        flex: 1,
    },
    menuTitle: {
        ...typography.label,
        marginBottom: 2,
    },
    menuSubtitle: {
        ...typography.caption,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: spacing.md,
        marginTop: spacing.md,
        borderWidth: 1,
        borderColor: 'rgba(255, 59, 48, 0.3)',
    },
    logoutText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.error,
        marginLeft: spacing.sm,
    },
});
