import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography, spacing } from '../theme/styles';
import { useAppContext } from '../context/AppContext';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Animated } from 'react-native';

interface HeaderProps {
    title: string;
    subtitle?: string;
    showBackButton?: boolean;
    onBackPress?: () => void;
    rightAction?: React.ReactNode;
    scrollY?: Animated.Value;
}

export const Header: React.FC<HeaderProps> = ({
    title,
    subtitle,
    showBackButton = false,
    onBackPress,
    rightAction,
    scrollY,
}) => {
    const insets = useSafeAreaInsets();
    const { theme } = useAppContext();
    const isGlass = theme === 'glass';
    const isDark = theme === 'dark' || theme === 'glass';

    const backgroundOpacity = scrollY ? scrollY.interpolate({
        inputRange: [0, 50],
        outputRange: [0, 1],
        extrapolate: 'clamp',
    }) : 1;
    const textColor = (isGlass || backgroundOpacity == 0) ? colors.glassText : '#fff';

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: backgroundOpacity }]}>
                <LinearGradient
                    colors={isGlass ? ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'] as const : colors.purplePinkGradient}
                    style={[StyleSheet.absoluteFill, isGlass && { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' }]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />
            </Animated.View>

            <View style={styles.content}>
                {showBackButton && (
                    <MaterialCommunityIcons
                        name="arrow-left"
                        size={24}
                        color={textColor}
                        onPress={onBackPress}
                        style={styles.backButton}
                    />
                )}
                <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: textColor }]}>{title}</Text>
                    {subtitle && <Text style={[styles.subtitle, { color: isGlass ? colors.darkTextSecondary : 'rgba(255, 255, 255, 0.9)' }]}>{subtitle}</Text>}
                </View>
                {rightAction && <View style={styles.rightAction}>{rightAction}</View>}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingTop: 0, // Let SafeAreaView handle this
        paddingBottom: spacing.md,
        paddingHorizontal: spacing.md,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        marginRight: spacing.md,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#fff',
    },
    subtitle: {
        fontSize: 14,
        fontWeight: '400',
        color: 'rgba(255, 255, 255, 0.9)',
        marginTop: 4,
    },
    rightAction: {
        marginLeft: spacing.md,
    },
});
