import Toast from 'react-native-toast-message';
// @ts-ignore
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';

let MediaLibrary: any;
try {
    MediaLibrary = require('expo-media-library');
} catch (e) {
    console.warn('expo-media-library not found');
}

export class DownloadService {
    static async downloadMedia(url: string, type: 'image' | 'video' = 'image', identifier?: string) {
        console.log('Download requested for:', url);
        try {
            const timestamp = new Date().getTime();
            const ext = type === 'video' ? 'mp4' : 'jpg';
            const name = identifier ? `ig_${identifier}` : `instagram_${timestamp}`;
            const filename = `${name}.${ext}`;
            const fileUri = `${(FileSystem as any).documentDirectory}${filename}`;

            // 1. Download file to app's cache/document directory
            const downloadRes = await FileSystem.downloadAsync(url, fileUri);

            if (downloadRes.status !== 200) {
                throw new Error('Download failed with status ' + downloadRes.status);
            }

            // 2. Try saving to MediaLibrary (Gallery) - Primary for Android
            if (MediaLibrary && Platform.OS !== 'ios') {
                // Request permissions
                const { status } = await MediaLibrary.requestPermissionsAsync();
                if (status === 'granted') {
                    const asset = await MediaLibrary.createAssetAsync(downloadRes.uri);
                    const albumName = 'Instagram Analyzer';
                    const album = await MediaLibrary.getAlbumAsync(albumName);
                    if (album === null) {
                        await MediaLibrary.createAlbumAsync(albumName, asset, false);
                    } else {
                        await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
                    }

                    Toast.show({
                        type: 'success',
                        text1: 'Saved to Gallery! 📸',
                        text2: `Album: ${albumName} • File: ${filename}`,
                        visibilityTime: 4000,
                    });
                    return;
                }
            }

            // 3. Fallback to Sharing (Primary for iOS effectively, or if MediaLibrary fails)
            // iOS users expect the share sheet to "Save Image" or "Save to Files"
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(downloadRes.uri);
            } else {
                Toast.show({
                    type: 'success',
                    text1: 'Downloaded',
                    text2: 'Saved to local storage (Sharing not available)',
                });
            }

        } catch (error: any) {
            console.error('Download error:', error);
            Toast.show({
                type: 'error',
                text1: 'Download Failed',
                text2: error.message || 'Unknown error',
            });
        }
    }

    static async downloadBulkMedia(items: { url: string; type: 'image' | 'video'; identifier: string }[]) {
        if (items.length === 0) return;

        Toast.show({
            type: 'info',
            text1: 'Starting Batch Download',
            text2: `Downloading ${items.length} items...`,
            visibilityTime: 2000,
        });

        let successCount = 0;
        let failCount = 0;

        for (const item of items) {
            try {
                // We use a simplified version of downloadMedia logic without the Alert/Toast per item
                // to avoid spamming the user, but for now we'll just call the existing one
                // and maybe optimize it later if the user finds it too noisy.
                await this.downloadMedia(item.url, item.type, item.identifier);
                successCount++;
            } catch (e) {
                failCount++;
            }
        }

        if (items.length > 1) {
            Toast.show({
                type: successCount === items.length ? 'success' : 'info',
                text1: 'Batch Download Complete',
                text2: `Success: ${successCount} • Failed: ${failCount}`,
                visibilityTime: 4000,
            });
        }
    }
}
