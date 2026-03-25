import React, { useState } from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import { useRouter } from "expo-router";
import { ChevronLeft, CheckCircle2, Circle, Info } from "lucide-react-native";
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

const STAGES = [
  { key: "stimulation", label: "Stimulation" },
  { key: "retrieval", label: "Egg Retrieval" },
  { key: "fertilization", label: "Fertilization" },
  { key: "transfer", label: "Transfer" },
] as const;

const STAGE_TIPS: Record<string, string> = {
  stimulation:
    "Stay hydrated and avoid strenuous exercise during stimulation. Your body is working hard to develop follicles.",
  retrieval:
    "Tip: Avoid perfume and lotions on the day of egg retrieval. Arrange a ride home as you cannot drive after sedation.",
  fertilization:
    "Rest and stay positive while the lab team monitors your embryos. Avoid stress and get plenty of sleep.",
  transfer:
    "After transfer, take it easy for 48 hours. No heavy lifting or intense exercise. Stay warm and relaxed.",
};

export default function ChecklistScreen() {
  const { user } = useYboardAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery(
    orpc.patientProfiles.selectAll.queryOptions(),
  );
  const currentProfile = profile?.[0];
  const currentStage = currentProfile?.currentStage ?? "stimulation";

  const [selectedStage, setSelectedStage] = useState<string>(currentStage);

  const { data: checklistItems, isLoading: itemsLoading } = useQuery(
    orpc.checklistItems.selectAll.queryOptions(),
  );

  const { data: completions } = useQuery(
    orpc.checklistCompletions.selectAll.queryOptions(),
  );

  const todayStr = new Date().toISOString().split("T")[0];

  const completionMap = new Map<string, string>();
  completions
    ?.filter((c) => c.date === todayStr)
    ?.forEach((c) => {
      completionMap.set(c.checklistItemId, c.id);
    });

  const stageItems =
    checklistItems?.filter((item) => item.stage === selectedStage) ?? [];

  const completedCount = stageItems.filter((item) =>
    completionMap.has(item.id),
  ).length;
  const totalCount = stageItems.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const toggleMutation = useMutation({
    mutationFn: async ({
      itemId,
      isCompleted,
    }: {
      itemId: string;
      isCompleted: boolean;
    }) => {
      if (!currentProfile) return;
      if (isCompleted) {
        const completionId = completionMap.get(itemId);
        if (completionId) {
          return client.checklistCompletions.deleteMany({
            ids: [completionId],
          });
        }
      } else {
        return client.checklistCompletions.insertMany({
          items: [
            {
              id: Crypto.randomUUID(),
              checklistItemId: itemId,
              patientId: currentProfile.id,
              date: todayStr,
            },
          ],
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: orpc.checklistCompletions.selectAll.queryOptions().queryKey,
      });
    },
  });

  if (!user) return null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ChevronLeft size={24} color="#1A1A1A" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>Stage Checklist</Text>
            <Text style={styles.subtitle}>
              {STAGES.find((s) => s.key === selectedStage)?.label} — Prepare for
              Day {currentProfile?.currentStageDay ?? 1}
            </Text>
          </View>
          <View style={styles.progressCircle}>
            <Text style={styles.progressText}>{progressPercent}%</Text>
          </View>
        </View>

        {/* Stage Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stageTabs}
        >
          {STAGES.map((stage) => (
            <TouchableOpacity
              key={stage.key}
              style={[
                styles.stageTab,
                selectedStage === stage.key && styles.stageTabActive,
              ]}
              onPress={() => setSelectedStage(stage.key)}
            >
              <Text
                style={[
                  styles.stageTabText,
                  selectedStage === stage.key && styles.stageTabTextActive,
                ]}
              >
                {stage.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Checklist Items */}
        <View style={styles.content}>
          {itemsLoading ? (
            <ActivityIndicator
              size="large"
              color="#3D8B5E"
              style={{ marginTop: 32 }}
            />
          ) : stageItems.length > 0 ? (
            stageItems
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((item) => {
                const isCompleted = completionMap.has(item.id);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.checkItem}
                    onPress={() =>
                      toggleMutation.mutate({
                        itemId: item.id,
                        isCompleted,
                      })
                    }
                    activeOpacity={0.7}
                  >
                    {isCompleted ? (
                      <CheckCircle2 size={24} color="#3D8B5E" />
                    ) : (
                      <Circle size={24} color="#D0CCC5" />
                    )}
                    <View style={styles.checkItemContent}>
                      <Text
                        style={[
                          styles.checkItemTitle,
                          isCompleted && styles.checkItemTitleDone,
                        ]}
                      >
                        {item.title}
                      </Text>
                      {item.description ? (
                        <Text style={styles.checkItemDescription}>
                          {item.description}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                No checklist items for this stage
              </Text>
            </View>
          )}
        </View>

        {/* Tip Card */}
        {STAGE_TIPS[selectedStage] ? (
          <View style={styles.tipCard}>
            <Info size={18} color="#3D8B5E" style={{ marginTop: 2 }} />
            <Text style={styles.tipText}>{STAGE_TIPS[selectedStage]}</Text>
          </View>
        ) : null}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerCenter: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  subtitle: {
    fontSize: 13,
    color: "#999999",
    marginTop: 2,
  },
  progressCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
  },
  progressText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#3D8B5E",
  },
  stageTabs: {
    paddingHorizontal: 24,
    gap: 8,
    marginBottom: 20,
  },
  stageTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E0DDD8",
  },
  stageTabActive: {
    backgroundColor: "#3D8B5E",
    borderColor: "#3D8B5E",
  },
  stageTabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666666",
  },
  stageTabTextActive: {
    color: "#FFFFFF",
  },
  content: {
    paddingHorizontal: 24,
  },
  checkItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
    gap: 12,
  },
  checkItemContent: {
    flex: 1,
  },
  checkItemTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1A1A",
  },
  checkItemTitleDone: {
    textDecorationLine: "line-through",
    color: "#999999",
  },
  checkItemDescription: {
    fontSize: 13,
    color: "#999999",
    marginTop: 3,
  },
  emptyState: {
    padding: 32,
    alignItems: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: "#999999",
  },
  tipCard: {
    flexDirection: "row",
    backgroundColor: "#E8F5E9",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 24,
    marginTop: 12,
    gap: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: "#2E7D32",
    lineHeight: 20,
  },
});
