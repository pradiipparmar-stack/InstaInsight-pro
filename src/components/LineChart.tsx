import React from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { LineChart as RNLineChart } from 'react-native-chart-kit';
import { colors } from '../theme/colors';
import { typography, spacing, borderRadius } from '../theme/styles';
import { useAppContext } from '../context/AppContext';
import { Ionicons } from '@expo/vector-icons';

interface LineChartProps {
    title: string;
    data: {
        labels: string[];
        data: number[];
    };
    suffix?: string;
    color?: string;
    onInfoPress?: () => void;
}

const screenWidth = Dimensions.get('window').width;

export const LineChart: React.FC<LineChartProps> = ({
    title,
    data,
    suffix = '',
    color = colors.chartPrimary,
    onInfoPress,
}) => {
    const { theme } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const labelColor = isGlass ? 'rgba(255,255,255,0.7)' : (isDark ? 'rgba(255,255,255,0.7)' : 'rgba(38, 38, 38, 1)');
    const chartBg = isGlass ? 'transparent' : (isDark ? colors.darkCard : colors.cardBackground);

    return (
        <View style={[styles.container, { backgroundColor: chartBg }, isGlass && { shadowOpacity: 0, elevation: 0 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
                <Text style={[styles.title, { color: textColor, marginBottom: 0 }]}>{title}</Text>
                {onInfoPress && (
                    <TouchableOpacity onPress={onInfoPress}>
                        <Ionicons name="information-circle-outline" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                )}
            </View>
            <RNLineChart
                data={{
                    labels: data.labels,
                    datasets: [{
                        data: data.data,
                    }],
                }}
                width={screenWidth - 48}
                height={220}
                chartConfig={{
                    backgroundColor: chartBg,
                    backgroundGradientFrom: chartBg,
                    backgroundGradientTo: chartBg,
                    backgroundGradientFromOpacity: isGlass ? 0 : 1,
                    backgroundGradientToOpacity: isGlass ? 0 : 1,
                    decimalPlaces: 0,
                    color: (opacity = 1) => color, // Use the provided color
                    labelColor: (opacity = 1) => labelColor,
                    style: {
                        borderRadius: borderRadius.lg,
                    },
                    propsForDots: {
                        r: '6',
                        strokeWidth: '2',
                        stroke: color,
                    },
                }}
                bezier
                style={styles.chart}
                formatYLabel={(value) => `${parseFloat(value).toFixed(0)}${suffix}`}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.cardBackground,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    title: {
        ...typography.h3,
        marginBottom: spacing.md,
    },
    chart: {
        marginVertical: spacing.sm,
        borderRadius: borderRadius.lg,
    },
});
