import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Line, Circle, Polyline } from "react-native-svg";

interface DataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  color: string;
  height?: number;
  minValue?: number;
  maxValue?: number;
}

export function LineChart({
  data,
  color,
  height = 160,
  minValue,
  maxValue,
}: LineChartProps) {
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
  const yMin = minValue ?? Math.min(...values);
  const yMax = maxValue ?? Math.max(...values);
  const yRange = yMax - yMin || 1;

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

        {/* Line path */}
        {data.length > 1 && (
          <Polyline
            points={data
              .map((d, i) => {
                const x =
                  paddingLeft +
                  (i / (data.length - 1)) * (300 - paddingLeft - paddingRight);
                const y =
                  paddingTop +
                  chartHeight -
                  ((d.value - yMin) / yRange) * chartHeight;
                return `${x},${y}`;
              })
              .join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data point circles */}
        {data.map((d, i) => {
          const x =
            data.length === 1
              ? 150
              : paddingLeft +
                (i / (data.length - 1)) * (300 - paddingLeft - paddingRight);
          const y =
            paddingTop +
            chartHeight -
            ((d.value - yMin) / yRange) * chartHeight;
          return (
            <Circle
              key={`point-${i}`}
              cx={x}
              cy={y}
              r={4}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={2}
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
