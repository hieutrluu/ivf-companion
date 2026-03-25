import React, { useCallback, useMemo, useState, useEffect } from "react";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { X } from "lucide-react-native";
import * as Crypto from "expo-crypto";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc, client } from "@/src/utils/query-client";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface MedicationData {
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
}

interface MedicationBottomSheetProps {
  bottomSheetRef: React.RefObject<BottomSheet | null>;
  medication: MedicationData | null;
  patientId: string;
  userId: string;
  onClose: () => void;
}

const DOSAGE_UNITS = ["IU", "mg", "mcg"];
const FREQUENCIES = [
  { key: "once_daily", label: "Once daily" },
  { key: "twice_daily", label: "Twice daily" },
  { key: "three_times_daily", label: "Three times daily" },
  { key: "as_needed", label: "As needed" },
];
const ROUTES = [
  { key: "subcutaneous_injection", label: "Subcutaneous injection" },
  { key: "oral_capsule", label: "Oral capsule" },
  { key: "oral_tablet", label: "Oral tablet" },
  { key: "intramuscular_injection", label: "Intramuscular injection" },
  { key: "vaginal", label: "Vaginal" },
];

export default function MedicationBottomSheet({
  bottomSheetRef,
  medication,
  patientId,
  userId,
  onClose,
}: MedicationBottomSheetProps) {
  const queryClient = useQueryClient();
  const snapPoints = useMemo(() => ["90%"], []);
  const isEditing = medication !== null;

  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [dosageUnit, setDosageUnit] = useState<"IU" | "mg" | "mcg">("mg");
  const [frequency, setFrequency] = useState<"once_daily" | "twice_daily" | "three_times_daily" | "as_needed">("once_daily");
  const [administrationTime, setAdministrationTime] = useState("");
  const [route, setRoute] = useState<"subcutaneous_injection" | "oral_capsule" | "oral_tablet" | "intramuscular_injection" | "vaginal">("oral_tablet");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (medication) {
      setName(medication.name);
      setDosage(medication.dosage);
      setDosageUnit(medication.dosageUnit as "IU" | "mg" | "mcg");
      setFrequency(medication.frequency as "once_daily" | "twice_daily" | "three_times_daily" | "as_needed");
      setAdministrationTime(medication.administrationTime ?? "");
      setRoute(medication.route as "subcutaneous_injection" | "oral_capsule" | "oral_tablet" | "intramuscular_injection" | "vaginal");
      setNotes(medication.notes ?? "");
    } else {
      setName("");
      setDosage("");
      setDosageUnit("mg" as const);
      setFrequency("once_daily" as const);
      setAdministrationTime("");
      setRoute("oral_tablet" as const);
      setNotes("");
    }
  }, [medication]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const todayStr = new Date().toISOString().split("T")[0];
      if (isEditing) {
        return client.medications.updateMany({
          items: [
            {
              id: medication.id,
              name,
              dosage,
              dosageUnit,
              frequency,
              administrationTime: administrationTime || undefined,
              route,
              notes: notes || undefined,
            },
          ],
        });
      }
      return client.medications.insertMany({
        items: [
          {
            id: Crypto.randomUUID(),
            patientId,
            createdById: userId,
            name,
            dosage,
            dosageUnit,
            frequency,
            administrationTime: administrationTime || undefined,
            route,
            startDate: todayStr,
            status: "active",
            notes: notes || undefined,
          },
        ],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: orpc.medications.selectAll.queryOptions().queryKey,
      });
      onClose();
    },
    onError: () => {
      Alert.alert("Error", "Failed to save medication. Please try again.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!medication) return;
      return client.medications.deleteMany({ ids: [medication.id] });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: orpc.medications.selectAll.queryOptions().queryKey,
      });
      onClose();
    },
  });

  const handleSave = useCallback(() => {
    if (!name.trim() || !dosage.trim()) {
      Alert.alert("Required", "Please enter medication name and dosage.");
      return;
    }
    saveMutation.mutate();
  }, [name, dosage, saveMutation]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      "Remove Medication",
      `Are you sure you want to remove ${medication?.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => deleteMutation.mutate(),
        },
      ],
    );
  }, [medication, deleteMutation]);

  const ChipSelector = ({
    options,
    selected,
    onSelect,
  }: {
    options: { key: string; label: string }[];
    selected: string;
    onSelect: (key: string) => void;
  }) => (
    <View style={styles.chipRow}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt.key}
          style={[styles.chip, selected === opt.key && styles.chipActive]}
          onPress={() => onSelect(opt.key)}
        >
          <Text
            style={[
              styles.chipText,
              selected === opt.key && styles.chipTextActive,
            ]}
          >
            {opt.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      onClose={onClose}
      backgroundStyle={styles.sheetBg}
      handleIndicatorStyle={styles.indicator}
    >
      <BottomSheetView style={styles.sheetContent}>
        {/* Header */}
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>
            {isEditing ? "Edit Medication" : "Add Medication"}
          </Text>
          <TouchableOpacity onPress={onClose}>
            <X size={24} color="#666666" />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.formContent}
        >
          {/* Name */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Medication Name</Text>
            <TextInput
              style={styles.textInput}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Gonal-F"
              placeholderTextColor="#BBBBBB"
            />
          </View>

          {/* Dosage + Unit */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Dosage</Text>
            <View style={styles.dosageRow}>
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                value={dosage}
                onChangeText={setDosage}
                placeholder="225"
                placeholderTextColor="#BBBBBB"
                keyboardType="decimal-pad"
              />
              <View style={styles.unitChips}>
                {DOSAGE_UNITS.map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    style={[
                      styles.unitChip,
                      dosageUnit === unit && styles.unitChipActive,
                    ]}
                    onPress={() => setDosageUnit(unit as typeof dosageUnit)}
                  >
                    <Text
                      style={[
                        styles.unitChipText,
                        dosageUnit === unit && styles.unitChipTextActive,
                      ]}
                    >
                      {unit}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Frequency */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Frequency</Text>
            <ChipSelector
              options={FREQUENCIES}
              selected={frequency}
              onSelect={(key) => setFrequency(key as typeof frequency)}
            />
          </View>

          {/* Route */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Administration Route</Text>
            <ChipSelector
              options={ROUTES}
              selected={route}
              onSelect={(key) => setRoute(key as typeof route)}
            />
          </View>

          {/* Time */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Administration Time</Text>
            <TextInput
              style={styles.textInput}
              value={administrationTime}
              onChangeText={setAdministrationTime}
              placeholder="e.g. 8:00 PM"
              placeholderTextColor="#BBBBBB"
            />
          </View>

          {/* Notes */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Notes</Text>
            <TextInput
              style={[styles.textInput, { minHeight: 60 }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Additional notes..."
              placeholderTextColor="#BBBBBB"
              multiline
            />
          </View>

          {/* Buttons */}
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>
              {saveMutation.isPending ? "Saving..." : isEditing ? "Update" : "Add Medication"}
            </Text>
          </TouchableOpacity>

          {isEditing ? (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDelete}
              activeOpacity={0.7}
            >
              <Text style={styles.deleteBtnText}>Remove Medication</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetBg: {
    backgroundColor: "#F5F4F1",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  indicator: {
    backgroundColor: "#D0CCC5",
    width: 40,
  },
  sheetContent: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E8E6E1",
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  formContent: {
    padding: 24,
    paddingBottom: 48,
  },
  field: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: "#1A1A1A",
    borderWidth: 1,
    borderColor: "#E0DDD8",
  },
  dosageRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  unitChips: {
    flexDirection: "row",
    gap: 6,
  },
  unitChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E0DDD8",
  },
  unitChipActive: {
    backgroundColor: "#3D8B5E",
    borderColor: "#3D8B5E",
  },
  unitChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666666",
  },
  unitChipTextActive: {
    color: "#FFFFFF",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E0DDD8",
  },
  chipActive: {
    backgroundColor: "#3D8B5E",
    borderColor: "#3D8B5E",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#666666",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  saveBtn: {
    backgroundColor: "#3D8B5E",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#3D8B5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  deleteBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#FFCDD2",
  },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#E53935",
  },
});
