import React, { useCallback, useMemo, useState, useEffect } from "react";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { X } from "lucide-react-native";
import { id } from "@instantdb/react-native";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "@/src/lib/db";

export type MedicationFormValues = {
  id: string;
  name: string;
  dosage: string;
  dosageUnit: string;
  frequency: string;
  administrationTime: string;
  route: string;
  notes: string;
};

interface MedicationBottomSheetProps {
  bottomSheetRef: React.RefObject<BottomSheet | null>;
  medication: MedicationFormValues | null;
  patientId: string;
  userId: string;
  onClose: () => void;
}

const DOSAGE_UNITS = ["IU", "mg", "mcg"] as const;
type DosageUnit = (typeof DOSAGE_UNITS)[number];

const FREQUENCIES = [
  { key: "once_daily", label: "Once daily" },
  { key: "twice_daily", label: "Twice daily" },
  { key: "three_times_daily", label: "Three times daily" },
  { key: "as_needed", label: "As needed" },
] as const;
type Frequency = (typeof FREQUENCIES)[number]["key"];

const ROUTES = [
  { key: "subcutaneous_injection", label: "Subcutaneous injection" },
  { key: "oral_capsule", label: "Oral capsule" },
  { key: "oral_tablet", label: "Oral tablet" },
  { key: "intramuscular_injection", label: "Intramuscular injection" },
  { key: "vaginal", label: "Vaginal" },
] as const;
type Route = (typeof ROUTES)[number]["key"];

export default function MedicationBottomSheet({
  bottomSheetRef,
  medication,
  patientId,
  userId,
  onClose,
}: MedicationBottomSheetProps) {
  const snapPoints = useMemo(() => ["90%"], []);
  const isEditing = medication !== null;

  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [dosageUnit, setDosageUnit] = useState<DosageUnit>("mg");
  const [frequency, setFrequency] = useState<Frequency>("once_daily");
  const [administrationTime, setAdministrationTime] = useState("");
  const [route, setRoute] = useState<Route>("oral_tablet");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (medication) {
      setName(medication.name);
      setDosage(medication.dosage);
      setDosageUnit(medication.dosageUnit as DosageUnit);
      setFrequency(medication.frequency as Frequency);
      setAdministrationTime(medication.administrationTime);
      setRoute(medication.route as Route);
      setNotes(medication.notes);
    } else {
      setName("");
      setDosage("");
      setDosageUnit("mg");
      setFrequency("once_daily");
      setAdministrationTime("");
      setRoute("oral_tablet");
      setNotes("");
    }
  }, [medication]);

  const handleSave = useCallback(async () => {
    if (!name.trim() || !dosage.trim()) {
      Alert.alert("Required", "Please enter medication name and dosage.");
      return;
    }
    if (!patientId) {
      Alert.alert("Error", "Patient profile not found.");
      return;
    }
    setSubmitting(true);
    try {
      if (isEditing && medication) {
        await db.transact(
          db.tx.medications[medication.id].update({
            name,
            dosage,
            dosageUnit,
            frequency,
            administrationTime: administrationTime || undefined,
            route,
            notes: notes || undefined,
            updatedAt: Date.now(),
          }),
        );
      } else {
        const todayStr = new Date().toISOString().split("T")[0] ?? "";
        const medId = id();
        await db.transact(
          db.tx.medications[medId]
            .update({
              name,
              dosage,
              dosageUnit,
              frequency,
              administrationTime: administrationTime || undefined,
              route,
              startDate: todayStr,
              status: "active",
              notes: notes || undefined,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            })
            .link({ patient: patientId, createdBy: userId }),
        );
      }
      onClose();
    } catch {
      Alert.alert("Error", "Failed to save medication. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [
    name,
    dosage,
    dosageUnit,
    frequency,
    administrationTime,
    route,
    notes,
    isEditing,
    medication,
    patientId,
    userId,
    onClose,
  ]);

  const handleDelete = useCallback(() => {
    if (!medication) return;
    Alert.alert(
      "Remove Medication",
      `Are you sure you want to remove ${medication.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setSubmitting(true);
            try {
              await db.transact(db.tx.medications[medication.id].delete());
              onClose();
            } catch {
              Alert.alert("Error", "Failed to delete medication.");
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  }, [medication, onClose]);

  const ChipSelector = ({
    options,
    selected,
    onSelect,
  }: {
    options: ReadonlyArray<{ key: string; label: string }>;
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
                    onPress={() => setDosageUnit(unit)}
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
              onSelect={(key) => setFrequency(key as Frequency)}
            />
          </View>

          {/* Route */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Administration Route</Text>
            <ChipSelector
              options={ROUTES}
              selected={route}
              onSelect={(key) => setRoute(key as Route)}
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
            style={[styles.saveBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={submitting}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>
              {submitting ? "Saving..." : isEditing ? "Update" : "Add Medication"}
            </Text>
          </TouchableOpacity>

          {isEditing ? (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDelete}
              disabled={submitting}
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
