import React, { useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

const { width, height } = Dimensions.get('window');

const DOODLE_COUNT = 30;

const DOODLE_ICONS = [
    { lib: 'Ionicons', name: 'sparkles' },
    { lib: 'Ionicons', name: 'infinite' },
    { lib: 'Ionicons', name: 'sunny' },
    { lib: 'Ionicons', name: 'heart' },
    { lib: 'Ionicons', name: 'star' },
    { lib: 'MaterialCommunityIcons', name: 'wave' },
    { lib: 'MaterialCommunityIcons', name: 'circle-outline' },
    { lib: 'MaterialCommunityIcons', name: 'triangle-outline' },
];

export const DoodleBackground: React.FC = () => {
    const doodles = useMemo(() => {
        return Array.from({ length: DOODLE_COUNT }).map((_, i) => {
            const icon = DOODLE_ICONS[Math.floor(Math.random() * DOODLE_ICONS.length)];
            return {
                id: i,
                lib: icon.lib,
                name: icon.name,
                top: Math.random() * height,
                left: Math.random() * width,
                size: Math.random() * 20 + 20,
                rotation: Math.random() * 360,
                opacity: Math.random() * 0.15 + 0.05,
                color: [colors.glassOverlay1, colors.glassOverlay2, colors.glassOverlay3][Math.floor(Math.random() * 3)],
            };
        });
    }, []);

    return (
        <View style={StyleSheet.absoluteFill}>
            {doodles.map((d) => (
                <View
                    key={d.id}
                    style={[
                        styles.doodle,
                        {
                            top: d.top,
                            left: d.left,
                            transform: [{ rotate: `${d.rotation}deg` }],
                            opacity: d.opacity,
                        },
                    ]}
                >
                    {d.lib === 'Ionicons' ? (
                        <Ionicons name={d.name as any} size={d.size} color={d.color} />
                    ) : (
                        <MaterialCommunityIcons name={d.name as any} size={d.size} color={d.color} />
                    )}
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    doodle: {
        position: 'absolute',
    },
});
