import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { InstagramPost } from '../types';
import { DownloadService } from '../services/DownloadService';

interface PostCardProps {
    post: InstagramPost;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.7; // 70% of screen width for carousel feel

import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { useAppContext } from '../context/AppContext';
import { GlassCard } from './GlassCard';

export const PostCard: React.FC<PostCardProps> = ({ post }) => {
    const navigation = useNavigation();
    const { theme } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';

    const cardColor = isGlass ? colors.glassCard : (isDark ? colors.darkCard : colors.cardBackground);
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? colors.darkTextSecondary : colors.textSecondary);

    const handlePress = () => {
        // Navigate to details
        (navigation as any).navigate('PostDetails', { post });
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleDateString();
    };

    const CardContent = (
        <>
            {/* Image/Video Thumbnail */}
            <View style={styles.imageContainer}>
                <Image source={{ uri: post.image }} style={styles.image} resizeMode="cover" />
                {post.isVideo && (
                    <View style={styles.videoBadge}>
                        <MaterialCommunityIcons name="play" size={16} color="white" />
                    </View>
                )}
                {post.children && post.children.length > 0 && (
                    <View style={styles.carouselBadge}>
                        <MaterialCommunityIcons name="layers" size={12} color="white" />
                        <Text style={styles.carouselBadgeText}>{post.children.length}</Text>
                    </View>
                )}
            </View>

            {/* Stats Overlay */}
            <View style={styles.statsContainer}>
                <View style={styles.stat}>
                    <MaterialCommunityIcons name="heart" size={16} color={textColor} />
                    <Text style={[styles.statText, { color: textColor }]}>{post.likes.toLocaleString()}</Text>
                </View>
                <View style={styles.stat}>
                    <MaterialCommunityIcons name="comment" size={16} color={textColor} />
                    <Text style={[styles.statText, { color: textColor }]}>{post.comments.toLocaleString()}</Text>
                </View>
                {post.isVideo && (
                    <View style={styles.stat}>
                        <MaterialCommunityIcons name="eye" size={16} color={textColor} />
                        <Text style={[styles.statText, { color: textColor }]}>{post.videoViews?.toLocaleString() || 0}</Text>
                    </View>
                )}
                <TouchableOpacity
                    onPress={() => {
                        if (post.children && post.children.length > 0) {
                            (navigation as any).navigate('PostDetails', { post });
                            Toast.show({
                                type: 'info',
                                text1: 'Multi-post detected',
                                text2: 'Swipe and save individual items in details screen',
                                visibilityTime: 3000
                            });
                        } else {
                            DownloadService.downloadMedia(post.videoUrl || post.image, post.isVideo ? 'video' : 'image', post.shortcode || post.id);
                        }
                    }}
                >
                    <MaterialCommunityIcons name="download" size={16} color={textColor} />
                </TouchableOpacity>
            </View>

            {/* Caption */}
            <Text style={[styles.date, { color: subTextColor }]}>{formatDate(post.timestamp)}</Text>
            <Text style={[styles.caption, { color: textColor }]} numberOfLines={2}>
                {post.caption}
            </Text>
        </>
    );

    if (isGlass) {
        return (
            <GlassCard style={styles.card as any} onPress={handlePress} activeOpacity={0.9}>
                {CardContent}
            </GlassCard>
        );
    }

    return (
        <TouchableOpacity style={[styles.card, { backgroundColor: cardColor, borderColor: isDark ? '#333' : colors.border }]} onPress={handlePress} activeOpacity={0.9}>
            {CardContent}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        width: CARD_WIDTH,
        marginRight: 12,
    },
    glassContainer: {
        padding: 10,
    },
    card: {
        width: CARD_WIDTH,
        //borderRadius: 12,
        marginRight: 12,
        padding: 10,
    },
    imageContainer: {
        width: '100%',
        height: CARD_WIDTH, // Square aspect for simplicity
        borderRadius: 8,
        overflow: 'hidden',
        marginBottom: 8,
        position: 'relative',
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
    carouselBadge: {
        position: 'absolute',
        top: 8,
        left: 8,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 12,
        paddingHorizontal: 6,
        paddingVertical: 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    carouselBadgeText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    statsContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 6,
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text,
    },
    date: {
        fontSize: 10,
        color: colors.textSecondary,
        marginBottom: 2,
    },
    caption: {
        fontSize: 12,
        color: colors.text,
        lineHeight: 16,
    },
});
