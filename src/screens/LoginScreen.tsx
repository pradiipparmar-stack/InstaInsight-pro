import React, { useRef, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, Platform, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '../context/AppContext';
import { DoodleBackground } from '../components/DoodleBackground';
import { LinearGradient } from 'expo-linear-gradient';

export const LoginScreen: React.FC = () => {
    const navigation = useNavigation();
    const webviewRef = useRef<WebView>(null);
    const [isLoading, setIsLoading] = useState(true);
    const { setIsLoggedIn, setSessionCookies, theme } = useAppContext();

    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const bgStyle = { backgroundColor: isGlass ? colors.glassBackground : (isDark ? colors.darkBackground : colors.background) };
    const headerStyle = { borderBottomColor: isGlass ? 'rgba(255,255,255,0.1)' : (isDark ? '#333' : '#eee'), backgroundColor: isGlass ? 'transparent' : (isDark ? colors.darkCard : colors.background) };
    const iconColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);

    const handleNavigationStateChange = async (navState: any) => {
        const { url } = navState;
        if (url.includes('instagram.com/') && !url.includes('/accounts/login')) {
            const cookieScript = `
                window.ReactNativeWebView.postMessage(document.cookie);
            `;
            webviewRef.current?.injectJavaScript(cookieScript);
        }
    };

    const handleMessage = async (event: any) => {
        const cookies = event.nativeEvent.data;
        if (cookies && cookies.includes('ds_user_id')) {
            console.log('Cookies extracted:', cookies);

            if (!cookies.includes('sessionid')) {
                Alert.alert('Login Warning', 'Session ID cookie is missing. Some features (like comments) may not work. Please try logging in again.');
            }

            setSessionCookies(cookies);
            setIsLoggedIn(true);
            Alert.alert('Success', 'Logged in successfully!');
            navigation.goBack();
        }
    };

    const insets = useSafeAreaInsets();

    if (Platform.OS === 'web') {
        return (
            <View style={[styles.container, bgStyle, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: iconColor }}>Instagram Login</Text>
                <Text style={{ marginBottom: 20, textAlign: 'center', color: iconColor }}>
                    Web login is simulating a native WebView. For this demo, simply click below to continue.
                </Text>
                <TouchableOpacity
                    style={{ backgroundColor: colors.primary, padding: 15, borderRadius: 8 }}
                    onPress={() => {
                        setIsLoggedIn(true);
                    }}
                >
                    <Text style={{ color: 'white', fontWeight: 'bold' }}>Simulate Login</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={[styles.container, bgStyle, { paddingTop: insets.top }]}>
            {!isGlass ? (
                <LinearGradient
                    colors={isDark ? ['#1a1a1a', '#0a0a0a'] as const : ['#f5f7fa', '#c3cfe2'] as const}
                    style={StyleSheet.absoluteFill}
                />
            ) : (
                <DoodleBackground />
            )}
            {/* Header */}
            <View style={[styles.header, headerStyle]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
                    <Ionicons name="close" size={28} color={iconColor} />
                </TouchableOpacity>
                <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: iconColor }}>InstaSpot Login</Text>
                </View>
            </View>

            <WebView
                ref={webviewRef}
                source={{ uri: 'https://www.instagram.com/accounts/login/' }}
                style={styles.webview}
                onLoadStart={() => setIsLoading(true)}
                onLoadEnd={() => setIsLoading(false)}
                onNavigationStateChange={handleNavigationStateChange}
                onMessage={handleMessage}
                incognito={true}
                sharedCookiesEnabled={false}
                thirdPartyCookiesEnabled={false}
                userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            />

            {isLoading && (
                <View style={[styles.loadingOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.8)' }]}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        borderBottomWidth: 1,
    },
    closeButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    webview: {
        flex: 1,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    }
});
