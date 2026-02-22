import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, Dimensions, TouchableOpacity, ActivityIndicator, Alert, Linking, Animated } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Video, ResizeMode } from 'expo-av';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { DoodleBackground } from '../components/DoodleBackground';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '../components/Header';

import { colors } from '../theme/colors';
import { globalStyles, spacing } from '../theme/styles';
import { InstagramPost } from '../types';
import ImageViewing from 'react-native-image-viewing';
import { RootStackParamList } from '../navigation/AppNavigator';
import { GlassCard } from '../components/GlassCard';
import { InstagramService } from '../services/instagramService';
import { DownloadService } from '../services/DownloadService';
import { useAppContext } from '../context/AppContext';

type PostDetailsRouteProp = RouteProp<RootStackParamList, 'PostDetails'>;

const { width } = Dimensions.get('window');

export const PostDetailsScreen: React.FC = () => {
    const route = useRoute<PostDetailsRouteProp>();
    const navigation = useNavigation();
    const { post } = route.params;
    const { sessionCookies, theme } = useAppContext();
    const [imageViewerVisible, setImageViewerVisible] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const scrollY = useRef(new Animated.Value(0)).current;

    // Comments state
    const [comments, setComments] = useState<any[]>([]);
    const [loadingComments, setLoadingComments] = useState(false);

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const bgStyle = { backgroundColor: isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background) };
    const textStyle = { color: isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text) };
    const subTextStyle = { color: isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary) };
    const cardStyle = { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? colors.darkCard : colors.cardBackground) };
    const borderStyle = { borderBottomColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : colors.border) };
    const topBorderStyle = { borderTopColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#222' : colors.cardBackground) };

    useEffect(() => {
        console.log(`PostDetailsScreen effect. PostID: ${post?.id}, Cookies present: ${!!sessionCookies}`);
        if (post && sessionCookies) {
            loadComments();
        } else {
            console.log('Skipping loadComments: Missing post or cookies');
        }
    }, [post, sessionCookies]);

    const loadComments = async () => {
        console.log('loadComments started');
        setLoadingComments(true);
        try {
            const data = await InstagramService.fetchComments(post.id, sessionCookies!);
            console.log(`Comments fetched: ${data.length}`);
            setComments(data);
        } catch (e) {
            console.error('loadComments error:', e);
            // Silent fail or minimal warning
        } finally {
            setLoadingComments(false);
        }
    };

    if (!post) return null;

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
            <Header
                title="Post Details"
                showBackButton={true}
                onBackPress={() => navigation.goBack()}
                scrollY={scrollY}
                rightAction={
                    <TouchableOpacity
                        onPress={() => {
                            if (post.children && post.children.length > 0) {
                                const currentMedia = post.children[currentIndex];
                                DownloadService.downloadMedia(
                                    currentMedia.url,
                                    currentMedia.type,
                                    `${post.shortcode || post.id}_${currentIndex + 1}`
                                );
                            } else {
                                DownloadService.downloadMedia(post.videoUrl || post.image, post.isVideo ? 'video' : 'image', post.shortcode || post.id);
                            }
                        }}
                    >
                        <MaterialCommunityIcons name="download" size={24} color="#fff" />
                    </TouchableOpacity>
                }
            />

            <Animated.ScrollView
                contentContainerStyle={styles.scrollContent}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                scrollEventThrottle={16}
            >
                <View style={[styles.mediaContainer, { backgroundColor: isDark ? '#000' : '#f0f0f0' }]}>
                    {post.children && post.children.length > 0 ? (
                        <ScrollView
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            style={{ width: '100%', height: '100%' }}
                            onMomentumScrollEnd={(e) => {
                                const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
                                setCurrentIndex(newIndex);
                            }}
                        >
                            {post.children.map((child: any, index: number) => (
                                <View key={child.id || index} style={{ width: width, height: width }}>
                                    {child.type === 'video' ? (
                                        <Video
                                            style={styles.media}
                                            source={{ uri: child.url }}
                                            useNativeControls={true}
                                            resizeMode={ResizeMode.CONTAIN}
                                            isLooping={true}
                                        />
                                    ) : (
                                        <TouchableOpacity
                                            activeOpacity={0.95}
                                            onPress={() => setImageViewerVisible(true)}
                                            style={{ width: '100%', height: '100%' }}
                                        >
                                            <Image
                                                source={{ uri: child.url }}
                                                style={styles.media}
                                                resizeMode="contain"
                                            />
                                        </TouchableOpacity>
                                    )}
                                    <View style={[styles.paginationBadge, isGlass && { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 1 }]}>
                                        <Text style={styles.paginationText}>{index + 1} / {post.children!.length}</Text>
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.individualDownloadButton, isGlass && { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 1 }]}
                                        onPress={() => DownloadService.downloadMedia(child.url, child.type, `${post.shortcode || post.id}_${index + 1}`)}
                                    >
                                        <Ionicons name="download-outline" size={18} color="white" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </ScrollView>
                    ) : post.isVideo && post.videoUrl ? (
                        <Video
                            style={styles.media}
                            source={{ uri: post.videoUrl }}
                            useNativeControls={true}
                            resizeMode={ResizeMode.CONTAIN}
                            isLooping={true}
                            shouldPlay={true}
                        />
                    ) : (
                        <TouchableOpacity
                            activeOpacity={0.95}
                            onPress={() => setImageViewerVisible(true)}
                            style={{ width: '100%', height: '100%' }}
                        >
                            <Image
                                source={{ uri: post.image }}
                                style={styles.media}
                                resizeMode="contain"
                            />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Caption & Stats */}
                <View style={styles.detailsContainer}>
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <MaterialCommunityIcons name="heart" size={24} color="#E1306C" />
                            <Text style={[styles.statText, textStyle]}>{post.likes.toLocaleString()} Likes</Text>
                        </View>
                        <View style={styles.statItem}>
                            <MaterialCommunityIcons name="comment" size={24} color={textStyle.color} />
                            <Text style={[styles.statText, textStyle]}>{post.comments.toLocaleString()} Comments</Text>
                        </View>
                    </View>

                    <Text style={[styles.date, subTextStyle]}>{new Date(post.timestamp * 1000).toLocaleString()}</Text>

                    {post.caption ? (
                        <Text style={[styles.caption, textStyle]}>{post.caption}</Text>
                    ) : null}
                </View>

                {/* Comments Section */}
                <View style={[styles.commentsSection, topBorderStyle]}>
                    <Text style={[styles.sectionTitle, textStyle]}>Comments</Text>

                    {!sessionCookies ? (
                        <GlassCard style={styles.loginPrompt as any}>
                            <MaterialCommunityIcons name="lock-outline" size={32} color={subTextStyle.color} />
                            <Text style={[styles.loginText, subTextStyle]}>Login to view comments</Text>
                            <TouchableOpacity
                                style={styles.loginButton}
                                onPress={() => (navigation as any).navigate('Login')}
                            >
                                <Text style={styles.loginButtonText}>Login with Instagram</Text>
                            </TouchableOpacity>
                        </GlassCard>
                    ) : loadingComments ? (
                        <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
                    ) : comments.length === 0 ? (
                        <Text style={[styles.noCommentsText, subTextStyle]}>No comments found or couldn't fetch.</Text>
                    ) : (
                        <View>
                            {comments.map((comment, index) => (
                                <GlassCard key={comment.id || index} style={styles.commentItem as any} contentStyle={{ padding: 12 }}>
                                    <View style={{ flexDirection: 'row' }}>
                                        <Image source={{ uri: comment.user.profilePic }} style={styles.commentAvatar} />
                                        <View style={styles.commentContent}>
                                            <Text style={[styles.commentUsername, textStyle]}>{comment.user.username}</Text>
                                            <Text style={[styles.commentText, textStyle]}>{comment.text}</Text>
                                        </View>
                                        <View style={styles.commentLike}>
                                            <Ionicons name="heart-outline" size={12} color={subTextStyle.color} />
                                            <Text style={[styles.commentLikeText, subTextStyle]}>{comment.likes}</Text>
                                        </View>
                                    </View>
                                </GlassCard>
                            ))}
                        </View>
                    )}
                </View>

            </Animated.ScrollView>

            <ImageViewing
                images={post.children && post.children.length > 0
                    ? post.children.filter((c: any) => c.type === 'image').map((c: any) => ({ uri: c.url }))
                    : [{ uri: post.image }]
                }
                imageIndex={0}
                visible={imageViewerVisible}
                onRequestClose={() => setImageViewerVisible(false)}
                doubleTapToZoomEnabled={true}
                swipeToCloseEnabled={false}
                HeaderComponent={({ imageIndex }: { imageIndex: number }) => {
                    const insets = useSafeAreaInsets();
                    return (
                        <View style={{ alignItems: 'flex-end', padding: 16, marginTop: insets.top }}>
                            <TouchableOpacity onPress={() => setImageViewerVisible(false)} style={{ padding: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20 }}>
                                <Ionicons name="close" size={24} color="white" />
                            </TouchableOpacity>
                        </View>
                    );
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
    },
    scrollContent: {
        paddingBottom: spacing.xl,
    },
    mediaContainer: {
        width: width,
        height: width, // Square container usually, or aspect ratio
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    media: {
        width: '100%',
        height: '100%',
    },
    paginationBadge: {
        position: 'absolute',
        top: 16,
        right: 16,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    paginationText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    individualDownloadButton: {
        position: 'absolute',
        bottom: 16,
        right: 16,
        backgroundColor: 'rgba(0,0,0,0.6)',
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailsContainer: {
        padding: spacing.md,
    },
    statsRow: {
        flexDirection: 'row',
        marginBottom: spacing.md,
        gap: spacing.lg,
    },
    statItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    date: {
        color: colors.textSecondary,
        fontSize: 12,
        marginBottom: spacing.sm,
    },
    caption: {
        fontSize: 14,
        color: colors.text,
        lineHeight: 20,
    },
    commentsSection: {
        padding: spacing.md,
        borderTopWidth: 8,
        borderTopColor: colors.cardBackground, // Will be overridden in component
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: spacing.sm,
    },
    loginPrompt: {
        alignItems: 'center',
        padding: spacing.xl,
        backgroundColor: colors.cardBackground,
        // /borderRadius: 8,
    },
    loginText: {
        marginVertical: spacing.sm,
        color: colors.textSecondary,
    },
    loginButton: {
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: 20,
    },
    loginButtonText: {
        color: 'white',
        fontWeight: '600',
    },
    commentItem: {
        flexDirection: 'row',
        marginBottom: spacing.md,
    },
    commentAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: spacing.sm,
    },
    commentContent: {
        flex: 1,
    },
    commentUsername: {
        fontWeight: 'bold',
        fontSize: 13,
        marginBottom: 2,
    },
    commentText: {
        fontSize: 13,
        lineHeight: 18,
    },
    commentLike: {
        alignItems: 'center',
        marginLeft: spacing.sm,
    },
    commentLikeText: {
        fontSize: 10,
        color: colors.textSecondary,
    },
    noCommentsText: {
        fontStyle: 'italic',
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 10,
    },
    // ... items ...
});
