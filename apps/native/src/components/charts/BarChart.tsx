import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Rect, Line } from "react-native-svg";

interface DataPoint {
  label: string;
  value: number;
}

interface BarChartProps {
  data: DataPoint[];
  color: string;
  height?: number;
  minValue?: number;
  maxValue?: number;
}

export function BarChart({
  data,
  color,
  height = 160,
  minValue,
  maxValue,
}: BarChartProps) {
  if (data.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>No data</Text>
      </View>
    );
  }

  const paddingLeft = 8;
  const paddingRight = 8;
  const paddingTop = 16;
  const paddingBottom = 24;
  const chartHeight = height - paddingTop - paddingBottom;

  const values = data.map((d) => d.value);
  const yMin = minValue ?? 0;
  const yMax = maxValue ?? Math.max(...values);
  const yRange = yMax - yMin || 1;

  const barGap = 4;
  const totalWidth = 300 - paddingLeft - paddingRight;
  const barWidth = Math.max(
    8,
    (totalWidth - barGap * (data.length - 1)) / data.length
  );

  const gridLines = 3;

  return (
    <View style={{ height }}>
      <Svg width="100%" height={height} viewBox={`0 0 300 ${height}`}>
        {/* Y-axis gridlines */}
        {Array.from({ length: gridLines + 1 }, (_, i) => {
          const y = paddingTop + (chartHeight / gridLines) * i;
          return (
            <Line
              key={`grid-${i}`}
              x1={paddingLeft}
              y1={y}
              x2={300 - paddingRight}
              y2={y}
              stroke="#E8E6E1"
              strokeWidth={1}
            />
          );
        })}

        {/* Bars */}
        {data.map((d, i) => {
          const barH = ((d.value - yMin) / yRange) * chartHeight;
          const x =
            paddingLeft +
            i * (barWidth + barGap) +
            (totalWidth - data.length * barWidth - (data.length - 1) * barGap) /
              2;
          const y = paddingTop + chartHeight - barH;
          return (
            <Rect
              key={`bar-${i}`}
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(barH, 1)}
              rx={4}
              fill={color}
              opacity={0.85}
            />
          );
        })}
      </Svg>

      {/* X-axis labels */}
      <View style={styles.labelRow}>
        {data.map((d, i) => (
          <Text key={`label-${i}`} style={styles.label} numberOfLines={1}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 13,
    color: "#999999",
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    marginTop: -20,
  },
  label: {
    fontSize: 10,
    color: "#999999",
    textAlign: "center",
    flex: 1,
  },
});
