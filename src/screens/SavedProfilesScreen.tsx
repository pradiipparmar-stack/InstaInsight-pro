import React, { useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';
import { GlassCard } from '../components/GlassCard';

import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { colors } from '../theme/colors';
import { globalStyles, spacing } from '../theme/styles';
import { LinearGradient } from 'expo-linear-gradient';


export const SavedProfilesScreen: React.FC = () => {
    const navigation = useNavigation();
    const { savedProfiles, theme, setCurrentUsername, setCurrentData } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const scrollY = useRef(new Animated.Value(0)).current;

    const bgColor = isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background);
    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const textStyle = { color: textColor };
    const subTextStyle = { color: subTextColor };

    const handleSelectProfile = (username: string) => {
        setCurrentUsername(username);
        setCurrentData(null); // Clear old data to trigger fetch
        (navigation as any).navigate('Dashboard', { username }); // Pass param
    };

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}  >
            {isGlass ? (
                <DoodleBackground />
            ) : (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#0a0a0a'] as const : ['#f5f7fa', '#c3cfe2'] as const}
                    style={StyleSheet.absoluteFill}
                />
            )}
            <View style={[globalStyles.container, { backgroundColor: 'transparent' }]}>
                <Header
                    title="Saved Profiles"
                    subtitle="Quick Access to Favorites"
                    showBackButton={true}
                    onBackPress={() => navigation.goBack()}
                    scrollY={scrollY}
                />

                {savedProfiles.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="bookmark-outline" size={64} color={colors.textSecondary} />
                        <Text style={[styles.emptyText, subTextStyle]}>No saved profiles yet.</Text>
                    </View>
                ) : (
                    <Animated.FlatList
                        data={savedProfiles}
                        keyExtractor={(item) => item.username}
                        contentContainerStyle={{ padding: 16 }}
                        onScroll={Animated.event(
                            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                            { useNativeDriver: true }
                        )}
                        scrollEventThrottle={16}
                        renderItem={({ item }) => (
                            <GlassCard
                                style={styles.card as any}
                            >
                                <TouchableOpacity
                                    style={{ flexDirection: 'row', alignItems: 'center' }}
                                    onPress={() => handleSelectProfile(item.username)}
                                >
                                    <Image source={{ uri: item.profilePic }} style={styles.avatar} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.name, textStyle]}>{item.fullName}</Text>
                                        <Text style={[styles.username, subTextStyle]}>@{item.username}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </GlassCard>
                        )}
                    />
                )}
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
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
    },
    card: {
        marginBottom: 12,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 16,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    username: {
        fontSize: 14,
    }
});
