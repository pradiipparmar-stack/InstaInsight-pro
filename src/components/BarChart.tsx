import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart as RNBarChart } from 'react-native-chart-kit';
import { colors } from '../theme/colors';
import { typography, spacing, borderRadius } from '../theme/styles';
import { useAppContext } from '../context/AppContext';

interface BarChartProps {
    title: string;
    data: {
        labels: string[];
        data: number[];
    };
    suffix?: string;
}

const screenWidth = Dimensions.get('window').width;

export const BarChart: React.FC<BarChartProps> = ({
    title,
    data,
    suffix = '',
}) => {
    const { theme } = useAppContext();
    const isDark = theme === 'dark' || theme === 'glass';
    const isGlass = theme === 'glass';
    const textColor = isGlass ? colors.glassText : (isDark ? colors.darkText : colors.text);
    const labelColor = isGlass ? 'rgba(255,255,255,0.7)' : (isDark ? 'rgba(255,255,255,0.7)' : 'rgba(38, 38, 38, 1)');
    const chartBg = isGlass ? 'transparent' : (isDark ? colors.darkCard : colors.cardBackground);

    return (
        <View style={[styles.container, { backgroundColor: chartBg }, isGlass && { shadowOpacity: 0, elevation: 0 }]}>
            <Text style={[styles.title, { color: textColor }]}>{title}</Text>
            <RNBarChart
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
                    decimalPlaces: 1,
                    color: (opacity = 1) => `rgba(225, 48, 108, ${opacity})`,
                    labelColor: (opacity = 1) => labelColor,
                    style: {
                        borderRadius: borderRadius.lg,
                    },
                }}
                style={styles.chart}
                yAxisSuffix={suffix}
                yAxisLabel=""
                showValuesOnTopOfBars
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
