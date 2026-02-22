import React, { useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, Alert, Linking, Share, Dimensions, Animated } from 'react-native';
import { DoodleBackground } from '../components/DoodleBackground';
import { GlassCard } from '../components/GlassCard';
import { Header } from '../components/Header';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';
import { globalStyles, spacing } from '../theme/styles';

export const SettingsScreen: React.FC = () => {
    const navigation = useNavigation();
    const {
        isLoggedIn,
        setIsLoggedIn,
        setSessionCookies,
        currentUsername,
        theme,
        toggleTheme,
        setTheme,
        currentData,
        clearAllData
    } = useAppContext();
    const scrollY = useRef(new Animated.Value(0)).current;

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout? This will clear your session cookies.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: () => {
                        setIsLoggedIn(false);
                        setSessionCookies('');
                        // Optional: Clear AsyncStorage
                    }
                }
            ]
        );
    };

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    return (
        <View style={[globalStyles.safeArea, { backgroundColor: bgColor }]}>
            {isGlass && <DoodleBackground />}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                {/* Header using shared component for status bar padding and consistency */}
                <Header title="Settings" scrollY={scrollY} />

                <Animated.ScrollView
                    contentContainerStyle={[styles.content, { paddingBottom: 100 }]}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                >

                    {/* Account Section */}
                    <GlassCard style={styles.section as any}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>ACCOUNT</Text>

                        {isLoggedIn ? (
                            <View style={styles.row}>
                                <View style={styles.rowIcon}>
                                    <MaterialCommunityIcons name="account-check" size={24} color={colors.success} />
                                </View>
                                <View style={styles.rowContent}>
                                    <Text style={[styles.rowTitle, { color: textColor }]}>Logged In</Text>
                                    <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                        Using cookies for {currentUsername || 'User'}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={handleLogout} style={styles.actionButton}>
                                    <Text style={{ color: colors.error, fontWeight: '600' }}>Logout</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity style={styles.row} onPress={() => (navigation as any).navigate('Login')}>
                                <View style={styles.rowIcon}>
                                    <MaterialCommunityIcons name="login" size={24} color={colors.primary} />
                                </View>
                                <View style={styles.rowContent}>
                                    <Text style={[styles.rowTitle, { color: textColor }]}>Login with Instagram</Text>
                                    <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                        Unlock full features (Stories, Comments)
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={subTextColor} />
                            </TouchableOpacity>
                        )}
                    </GlassCard>

                    {/* Appearance Section */}
                    <GlassCard style={styles.section as any}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>APPEARANCE</Text>

                        <View style={styles.row}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="theme-light-dark" size={24} color={colors.primary} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Theme</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Choose your interface style
                                </Text>
                            </View>
                        </View>
                        <View style={styles.themeSelector}>
                            <TouchableOpacity
                                style={[styles.themeChip, theme === 'light' && styles.themeChipActive]}
                                onPress={() => setTheme('light')}
                            >
                                <Ionicons name="sunny" size={16} color={theme === 'light' ? '#fff' : subTextColor} />
                                <Text style={[styles.themeChipText, { color: theme === 'light' ? '#fff' : subTextColor }]}>Light</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.themeChip, theme === 'dark' && styles.themeChipActive]}
                                onPress={() => setTheme('dark')}
                            >
                                <Ionicons name="moon" size={16} color={theme === 'dark' ? '#fff' : subTextColor} />
                                <Text style={[styles.themeChipText, { color: theme === 'dark' ? '#fff' : subTextColor }]}>Dark</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.themeChip,
                                    theme === 'glass' && styles.themeChipActive,
                                    theme === 'glass' && {
                                        backgroundColor: 'rgba(255,255,255,0.1)',
                                        borderColor: 'rgba(255,255,255,0.2)',
                                        borderWidth: 1
                                    }
                                ]}
                                onPress={() => setTheme('glass')}
                            >
                                <Ionicons name="sparkles" size={16} color={theme === 'glass' ? '#fff' : subTextColor} />
                                <Text style={[styles.themeChipText, { color: theme === 'glass' ? '#fff' : subTextColor }]}>Glass</Text>
                            </TouchableOpacity>
                        </View>
                    </GlassCard>

                    {/* Notifications Section */}
                    <GlassCard style={styles.section as any}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>NOTIFICATIONS</Text>

                        <View style={styles.row}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="bell" size={24} color={colors.primary} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Push Notifications</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Get notified about new insights
                                </Text>
                            </View>
                            <Switch
                                value={true}
                                trackColor={{ false: colors.border, true: colors.primary }}
                            />
                        </View>

                        <View style={styles.row}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="email" size={24} color={colors.info} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Email Updates</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Weekly analytics summary
                                </Text>
                            </View>
                            <Switch
                                value={false}
                                trackColor={{ false: colors.border, true: colors.primary }}
                            />
                        </View>
                    </GlassCard>

                    {/* Data & Privacy Section */}
                    <GlassCard style={styles.section as any}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>DATA & PRIVACY</Text>

                        <TouchableOpacity style={styles.row} onPress={() => {
                            Alert.alert(
                                'Clear Cache',
                                'Are you sure you want to clear all app data? You will be logged out and all saved data will be removed.',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'Clear All',
                                        style: 'destructive',
                                        onPress: async () => {
                                            await clearAllData();
                                            Alert.alert('Success', 'App data cleared successfully.');
                                        }
                                    }
                                ]
                            );
                        }}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="broom" size={24} color={colors.warning} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Clear Cache</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Free up storage space & Reset
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={subTextColor} />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.row} onPress={() => {
                            if (!currentData) {
                                Alert.alert('No Data', 'No analytics data available to export.');
                                return;
                            }
                            Alert.alert(
                                'Export Data',
                                'Choose export format:',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'PDF Report',
                                        onPress: async () => {
                                            try {
                                                const { exportToPDF } = require('../utils/pdfGenerator');
                                                await exportToPDF(currentData);
                                            } catch (e) {
                                                Alert.alert('Error', 'Failed to generate PDF');
                                            }
                                        }
                                    },
                                    {
                                        text: 'JSON File',
                                        onPress: async () => {
                                            try {
                                                await Share.share({
                                                    message: JSON.stringify(currentData, null, 2),
                                                    title: `Export - ${currentData.profile.username}`
                                                });
                                            } catch (e) {
                                                Alert.alert('Error', (e as any).message || 'Failed to export data.');
                                            }
                                        }
                                    }
                                ]
                            );
                        }}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="download" size={24} color={colors.success} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Export Data</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Download to PDF or JSON
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={subTextColor} />
                        </TouchableOpacity>
                    </GlassCard>

                    {/* Help & Support Section */}
                    <GlassCard style={styles.section as any}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>HELP & SUPPORT</Text>

                        <TouchableOpacity style={styles.row} onPress={() => (navigation as any).navigate('Feedback')}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="message-alert" size={24} color={colors.primary} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Send Feedback</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Report bugs or suggest features
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={subTextColor} />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.row} onPress={() => (navigation as any).navigate('HelpCenter')}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="help-circle" size={24} color={colors.info} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Help Center</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    FAQs and tutorials
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={subTextColor} />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.row} onPress={() => Linking.openURL('mailto:pradiip_parmar@gmail.com')}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="phone" size={24} color={colors.success} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Contact Us</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Get in touch with support
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color={subTextColor} />
                        </TouchableOpacity>
                    </GlassCard>

                    {/* About Section */}
                    <GlassCard style={styles.section as any}>
                        <Text style={[styles.sectionLabel, { color: subTextColor }]}>ABOUT</Text>

                        <View style={styles.row}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="information" size={24} color={colors.info} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Version</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>1.0.0 (Beta)</Text>
                            </View>
                        </View>

                        <View style={styles.row}>
                            <View style={styles.rowIcon}>
                                <MaterialCommunityIcons name="github" size={24} color={textColor} />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={[styles.rowTitle, { color: textColor }]}>Instagram Analyzer</Text>
                                <Text style={[styles.rowSubtitle, { color: subTextColor }]}>
                                    Pradip Parmar
                                </Text>
                            </View>
                        </View>
                    </GlassCard>
                </Animated.ScrollView>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    content: {
        padding: spacing.md,
    },
    section: {
        //borderRadius: 12,
        //padding: spacing.md,
        marginBottom: spacing.lg,
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    sectionLabel: {
        fontSize: 12,
        fontWeight: '700',
        marginBottom: spacing.md,
        letterSpacing: 1,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    rowIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    rowContent: {
        flex: 1,
    },
    rowTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    rowSubtitle: {
        fontSize: 12,
        marginTop: 2,
    },
    actionButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: 'rgba(255, 68, 68, 0.1)',
        borderRadius: 16,
    },
    themeSelector: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 10,
    },
    themeChip: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 4,
    },
    themeChipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    themeChipText: {
        fontSize: 12,
        fontWeight: '600',
    },
});
