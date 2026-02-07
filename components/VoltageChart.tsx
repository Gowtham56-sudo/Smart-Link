import React from 'react';
import { View, Dimensions, StyleSheet } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { VoltageDataPoint } from '../types';
import { useTheme } from '../App';

interface VoltageChartProps {
  data: VoltageDataPoint[];
}

const VoltageChart: React.FC<VoltageChartProps> = ({ data }) => {
  const { colors, theme } = useTheme();
  const screenWidth = Dimensions.get('window').width;

  if (!data || data.length === 0) {
      return null;
  }

  const chartData = {
    labels: data.map(d => d.name),
    datasets: [
      {
        data: data.map(d => d.voltage),
        color: (opacity = 1) => colors.primary, // optional
        strokeWidth: 2, // optional
      },
    ],
    legend: ['Voltage'], // optional
  };

  const chartConfig = {
    backgroundColor: colors.card,
    backgroundGradientFrom: colors.card,
    backgroundGradientTo: colors.card,
    decimalPlaces: 2, // optional, defaults to 2dp
    color: (opacity = 1) => theme === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
    labelColor: (opacity = 1) => colors.textSecondary,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: colors.primary,
    },
  };

  return (
    <View style={styles.container}>
      <LineChart
        data={chartData}
        width={screenWidth - 64} // from react-native
        height={220}
        chartConfig={chartConfig}
        bezier
        style={{
          borderRadius: 16,
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    }
})

export default VoltageChart;
