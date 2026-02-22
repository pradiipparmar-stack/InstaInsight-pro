import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography, spacing, borderRadius } from '../theme/styles';
import { formatNumber, formatPercentage } from '../utils/formatters';
import { GlassCard } from './GlassCard';
import { useAppContext } from '../context/AppContext';

interface MetricCardProps {
    value: number | string;
    change?: number;
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    gradientColors?: readonly [string, string, ...string[]];
    isPercentage?: boolean;
}
export const MetricCard: React.FC<MetricCardProps> = ({
    value,
    change,
    label,
    icon,
    gradientColors = colors.purplePinkGradient,
    isPercentage = false,
}) => {
    const { theme } = useAppContext();
    const isGlass = theme === 'glass';

    const displayValue = typeof value === 'number'
        ? (isPercentage ? `${value.toFixed(1)}%` : formatNumber(value))
        : value;

    const isPositive = change !== undefined && change >= 0;

    const Content = (
        <>
            <View style={styles.iconContainer}>
                <MaterialCommunityIcons name={icon} size={28} color="#fff" />
            </View>

            <Text style={styles.value}>{displayValue}</Text>

            {change !== undefined && (
                <View style={styles.changeContainer}>
                    <MaterialCommunityIcons
                        name={isPositive ? 'trending-up' : 'trending-down'}
                        size={16}
                        color="#fff"
                    />
                    <Text style={styles.changeText}>
                        {isPercentage ? formatPercentage(change) : (change > 0 ? `+${change}` : change)}
                    </Text>
                </View>
            )}

            <Text style={styles.label}>{label}</Text>
        </>
    );

    if (isGlass) {
        return (
            <GlassCard style={styles.container}>
                {Content}
            </GlassCard>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={gradientColors}
                style={styles.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                {Content}
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        minWidth: 150,
        margin: spacing.xs,
    },
    gradient: {
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        minHeight: 140,
        justifyContent: 'space-between',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.md,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    value: {
        fontSize: 28,
        fontWeight: '700',
        color: '#fff',
        marginTop: spacing.sm,
    },
    changeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.xs,
    },
    changeText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
        marginLeft: 4,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(255, 255, 255, 0.9)',
        marginTop: spacing.xs,
    },
});
