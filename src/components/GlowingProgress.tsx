import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme/colors';

interface GlowingProgressProps {
    percentage: number;
    size?: number;
    strokeWidth?: number;
    color?: string;
}

export const GlowingProgress: React.FC<GlowingProgressProps> = ({
    percentage,
    size = 100,
    strokeWidth = 10,
    color = colors.primary
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <View style={[styles.glowContainer, { shadowColor: color }]}>
                <Svg width={size} height={size}>
                    <Circle
                        stroke="rgba(255, 255, 255, 0.1)"
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        strokeWidth={strokeWidth}
                    />
                    <Circle
                        stroke={color}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        rotation="-90"
                        origin={`${size / 2}, ${size / 2}`}
                    />
                </Svg>
            </View>
            <Text style={[styles.text, { color }]}>{Math.round(percentage)}%</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    glowContainer: {
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 5,
    },
    text: {
        position: 'absolute',
        fontSize: 18,
        fontWeight: 'bold',
    }
});
