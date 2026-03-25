import React, { useState, useRef, useCallback } from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import { Plus } from "lucide-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc, client } from "@/src/utils/query-client";
import * as Crypto from "expo-crypto";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import type BottomSheet from "@gorhom/bottom-sheet";
import MedicationBottomSheet from "@/src/components/MedicationBottomSheet";

const DAYS_OF_WEEK = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

function getWeekDates(): { day: string; date: number; fullDate: Date; isToday: boolean }[] {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));

  return DAYS_OF_WEEK.map((day, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      day,
      date: d.getDate(),
      fullDate: d,
      isToday: d.toDateString() === today.toDateString(),
    };
  });
}

function getFrequencyDoses(frequency: string): number {
  switch (frequency) {
    case "twice_daily":
      return 2;
    case "three_times_daily":
      return 3;
    case "once_daily":
    case "as_needed":
    default:
      return 1;
  }
}

function getStatusColor(status: string): { bg: string; text: string } {
  switch (status) {
    case "completed":
      return { bg: "#E8F5E9", text: "#3D8B5E" };
    case "pending":
      return { bg: "#FFF3E0", text: "#E65100" };
    case "active":
      return { bg: "#E3F2FD", text: "#1565C0" };
    case "discontinued":
      return { bg: "#FFEBEE", text: "#C62828" };
    default:
      return { bg: "#F5F4F1", text: "#666666" };
  }
}

function getRouteLabel(route: string): string {
  const labels: Record<string, string> = {
    subcutaneous_injection: "Subcutaneous injection",
    oral_capsule: "Oral capsule",
    oral_tablet: "Oral tablet",
    intramuscular_injection: "Intramuscular injection",
    vaginal: "Vaginal",
  };
  return labels[route] ?? route;
}

export default function MedicationsScreen() {
  const { user } = useYboardAuth();
  const queryClientInstance = useQueryClient();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const weekDates = getWeekDates();
  const bottomSheetRef = useRef<BottomSheet>(null);
  type MedForEdit = {
    id: string;
    patientId: string;
    createdById: string;
    name: string;
    dosage: string;
    dosageUnit: string;
    frequency: string;
    administrationTime: string | null | undefined;
    route: string;
    startDate: string;
    endDate: string | null | undefined;
    status: string;
    notes: string | null | undefined;
  };
  const [editingMed, setEditingMed] = useState<MedForEdit | null>(null);

  const handleOpenAdd = useCallback(() => {
    setEditingMed(null);
    bottomSheetRef.current?.snapToIndex(0);
  }, []);

  const handleOpenEdit = useCallback(
    (med: MedForEdit) => {
      setEditingMed(med);
      bottomSheetRef.current?.snapToIndex(0);
    },
    [],
  );

  const handleCloseSheet = useCallback(() => {
    bottomSheetRef.current?.close();
    setEditingMed(null);
  }, []);

  const { data: medications, isLoading } = useQuery(
    orpc.medications.selectAll.queryOptions(),
  );
  const { data: medicationLogs } = useQuery(
    orpc.medicationLogs.selectAll.queryOptions(),
  );
  const { data: profile } = useQuery(
    orpc.patientProfiles.selectAll.queryOptions(),
  );
  const currentProfile = profile?.[0];

  const markTakenMutation = useMutation({
    mutationFn: async (med: { id: string; administrationTime: string | null | undefined }) => {
      if (!currentProfile) return;
      const todayStr = new Date().toISOString().split("T")[0];
      return client.medicationLogs.insertMany({
        items: [{
          id: Crypto.randomUUID(),
          medicationId: med.id,
          patientId: currentProfile.id,
          scheduledDate: todayStr,
          scheduledTime: med.administrationTime ?? "08:00",
          takenAt: new Date(),
          skipped: false,
        }],
      });
    },
    onSuccess: () => {
      queryClientInstance.invalidateQueries({
        queryKey: orpc.medicationLogs.selectAll.queryOptions().queryKey,
      });
    },
  });

  // Derive selected date string
  const todayIndex = weekDates.findIndex((d) => d.isToday);
  const activeIndex = selectedDay ?? todayIndex;
  const selectedFullDate = activeIndex >= 0 ? weekDates[activeIndex]?.fullDate : new Date();
  const selectedDateStr = selectedFullDate
    ? selectedFullDate.toISOString().split("T")[0]
    : new Date().toISOString().split("T")[0];

  // Filter logs for selected date
  const logsForDate = medicationLogs?.filter((log) => log.scheduledDate === selectedDateStr) ?? [];
  const takenMedIds = new Set(logsForDate.filter((l) => l.takenAt).map((l) => l.medicationId));

  // Summary stats
  const activeMedCount = medications?.filter((m) => m.status === "active").length ?? 0;
  const dosesPerDay = medications
    ?.filter((m) => m.status === "active")
    .reduce((sum, m) => sum + getFrequencyDoses(m.frequency), 0) ?? 0;

  if (!user) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Medications</Text>
          <TouchableOpacity style={styles.addButton} onPress={handleOpenAdd}>
            <Plus size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Summary Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{activeMedCount}</Text>
            <Text style={styles.statLabel}>Active Meds</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{dosesPerDay}</Text>
            <Text style={styles.statLabel}>Doses/Day</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>Day {currentProfile?.currentStageDay ?? 1}</Text>
            <Text style={styles.statLabel}>Current Cycle</Text>
          </View>
        </View>

        {/* Week Calendar */}
        <View style={styles.weekRow}>
          {weekDates.map((d, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.dayColumn,
                d.isToday && styles.dayColumnToday,
                selectedDay === i && styles.dayColumnSelected,
              ]}
              onPress={() => setSelectedDay(i)}
            >
              <Text
                style={[
                  styles.dayLabel,
                  (d.isToday || selectedDay === i) && styles.dayLabelActive,
                ]}
              >
                {d.day}
              </Text>
              <Text
                style={[
                  styles.dateLabel,
                  (d.isToday || selectedDay === i) && styles.dateLabelActive,
                ]}
              >
                {d.date}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Medications List */}
        <View style={styles.medsSection}>
          {isLoading ? (
            <ActivityIndicator size="large" color="#3D8B5E" />
          ) : medications && medications.length > 0 ? (
            medications.map((med) => {
              const isTaken = takenMedIds.has(med.id);
              const displayStatus = isTaken ? "completed" : med.status;
              const statusColors = getStatusColor(displayStatus);
              const displayLabel = isTaken
                ? "Done"
                : displayStatus.charAt(0).toUpperCase() + displayStatus.slice(1);
              return (
                <TouchableOpacity
                  key={med.id}
                  style={styles.medCard}
                  onPress={() =>
                    !isTaken &&
                    markTakenMutation.mutate({
                      id: med.id,
                      administrationTime: med.administrationTime,
                    })
                  }
                  onLongPress={() => handleOpenEdit({
                    ...med,
                    administrationTime: med.administrationTime ?? null,
                    endDate: med.endDate ?? null,
                    notes: med.notes ?? null,
                  })}
                  activeOpacity={0.7}
                >
                  <View style={styles.medIndicator} />
                  <View style={styles.medContent}>
                    <View style={styles.medHeader}>
                      <Text style={styles.medName}>
                        {med.name} {med.dosage}
                        {med.dosageUnit}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusColors.bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: statusColors.text },
                          ]}
                        >
                          {displayLabel}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.medDetails}>
                      {med.administrationTime ?? "Morning"} ·{" "}
                      {getRouteLabel(med.route)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No medications assigned yet</Text>
            </View>
          )}
        </View>
      </ScrollView>

    </SafeAreaView>
    <MedicationBottomSheet
      bottomSheetRef={bottomSheetRef}
      medication={editingMed}
      patientId={currentProfile?.id ?? ""}
      userId={user?.id ?? ""}
      onClose={handleCloseSheet}
    />
    </GestureHandlerRootView>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#3D8B5E",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#3D8B5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  dayColumn: {
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  dayColumnToday: {
    backgroundColor: "#3D8B5E",
    borderRadius: 12,
  },
  dayColumnSelected: {
    backgroundColor: "#E8F5E9",
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: "#999999",
    marginBottom: 4,
  },
  dayLabelActive: {
    color: "#FFFFFF",
  },
  dateLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  dateLabelActive: {
    color: "#FFFFFF",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginBottom: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D4E9DC",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "700",
    color: "#3D8B5E",
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: "#999999",
  },
  medsSection: {
    paddingHorizontal: 24,
  },
  medCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  medIndicator: {
    width: 4,
    borderRadius: 2,
    backgroundColor: "#3D8B5E",
    marginRight: 12,
  },
  medContent: {
    flex: 1,
  },
  medHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  medName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1A1A",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  medDetails: {
    fontSize: 13,
    color: "#999999",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 15,
    color: "#999999",
    fontWeight: "500",
  },
});
