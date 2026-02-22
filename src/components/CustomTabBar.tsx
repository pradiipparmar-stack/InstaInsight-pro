import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Dimensions, Platform, Animated, LayoutChangeEvent } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

const { width } = Dimensions.get('window');

export const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
    const { theme } = useAppContext();
    const insets = useSafeAreaInsets();
    const isGlass = theme === 'glass';
    const isDark = theme === 'dark' || theme === 'glass';

    // Animation for the "Spotlight"
    const [layout, setLayout] = useState({ width: 0, height: 0 });
    const tabWidth = layout.width / state.routes.length;
    const translateX = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (tabWidth > 0) {
            Animated.spring(translateX, {
                toValue: state.index * tabWidth,
                useNativeDriver: true,
                friction: 6,
                tension: 80
            }).start();
        }
    }, [state.index, tabWidth]);

    const onLayout = (e: LayoutChangeEvent) => {
        setLayout(e.nativeEvent.layout);
    };

    const TabButton = ({ route, index, isFocused }: any) => {
        const { options } = descriptors[route.key];

        const onPress = () => {
            const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
            }
        };

        let iconName: any = 'circle';
        if (route.name === 'Dashboard') iconName = isFocused ? 'home' : 'home-outline';
        if (route.name === 'Analytics') iconName = isFocused ? 'stats-chart' : 'stats-chart-outline';
        if (route.name === 'Insights') iconName = isFocused ? 'bulb' : 'bulb-outline';
        if (route.name === 'History') iconName = isFocused ? 'time' : 'time-outline';
        if (route.name === 'Followers') iconName = isFocused ? 'people' : 'people-outline';
        if (route.name === 'Settings') iconName = isFocused ? 'settings' : 'settings-outline';

        const activeColor = isGlass ? '#fff' : (isDark ? colors.primary : colors.primary);
        const inactiveColor = isGlass ? 'rgba(255,255,255,0.5)' : '#999';

        return (
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                style={styles.tabButton}
                activeOpacity={0.8}
            >
                <Animated.View style={[
                    {
                        transform: [{ scale: isFocused ? 1.1 : 1 }],
                        opacity: isFocused ? 1 : 0.7
                    }
                ]}>
                    <Ionicons
                        name={iconName}
                        size={24}
                        color={isFocused ? activeColor : inactiveColor}
                    />
                </Animated.View>
            </TouchableOpacity>
        );
    };



    if (isGlass) {
        return (
            <View style={paths.floatingWrapper} pointerEvents="box-none">
                <View style={[styles.floatingContainer, { bottom: insets.bottom > 0 ? insets.bottom : 20 }]} onLayout={onLayout}>
                    <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />
                    {/* Background dark gradient */}
                    <LinearGradient
                        colors={['rgba(20,20,30,0.6)', 'rgba(20,20,30,0.8)']}
                        style={StyleSheet.absoluteFill}
                    />

                    {/* Border Gradient */}
                    <View style={styles.borderContainer}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.05)']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                        />
                    </View>

                    {/* Moving Spotlight / Active Background */}
                    {tabWidth > 0 && (
                        <Animated.View
                            style={[
                                styles.spotlight,
                                {
                                    width: tabWidth * 0.6, // Smaller than full tab width
                                    left: (tabWidth - (tabWidth * 0.6)) / 2, // Center in tab slot
                                    transform: [{ translateX }]
                                }
                            ]}
                        >
                            <LinearGradient
                                colors={[colors.primary, '#8e44ad']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={{ flex: 1, borderRadius: 12 }}
                            />
                            {/* Glow */}
                            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary, opacity: 0.4, borderRadius: 12, shadowColor: colors.primary, shadowOpacity: 0.8, shadowRadius: 10, }]} />
                        </Animated.View>
                    )}

                    <View style={styles.content}>
                        {state.routes.map((route, index) => (
                            <TabButton key={route.key} route={route} index={index} isFocused={state.index === index} />
                        ))}
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={[
            styles.standardContainer,
            {
                backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
                borderTopColor: isDark ? '#333' : '#eee',
                marginBottom: insets.bottom,
                //paddingVertical: 10,
                height: 55
            }
        ]}>
            {state.routes.map((route, index) => (
                <TabButton key={route.key} route={route} index={index} isFocused={state.index === index} />
            ))}
        </View>
    );
};

const paths = StyleSheet.create({
    floatingWrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
    }
});

const styles = StyleSheet.create({
    standardContainer: {
        flexDirection: 'row',
        borderTopWidth: 1,
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    floatingContainer: {
        flexDirection: 'row',
        position: 'absolute',
        width: width * 0.92,
        height: 65,
        borderRadius: 30,
        overflow: 'hidden',
        justifyContent: 'center', // Changed to center to let content fill
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 10,
        },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
        //borderWidth: 1
    },
    borderContainer: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 30,
        // borderWidth: 1,
        borderColor: 'transparent',
        overflow: 'hidden',
    },
    content: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        height: '100%',
        zIndex: 10, // Above highlight
    },
    spotlight: {
        position: 'absolute',
        height: 45,
        borderRadius: 15,
        zIndex: 5, // Behind text/icon but above background
        top: 10, // Centered vertically (65 - 45) / 2 = 10
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
    },
});
