import React, { useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, Dimensions, ActivityIndicator, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { DoodleBackground } from '../components/DoodleBackground';
import { Header } from '../components/Header';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '../context/AppContext';
import { InstagramService } from '../services/instagramService'; // Added import
import { colors } from '../theme/colors';
import { globalStyles, spacing } from '../theme/styles';
import { InstagramPost } from '../types';

const { width } = Dimensions.get('window');
const ITEM_SIZE = width / 3;

export const PostsGridScreen: React.FC = () => {
    const navigation = useNavigation();
    const { currentData, setCurrentData, theme, sessionCookies } = useAppContext();
    const scrollY = useRef(new Animated.Value(0)).current;

    // Pagination state
    const [loadingMore, setLoadingMore] = React.useState(false);

    const posts = currentData?.recentPosts || [];

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const bgStyle = { backgroundColor: isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background) };
    const textStyle = { color: isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text) };
    const headerStyle = { borderBottomColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : colors.border) };
    const emptyTextStyle = { color: isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary) };

    const loadMorePosts = async () => {
        if (loadingMore || !currentData?.profile.id || !currentData?.nextMaxId || !sessionCookies) return;

        try {
            setLoadingMore(true);
            console.log(`Pagination: Fetching more posts with cursor: ${currentData.nextMaxId}`);

            const result = await InstagramService.fetchUserFeed(currentData.profile.id, sessionCookies, currentData.nextMaxId);

            if (result.posts.length > 0) {
                const newPosts = [...currentData.recentPosts];
                let addedCount = 0;

                result.posts.forEach(post => {
                    if (!newPosts.find(p => p.id === post.id)) {
                        newPosts.push(post);
                        addedCount++;
                    }
                });

                // Update context with new posts and new cursor
                setCurrentData({
                    ...currentData,
                    recentPosts: newPosts,
                    nextMaxId: result.nextMaxId
                });

                console.log(`Pagination: Added ${addedCount} posts. New cursor: ${result.nextMaxId}`);
            } else {
                // No more posts or error, clear cursor to stop trying? 
                // Maybe keep it if it was just a transient error, but for now let's assume end of list if empty
                if (!result.nextMaxId) {
                    setCurrentData({
                        ...currentData,
                        nextMaxId: undefined
                    });
                }
            }

        } catch (error) {
            console.error('Pagination error:', error);
        } finally {
            setLoadingMore(false);
        }
    };

    const renderItem = ({ item }: { item: InstagramPost }) => (
        <TouchableOpacity
            style={[styles.gridItem, { borderColor: isDark ? '#222' : 'white' }]}
            onPress={() => (navigation as any).navigate('PostDetails', { post: item })}
        >
            <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
            {item.isVideo && (
                <View style={styles.videoBadge}>
                    <MaterialCommunityIcons name="play" size={16} color="white" />
                </View>
            )}
        </TouchableOpacity>
    );

    const renderFooter = () => {
        if (!loadingMore) return <View style={{ height: 20 }} />;
        return (
            <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator size="small" color={colors.primary} />
            </View>
        );
    };

    return (
        <View style={[globalStyles.safeArea, bgStyle]} >
            {!isGlass ? (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#0a0a0a'] as const : ['#f5f7fa', '#c3cfe2'] as const}
                    style={StyleSheet.absoluteFill}
                />
            ) : (
                <DoodleBackground />
            )}
            <Header
                title={`All Posts (${posts.length})`}
                subtitle={currentData ? `@${currentData.profile.username}` : "Recent Posts"}
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
                scrollY={scrollY}
            />

            {/* Login Info Banner */}
            {!sessionCookies && (
                <View style={[styles.infoBanner, { backgroundColor: isGlass ? 'rgba(225, 48, 108, 0.1)' : (isDark ? '#1a1a2e' : '#e3f2fd') }]}>
                    <MaterialCommunityIcons name="information" size={20} color={isDark ? '#64b5f6' : '#1976d2'} />
                    <Text style={[styles.infoBannerText, { color: isDark ? '#90caf9' : '#0d47a1' }]}>
                        💡 Limited to ~12 posts. Login to view hundreds more!
                    </Text>
                </View>
            )}

            <Animated.FlatList
                data={posts}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                numColumns={3}
                contentContainerStyle={styles.listContent}
                onEndReached={loadMorePosts}
                onEndReachedThreshold={0.5}
                ListFooterComponent={renderFooter}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                scrollEventThrottle={16}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, emptyTextStyle]}>No posts found.</Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
    },
    backButton: {
        padding: 4,
    },
    listContent: {
        paddingBottom: spacing.xl,
    },
    gridItem: {
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderWidth: 0.5,
        borderColor: 'white',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    videoBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 20,
        padding: 4,
    },
    infoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        marginHorizontal: 16,
        marginTop: 8,
        marginBottom: 8,
        borderRadius: 8,
        gap: 8,
    },
    infoBannerText: {
        flex: 1,
        fontSize: 13,
        fontWeight: '500',
    },
    emptyContainer: {
        padding: spacing.xl,
        alignItems: 'center',
    },
    emptyText: {
        color: colors.textSecondary,
        fontSize: 16,
    }
});
