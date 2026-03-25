import React, { useState, useEffect, useMemo } from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc, client } from "@/src/utils/query-client";
import * as Crypto from "expo-crypto";
import { LineChart } from "@/src/components/charts/LineChart";
import { BarChart } from "@/src/components/charts/BarChart";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shortDayLabel(dateStr: string): string {
  const parts = dateStr.split("-");
  const m = parseInt(parts[1] ?? "0", 10);
  const d = parseInt(parts[2] ?? "0", 10);
  return `${m}/${d}`;
}

interface SymptomEntry {
  id: string;
  patientId: string;
  date: string;
  abdominalPain: number | null | undefined;
  fatigue: number | null | undefined;
  nausea: boolean;
  breastTenderness: boolean;
  weightKg: string | null | undefined;
  temperatureCelsius: string | null | undefined;
  notes: string | null | undefined;
  createdAt: Date;
  updatedAt: Date;
}

interface PatientProfile {
  id: string;
  [key: string]: unknown;
}

export default function JournalScreen() {
  const { user } = useYboardAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"log" | "trends">("log");
  const [abdominalPain, setAbdominalPain] = useState(3);
  const [fatigue, setFatigue] = useState(2);
  const [nausea, setNausea] = useState(false);
  const [breastTenderness, setBreastTenderness] = useState(false);
  const [weight, setWeight] = useState("");
  const [temperature, setTemperature] = useState("");
  const [notes, setNotes] = useState("");
  const [existingEntryId, setExistingEntryId] = useState<string | null>(null);
  const [trendRange, setTrendRange] = useState<"week" | "month">("week");

  const { data: entries, isLoading: entriesLoading } = useQuery(
    orpc.symptomEntries.selectAll.queryOptions()
  );

  const { data: profiles } = useQuery(
    orpc.patientProfiles.selectAll.queryOptions()
  );

  const patientId = (profiles as PatientProfile[] | undefined)?.[0]?.id ?? "";
  const today = new Date();
  const todayStr = toDateString(today);

  // Pre-populate today's entry
  useEffect(() => {
    if (!entries) return;
    const todayEntry = (entries as SymptomEntry[]).find(
      (e) => e.date === todayStr
    );
    if (todayEntry) {
      setExistingEntryId(todayEntry.id);
      setAbdominalPain(todayEntry.abdominalPain ?? 3);
      setFatigue(todayEntry.fatigue ?? 2);
      setNausea(todayEntry.nausea);
      setBreastTenderness(todayEntry.breastTenderness);
      setWeight(todayEntry.weightKg ?? "");
      setTemperature(todayEntry.temperatureCelsius ?? "");
      setNotes(todayEntry.notes ?? "");
    } else {
      setExistingEntryId(null);
    }
  }, [entries, todayStr]);

  const saveMutation = useMutation({
    mutationFn: async (entry: {
      patientId: string;
      date: string;
      abdominalPain: number;
      fatigue: number;
      nausea: boolean;
      breastTenderness: boolean;
      weightKg: string;
      temperatureCelsius: string;
      notes: string;
    }) => {
      if (existingEntryId) {
        return client.symptomEntries.updateMany({
          items: [{ id: existingEntryId, ...entry }],
        });
      }
      return client.symptomEntries.insertMany({
        items: [{ id: Crypto.randomUUID(), ...entry }],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: orpc.symptomEntries.selectAll.queryOptions().queryKey,
      });
      Alert.alert("Saved", "Your journal entry has been saved.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to save entry. Please try again.");
    },
  });

  const handleSave = () => {
    if (!patientId) {
      Alert.alert("Error", "Patient profile not found.");
      return;
    }
    saveMutation.mutate({
      patientId,
      date: todayStr,
      abdominalPain,
      fatigue,
      nausea,
      breastTenderness,
      weightKg: weight,
      temperatureCelsius: temperature,
      notes,
    });
  };

  // Trend data computation
  const trendData = useMemo(() => {
    if (!entries) return { pain: [], weight: [], temp: [] };

    const typedEntries = entries as SymptomEntry[];
    const daysCount = trendRange === "week" ? 7 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysCount);
    const cutoffStr = toDateString(cutoff);

    const filtered = typedEntries
      .filter((e) => e.date >= cutoffStr && e.date <= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date));

    const painData: { label: string; value: number }[] = [];
    const weightData: { label: string; value: number }[] = [];
    const tempData: { label: string; value: number }[] = [];

    for (const entry of filtered) {
      const label = shortDayLabel(entry.date);
      if (entry.abdominalPain != null) {
        painData.push({ label, value: entry.abdominalPain });
      }
      if (entry.weightKg != null) {
        const w = parseFloat(entry.weightKg);
        if (!isNaN(w)) {
          weightData.push({ label, value: w });
        }
      }
      if (entry.temperatureCelsius != null) {
        const t = parseFloat(entry.temperatureCelsius);
        if (!isNaN(t)) {
          tempData.push({ label, value: t });
        }
      }
    }

    return { pain: painData, weight: weightData, temp: tempData };
  }, [entries, trendRange, todayStr]);

  if (!user) return null;

  const ScaleSelector = ({
    value,
    onChange,
    max = 5,
  }: {
    value: number;
    onChange: (v: number) => void;
    max?: number;
  }) => (
    <View style={styles.scaleRow}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <TouchableOpacity
          key={n}
          style={[styles.scaleButton, value === n && styles.scaleButtonActive]}
          onPress={() => onChange(n)}
        >
          <Text
            style={[styles.scaleText, value === n && styles.scaleTextActive]}
          >
            {n}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const computeAvg = (data: { value: number }[]): string => {
    if (data.length === 0) return "-";
    const sum = data.reduce((acc, d) => acc + d.value, 0);
    return (sum / data.length).toFixed(1);
  };

  const renderTrends = () => {
    const hasPainData = trendData.pain.length > 0;
    const hasWeightData = trendData.weight.length > 0;
    const hasTempData = trendData.temp.length > 0;
    const hasAnyData = hasPainData || hasWeightData || hasTempData;

    return (
      <View style={styles.content}>
        <Text style={styles.title}>Trends</Text>
        <Text style={styles.subtitle}>Track your symptoms over time</Text>

        {/* Week / Month Toggle */}
        <View style={styles.rangeToggle}>
          <TouchableOpacity
            style={[
              styles.rangeButton,
              trendRange === "week" && styles.rangeButtonActive,
            ]}
            onPress={() => setTrendRange("week")}
          >
            <Text
              style={[
                styles.rangeButtonText,
                trendRange === "week" && styles.rangeButtonTextActive,
              ]}
            >
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.rangeButton,
              trendRange === "month" && styles.rangeButtonActive,
            ]}
            onPress={() => setTrendRange("month")}
          >
            <Text
              style={[
                styles.rangeButtonText,
                trendRange === "month" && styles.rangeButtonTextActive,
              ]}
            >
              Month
            </Text>
          </TouchableOpacity>
        </View>

        {!hasAnyData && (
          <View style={styles.noDataCard}>
            <Text style={styles.noDataTitle}>No data yet</Text>
            <Text style={styles.noDataSubtitle}>
              Start logging daily entries to see your trends here.
            </Text>
          </View>
        )}

        {hasPainData && (
          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Abdominal Pain</Text>
              <Text style={styles.chartAvg}>
                Avg: {computeAvg(trendData.pain)}
              </Text>
            </View>
            <LineChart
              data={trendData.pain}
              color="#3D8B5E"
              height={160}
              minValue={1}
              maxValue={5}
            />
          </View>
        )}

        {hasWeightData && (
          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Weight (kg)</Text>
              <Text style={styles.chartAvg}>
                Avg: {computeAvg(trendData.weight)} kg
              </Text>
            </View>
            <BarChart data={trendData.weight} color="#A5D6A7" height={160} />
          </View>
        )}

        {hasTempData && (
          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Temperature (°C)</Text>
              <Text style={styles.chartAvg}>
                Avg: {computeAvg(trendData.temp)} °C
              </Text>
            </View>
            <LineChart data={trendData.temp} color="#E57373" height={160} />
          </View>
        )}
      </View>
    );
  };

  const renderLog = () => (
    <View style={styles.content}>
      <Text style={styles.title}>Daily Journal</Text>
      <Text style={styles.subtitle}>{formatDate(today)}</Text>

      {entriesLoading && (
        <ActivityIndicator
          size="small"
          color="#3D8B5E"
          style={{ marginBottom: 16 }}
        />
      )}

      {existingEntryId && (
        <View style={styles.existingBadge}>
          <Text style={styles.existingBadgeText}>
            Editing today's entry
          </Text>
        </View>
      )}

      {/* Abdominal Pain */}
      <View style={styles.fieldCard}>
        <Text style={styles.fieldLabel}>Abdominal Pain</Text>
        <ScaleSelector value={abdominalPain} onChange={setAbdominalPain} />
      </View>

      {/* Fatigue */}
      <View style={styles.fieldCard}>
        <Text style={styles.fieldLabel}>Fatigue</Text>
        <ScaleSelector value={fatigue} onChange={setFatigue} />
      </View>

      {/* Toggle Fields */}
      <View style={styles.toggleCard}>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Nausea</Text>
          <Switch
            value={nausea}
            onValueChange={setNausea}
            trackColor={{ false: "#D0CCC5", true: "#3D8B5E" }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={styles.divider} />
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Breast Tenderness</Text>
          <Switch
            value={breastTenderness}
            onValueChange={setBreastTenderness}
            trackColor={{ false: "#D0CCC5", true: "#3D8B5E" }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Measurements */}
      <View style={styles.measurementCard}>
        <View style={styles.measurementRow}>
          <Text style={styles.measurementLabel}>Weight</Text>
          <View style={styles.measurementInput}>
            <TextInput
              style={styles.measurementValue}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="0.0"
              placeholderTextColor="#CCCCCC"
            />
            <Text style={styles.measurementUnit}>kg</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.measurementRow}>
          <Text style={styles.measurementLabel}>Temperature</Text>
          <View style={styles.measurementInput}>
            <TextInput
              style={styles.measurementValue}
              value={temperature}
              onChangeText={setTemperature}
              keyboardType="decimal-pad"
              placeholder="0.0"
              placeholderTextColor="#CCCCCC"
            />
            <Text style={styles.measurementUnit}>°C</Text>
          </View>
        </View>
      </View>

      {/* Notes */}
      <View style={styles.notesCard}>
        <Text style={styles.fieldLabel}>Notes</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="How are you feeling today?"
          placeholderTextColor="#BBBBBB"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
        />
      </View>

      {/* Save Button */}
      <TouchableOpacity
        style={[
          styles.saveButton,
          saveMutation.isPending && styles.saveButtonDisabled,
        ]}
        onPress={handleSave}
        disabled={saveMutation.isPending}
      >
        {saveMutation.isPending ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.saveButtonText}>
            {existingEntryId ? "Update Entry" : "Save Entry"}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Tab Switcher */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "log" && styles.tabActive]}
            onPress={() => setActiveTab("log")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "log" && styles.tabTextActive,
              ]}
            >
              Daily Log
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "trends" && styles.tabActive]}
            onPress={() => setActiveTab("trends")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "trends" && styles.tabTextActive,
              ]}
            >
              Trends
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === "log" ? renderLog() : renderTrends()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F4F1",
  },
  scrollContent: {
    paddingBottom: 100,
  },
  tabRow: {
    flexDirection: "row",
    marginHorizontal: 24,
    marginTop: 8,
    marginBottom: 16,
    backgroundColor: "#E8E6E1",
    borderRadius: 12,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#999999",
  },
  tabTextActive: {
    color: "#1A1A1A",
    fontWeight: "600",
  },
  content: {
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#999999",
    marginBottom: 24,
  },
  existingBadge: {
    backgroundColor: "#E8F5E9",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  existingBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3D8B5E",
  },
  fieldCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 12,
  },
  scaleRow: {
    flexDirection: "row",
    gap: 8,
  },
  scaleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F4F1",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E0DDD8",
  },
  scaleButtonActive: {
    backgroundColor: "#3D8B5E",
    borderColor: "#3D8B5E",
  },
  scaleText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#666666",
  },
  scaleTextActive: {
    color: "#FFFFFF",
  },
  toggleCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1A1A1A",
  },
  divider: {
    height: 1,
    backgroundColor: "#F0EDEA",
    marginVertical: 12,
  },
  measurementCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  measurementRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  measurementLabel: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1A1A1A",
  },
  measurementInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  measurementValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1A1A",
    backgroundColor: "#F5F4F1",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 70,
    textAlign: "center",
  },
  measurementUnit: {
    fontSize: 14,
    color: "#999999",
  },
  notesCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  notesInput: {
    fontSize: 14,
    color: "#1A1A1A",
    minHeight: 60,
    textAlignVertical: "top",
  },
  saveButton: {
    backgroundColor: "#3D8B5E",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#3D8B5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  // Trends styles
  rangeToggle: {
    flexDirection: "row",
    backgroundColor: "#E8E6E1",
    borderRadius: 10,
    padding: 3,
    marginBottom: 20,
  },
  rangeButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
  },
  rangeButtonActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  rangeButtonText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#999999",
  },
  rangeButtonTextActive: {
    color: "#1A1A1A",
    fontWeight: "600",
  },
  chartCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1A1A",
  },
  chartAvg: {
    fontSize: 13,
    fontWeight: "500",
    color: "#999999",
  },
  noDataCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 32,
    marginBottom: 12,
    alignItems: "center",
  },
  noDataTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 8,
  },
  noDataSubtitle: {
    fontSize: 14,
    color: "#999999",
    textAlign: "center",
  },
});
