import React, { useState, useEffect } from 'react';
import { View, Image, StyleSheet, Dimensions, TouchableOpacity, Text, Linking } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { InstagramStory } from '../types';
import { DownloadService } from '../services/DownloadService';
import { useAppContext } from '../context/AppContext';

const { width, height } = Dimensions.get('window');

export const StoryViewerScreen: React.FC = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const params = route.params as { stories: InstagramStory[], initialIndex: number } | undefined;

    if (!params) {
        // If no params, we can't show anything. Navigate back or return null.
        // On mount, if this happens, we should probably go back.
        useEffect(() => {
            if (navigation.canGoBack()) {
                navigation.goBack();
            }
        }, [navigation]);
        return <View style={{ flex: 1, backgroundColor: 'black' }} />;
    }

    const { stories, initialIndex = 0 } = params;

    const { theme } = useAppContext();

    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const story = stories[currentIndex];

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (story) {
            // Auto advance after 5 seconds for images, or wait for video (handled by OnPlaybackStatusUpdate usually, but simple timer provided for now)
            const duration = story.isVideo ? 15000 : 5000;
            timer = setTimeout(() => {
                goNext();
            }, duration);
        }
        return () => clearTimeout(timer);
    }, [currentIndex]);

    const goNext = () => {
        if (currentIndex < stories.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else {
            navigation.goBack();
        }
    };

    const goPrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        } else {
            navigation.goBack();
        }
    };

    if (!story) return null;

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                {/* Progress Bar (Simple) */}
                <View style={styles.progressContainer}>
                    {stories.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.progressBar,
                                { backgroundColor: index <= currentIndex ? 'white' : 'rgba(255,255,255,0.3)' }
                            ]}
                        />
                    ))}
                </View>

                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => DownloadService.downloadMedia(story.videoUrl || story.imageUrl, story.isVideo ? 'video' : 'image', `story_${story.id}`)}
                        style={{ marginRight: 16 }}
                    >
                        <Ionicons name="download-outline" size={28} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                    >
                        <Ionicons name="close" size={28} color="white" />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            {/* Content */}
            <TouchableOpacity activeOpacity={1} onPress={(e) => {
                const x = e.nativeEvent.locationX;
                if (x < width / 3) goPrev();
                else goNext();
            }} style={styles.touchArea}>
                {story.isVideo && story.videoUrl ? (
                    <Video
                        source={{ uri: story.videoUrl }}
                        style={styles.media}
                        resizeMode={ResizeMode.COVER}
                        shouldPlay={true}
                        isLooping={false}
                        useNativeControls={false}
                    />
                ) : (
                    <Image
                        source={{ uri: story.imageUrl }}
                        style={styles.media}
                        resizeMode="cover"
                    />
                )}
            </TouchableOpacity>
        </View >
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
    },
    safeArea: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        backgroundColor: 'transparent',
    },
    progressContainer: {
        flexDirection: 'row',
        paddingHorizontal: 10,
        paddingTop: 10,
        gap: 4,
    },
    progressBar: {
        flex: 1,
        height: 2,
        borderRadius: 2,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: 16,
    },
    touchArea: {
        flex: 1,
    },
    media: {
        width: width,
        height: height,
    }
});
