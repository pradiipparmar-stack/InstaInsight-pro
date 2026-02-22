import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, TouchableOpacity } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

interface GlassCardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    contentStyle?: StyleProp<ViewStyle>;
    intensity?: number;
    tint?: 'light' | 'dark' | 'default';
    onPress?: () => void;
    activeOpacity?: number;
}

export const GlassCard: React.FC<GlassCardProps> = ({
    children,
    style,
    contentStyle,
    intensity = 80,
    tint = 'dark',
    onPress,
    activeOpacity = 0.8
}) => {
    const { theme } = useAppContext();
    const isGlass = theme === 'glass';
    const isDark = theme === 'dark' || theme === 'glass';

    const Container = onPress ? TouchableOpacity : View;
    const containerProps = onPress ? { activeOpacity, onPress } : {};

    const flatStyle = StyleSheet.flatten(style) || {};

    const {
        flexDirection,
        justifyContent,
        alignItems,
        flexWrap,
        gap,
        padding,
        paddingHorizontal,
        paddingVertical,
        paddingTop,
        paddingBottom,
        paddingLeft,
        paddingRight,
        ...otherContainerStyles
    } = flatStyle;

    const extractedContentProps = {
        flexDirection,
        justifyContent,
        alignItems,
        flexWrap,
        gap,
        padding,
        paddingHorizontal,
        paddingVertical,
        paddingTop,
        paddingBottom,
        paddingLeft,
        paddingRight,
    };

    return (
        <Container
            style={[
                isGlass ? styles.glassContainer : styles.standardCard,
                {
                    // Always provide a visible background so the card never goes invisible.
                    // For glass, use a semi-transparent dark overlay as the base — BlurView 
                    // layers on top. If BlurView fails to render on Android after a theme 
                    // switch, the card is still visible with this fallback color.
                    backgroundColor: isGlass
                        ? 'rgba(30, 20, 50, 0.55)'
                        : (isDark ? colors.darkCard : colors.cardBackground),
                    borderColor: isGlass ? 'rgba(255,255,255,0.18)' : (isDark ? '#333' : colors.border),
                },
                otherContainerStyles
            ]}
            {...containerProps}
        >
            {/* 
                Use a key tied to `theme` so the BlurView container fully remounts 
                when switching themes. This prevents the Android bug where a re-mounted 
                BlurView inside overflow:hidden renders as completely invisible. 
            */}
            {isGlass && (
                <View key={`blur-${theme}`} style={StyleSheet.absoluteFill} pointerEvents="none">
                    <BlurView
                        intensity={intensity}
                        tint={tint}
                        style={StyleSheet.absoluteFill}
                    />
                    {/* Base Frosting */}
                    <LinearGradient
                        colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)'] as const}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                    />
                    {/* Glossy Sheen */}
                    <LinearGradient
                        colors={['rgba(255, 255, 255, 0.12)', 'transparent', 'transparent'] as const}
                        start={{ x: 0.1, y: 0.1 }}
                        end={{ x: 0.5, y: 0.5 }}
                        style={StyleSheet.absoluteFill}
                    />
                </View>
            )}

            <View style={[styles.content, contentStyle, extractedContentProps]}>
                {children}
            </View>

            {isGlass && (
                <View style={styles.innerBorder} pointerEvents="none" />
            )}
            {isGlass && (
                <View style={styles.outerBorder} pointerEvents="none" />
            )}
        </Container>
    );
};

const styles = StyleSheet.create({
    glassContainer: {
        padding: 16,
        borderRadius: 24,
        overflow: 'hidden',
        position: 'relative',
        borderWidth: 1,
    },
    standardCard: {
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        overflow: 'hidden',
    },
    content: {
        padding: 16,
    },
    innerBorder: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.25)',
        borderTopWidth: 2,
        borderLeftWidth: 2,
        opacity: 0.5,
    },
    outerBorder: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 24,
        borderWidth: 0.5,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
});
