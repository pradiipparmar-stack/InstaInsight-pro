import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator, Linking, Keyboard, TouchableWithoutFeedback, Animated, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { globalStyles, borderRadius, spacing } from '../theme/styles';
import { colors } from '../theme/colors';
import { Header } from '../components/Header';
import { InstagramService } from '../services/instagramService';
import { DownloadService } from '../services/DownloadService';
import { useAppContext } from '../context/AppContext';
import { config } from '../config';
import { Video, ResizeMode } from 'expo-av';
import { GlassCard } from '../components/GlassCard';
import { DoodleBackground } from '../components/DoodleBackground';
import { useNavigation, useRoute } from '@react-navigation/native';

export const DownloaderScreen: React.FC = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { theme } = useAppContext();
    // Use the download-only cookie — completely separate from the main profile session
    const [url, setUrl] = useState((route.params as any)?.url || '');
    const [loading, setLoading] = useState(false);
    const [media, setMedia] = useState<any>(null);
    const scrollY = useRef(new Animated.Value(0)).current;

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const bgColors = isGlass ? [colors.glassBackground, colors.glassBackground] : (isDark ? ['#1a1a1a', '#000000'] : ['#ffffff', '#f0f0f5']);
    const textColor = isGlass ? colors.glassText : (isDark ? '#fff' : '#000');
    const subTextColor = isGlass ? colors.darkTextSecondary : (isDark ? '#aaa' : '#666');

    const handlePaste = async () => {
        const text = await Clipboard.getStringAsync();
        if (text) setUrl(text);
    };

    const handleFetch = async () => {
        if (!url.trim()) return Alert.alert('Error', 'Please enter a valid Instagram URL');
        Keyboard.dismiss();
        setLoading(true);
        setMedia(null);
        try {
            const result = await InstagramService.fetchMediaByUrl(url, config.DOWNLOAD_SESSION_COOKIE || undefined);
            setMedia(result);
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to fetch media');
        } finally {
            setLoading(false);
        }
    };

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={{ flex: 1 }}>
                <LinearGradient colors={bgColors as any} style={globalStyles.container}>
                    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                        <Header
                            title="Media Downloader"
                            subtitle={media ? `Media from @${media.owner.username}` : "Save Reels, Stories, & Posts in HD"}
                            showBackButton={true}
                            onBackPress={() => navigation.goBack()}
                            scrollY={scrollY}
                        />

                        {isGlass && <DoodleBackground />}

                        <Animated.ScrollView
                            contentContainerStyle={styles.content}
                            showsVerticalScrollIndicator={false}
                            onScroll={Animated.event(
                                [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                                { useNativeDriver: true }
                            )}
                            scrollEventThrottle={16}
                        >
                            {/* Input Section */}
                            <GlassCard style={styles.inputCard}>
                                <Text style={[styles.label, { color: subTextColor }]}>Paste Instagram Link</Text>
                                <View style={[styles.inputContainer, { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#000' : '#f5f5f5'), borderColor: isGlass ? colors.glassBorder : (isDark ? '#333' : '#e0e0e0') }]}>
                                    <Ionicons name="link" size={20} color={colors.primary} />
                                    <TextInput
                                        style={[styles.input, { color: textColor }]}
                                        placeholder="https://instagram.com/p/..."
                                        placeholderTextColor={subTextColor}
                                        value={url}
                                        onChangeText={setUrl}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                    />
                                    {url.length > 0 ? (
                                        <TouchableOpacity onPress={() => setUrl('')}>
                                            <Ionicons name="close-circle" size={20} color={subTextColor} />
                                        </TouchableOpacity>
                                    ) : (
                                        <TouchableOpacity onPress={handlePaste}>
                                            <Text style={{ color: colors.primary, fontWeight: '600' }}>PASTE</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>

                                <TouchableOpacity onPress={handleFetch} disabled={loading} activeOpacity={0.8}>
                                    <LinearGradient
                                        colors={['#833AB4', '#E1306C', '#F77737']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.gradientButton}
                                    >
                                        {loading ? (
                                            <ActivityIndicator color="white" />
                                        ) : (
                                            <Text style={styles.buttonText}>Fetch Media</Text>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            </GlassCard>

                            {/* Result Section */}
                            {media && (
                                <GlassCard style={styles.resultCard}>
                                    <View style={styles.userRow}>
                                        <Image source={{ uri: media.owner.profilePic }} style={styles.avatar} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.username, { color: textColor }]}>{media.owner.username}</Text>
                                            <Text style={[styles.timestamp, { color: subTextColor }]}>
                                                {new Date(media.timestamp * 1000).toLocaleDateString()} • {media.likes.toLocaleString()} likes
                                            </Text>
                                        </View>
                                        <Ionicons name={media.type === 'video' ? "videocam" : "image"} size={20} color={subTextColor} />
                                    </View>

                                    <View style={styles.multimediaContainer}>
                                        {media.children ? (
                                            media.children.map((child: any, index: number) => (
                                                <View key={child.id || index} style={[styles.mediaItem, { backgroundColor: isGlass ? 'rgba(255,255,255,0.05)' : (isDark ? '#222' : '#f9f9f9'), borderColor: isGlass ? 'rgba(255,255,255,0.1)' : 'transparent', borderWidth: isGlass ? 1 : 0 }]}>
                                                    <View style={styles.mediaPreview}>
                                                        {child.type === 'video' ? (
                                                            <Video
                                                                style={styles.thumbnail}
                                                                source={{ uri: child.url }}
                                                                useNativeControls
                                                                resizeMode={ResizeMode.CONTAIN}
                                                                isLooping
                                                            />
                                                        ) : (
                                                            <Image source={{ uri: child.url }} style={styles.thumbnail} resizeMode="contain" />
                                                        )}
                                                        <View style={styles.indexBadge}>
                                                            <Text style={styles.indexText}>{index + 1}</Text>
                                                        </View>
                                                    </View>
                                                    <TouchableOpacity
                                                        onPress={() => DownloadService.downloadMedia(child.url, child.type, `${media.shortcode}_${index + 1}`)}
                                                        style={styles.smallDownloadButton}
                                                    >
                                                        <Ionicons name="download-outline" size={18} color="#fff" />
                                                        <Text style={styles.smallDownloadText}>Save</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            ))
                                        ) : (
                                            <View style={styles.singleMediaWrapper}>
                                                {media.type === 'video' ? (
                                                    <Video
                                                        style={styles.media}
                                                        source={{ uri: media.url }}
                                                        useNativeControls
                                                        resizeMode={ResizeMode.CONTAIN}
                                                        isLooping
                                                        shouldPlay
                                                    />
                                                ) : (
                                                    <Image source={{ uri: media.url }} style={styles.media} resizeMode="contain" />
                                                )}
                                            </View>
                                        )}
                                    </View>

                                    <Text style={[styles.caption, { color: textColor }]} numberOfLines={2}>
                                        {media.caption}
                                    </Text>

                                    {media.children ? (
                                        <View style={{ marginTop: 10 }}>
                                            <Text style={{ color: subTextColor, fontSize: 12, textAlign: 'center', fontStyle: 'italic' }}>
                                                Check individual items above to save them to your gallery
                                            </Text>
                                        </View>
                                    ) : (
                                        <TouchableOpacity onPress={() => DownloadService.downloadMedia(media.url, media.type, media.shortcode || `download_${media.timestamp}`)} activeOpacity={0.8}>
                                            <View style={[styles.downloadButton, { backgroundColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : '#000'), borderColor: isGlass ? 'rgba(255,255,255,0.2)' : 'transparent', borderWidth: isGlass ? 1 : 0 }]}>
                                                <Ionicons name="download-outline" size={20} color="#fff" />
                                                <Text style={styles.downloadText}>Download {media.type === 'video' ? 'Video' : 'Image'}</Text>
                                            </View>
                                        </TouchableOpacity>
                                    )}
                                </GlassCard>
                            )}
                        </Animated.ScrollView>
                    </View>
                </LinearGradient>
            </View>
        </TouchableWithoutFeedback>
    );
};

const styles = StyleSheet.create({
    content: {
        padding: spacing.md,
        gap: spacing.lg,
    },
    inputCard: {
        //padding: spacing.lg,
        //borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: spacing.sm,
        marginLeft: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: spacing.md,
        height: 50,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    input: {
        flex: 1,
        fontSize: 16,
        height: '100%',
    },
    gradientButton: {
        height: 50,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
        letterSpacing: 0.5,
    },
    resultCard: {
        padding: spacing.md,
        borderRadius: 16,
        overflow: 'hidden',
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.1)',
    },
    username: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    timestamp: {
        fontSize: 12,
    },
    caption: {
        fontSize: 13,
        marginBottom: spacing.lg,
        lineHeight: 18,
    },
    downloadButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        height: 48,
        borderRadius: 12,
        gap: spacing.sm,
    },
    downloadText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 15,
    },
    multimediaContainer: {
        width: '100%',
        gap: spacing.md,
        marginBottom: spacing.md,
    },
    mediaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 12,
        gap: 12,
    },
    mediaPreview: {
        width: 80,
        height: 80,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: '#000',
        position: 'relative',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    indexBadge: {
        position: 'absolute',
        top: 4,
        left: 4,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 4,
        width: 18,
        height: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    indexText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    smallDownloadButton: {
        flex: 1,
        height: 40,
        backgroundColor: '#333',
        borderRadius: 8,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
    },
    smallDownloadText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    singleMediaWrapper: {
        width: '100%',
        height: 350,
        backgroundColor: '#000',
        borderRadius: 12,
        overflow: 'hidden',
    },
    media: {
        width: '100%',
        height: '100%',
    }
});
