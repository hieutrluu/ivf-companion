import React from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import { useRouter } from "expo-router";
import { Bell, CheckSquare } from "lucide-react-native";
import { useEffect } from "react";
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

const IVF_STAGES = [
  "Stimulation",
  "Retrieval",
  "Fertilize",
  "Culture",
  "Transfer",
  "Test",
];

export default function HomeScreen() {
  const { user, isLoading } = useYboardAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: profile } = useQuery(
    orpc.patientProfiles.selectAll.queryOptions(),
  );

  const { data: checklistItems } = useQuery(
    orpc.checklistItems.selectAll.queryOptions(),
  );

  const { data: completions } = useQuery(
    orpc.checklistCompletions.selectAll.queryOptions(),
  );

  useEffect(() => {
    if (!user && !isLoading) {
      router.replace("/(tabs)/Login");
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#3D8B5E" />
        </View>
      </SafeAreaView>
    );
  }

  if (!user) return null;

  const currentProfile = profile?.[0];
  const currentStage = currentProfile?.currentStage ?? "stimulation";
  const currentStageDay = currentProfile?.currentStageDay ?? 1;
  const currentStageIndex = IVF_STAGES.findIndex(
    (s) => s.toLowerCase() === currentStage?.toLowerCase(),
  );
  const userName = user.firstName ?? user.email?.split("@")[0] ?? "there";

  const todayStr = new Date().toISOString().split("T")[0];
  const completionMap = new Map<string, string>();
  completions
    ?.filter((c) => c.date === todayStr)
    ?.forEach((c) => {
      completionMap.set(c.checklistItemId, c.id);
    });

  const toggleMutation = useMutation({
    mutationFn: async ({
      itemId,
      isCompleted,
    }: {
      itemId: string;
      isCompleted: boolean;
    }) => {
      const activeProfile = currentProfile;
      if (!activeProfile) return;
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
              patientId: activeProfile.id,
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

  const stageDescriptions: Record<string, string> = {
    stimulation:
      "Ovarian stimulation to develop multiple follicles. Continue daily injections and monitor progress.",
    retrieval: "Egg retrieval procedure. Follow pre-op instructions carefully.",
    fertilization:
      "Eggs are being fertilized in the lab. Rest and await updates.",
    culture:
      "Embryos are developing in culture. Lab team monitors daily progress.",
    transfer: "Embryo transfer day. Follow post-transfer care instructions.",
    pregnancy_test:
      "Two-week wait period. Take your pregnancy test as scheduled.",
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.userName}>{userName}</Text>
          </View>
          <TouchableOpacity style={styles.bellButton}>
            <Bell size={22} color="#1A1A1A" />
          </TouchableOpacity>
        </View>

        {/* Journey Progress */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your IVF Journey</Text>
          <View style={styles.stagesRow}>
            {IVF_STAGES.map((stage, index) => {
              const isActive = index === currentStageIndex;
              const isPast = index < currentStageIndex;
              return (
                <View key={stage} style={styles.stageItem}>
                  <View
                    style={[
                      styles.stageDot,
                      isPast && styles.stageDotPast,
                      isActive && styles.stageDotActive,
                    ]}
                  />
                  <Text
                    style={[
                      styles.stageLabel,
                      isActive && styles.stageLabelActive,
                    ]}
                  >
                    {stage}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Current Stage Card */}
        <TouchableOpacity
          style={styles.stageCard}
          onPress={() => router.push("/(tabs)/checklist")}
          activeOpacity={0.8}
        >
          <View style={styles.stageCardHeader}>
            <Text style={styles.stageCardTitle}>
              {IVF_STAGES[currentStageIndex >= 0 ? currentStageIndex : 0]} — Day{" "}
              {currentStageDay}
            </Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>Active</Text>
            </View>
          </View>
          <Text style={styles.stageCardDescription}>
            {stageDescriptions[currentStage ?? "stimulation"] ??
              "Continue following your treatment plan."}
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(
                    ((currentStageDay ?? 1) / 14) * 100,
                    100,
                  )}%`,
                },
              ]}
            />
          </View>
        </TouchableOpacity>

        {/* Today's Checklist */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Checklist</Text>
          {checklistItems && checklistItems.length > 0 ? (
            checklistItems.slice(0, 5).map((item) => {
              const isCompleted = completionMap.has(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.checklistItem}
                  onPress={() =>
                    toggleMutation.mutate({
                      itemId: item.id,
                      isCompleted,
                    })
                  }
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isCompleted && styles.checkboxChecked,
                    ]}
                  >
                    {isCompleted && (
                      <CheckSquare size={20} color="#FFFFFF" />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.checklistText,
                      isCompleted && styles.checklistTextDone,
                    ]}
                  >
                    {item.title}
                  </Text>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                No checklist items for today
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F4F1",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  greeting: {
    fontSize: 14,
    color: "#666666",
  },
  userName: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  bellButton: {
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
  section: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 16,
  },
  stagesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stageItem: {
    alignItems: "center",
    flex: 1,
  },
  stageDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E0DDD8",
    marginBottom: 6,
  },
  stageDotPast: {
    backgroundColor: "#3D8B5E",
  },
  stageDotActive: {
    backgroundColor: "#3D8B5E",
    borderWidth: 3,
    borderColor: "#C8E6C9",
  },
  stageLabel: {
    fontSize: 10,
    color: "#999999",
    textAlign: "center",
  },
  stageLabelActive: {
    color: "#3D8B5E",
    fontWeight: "600",
  },
  stageCard: {
    marginHorizontal: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  stageCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  stageCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1A1A",
  },
  activeBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3D8B5E",
  },
  stageCardDescription: {
    fontSize: 13,
    color: "#666666",
    lineHeight: 20,
    marginBottom: 16,
  },
  progressBar: {
    height: 6,
    backgroundColor: "#E8F5E9",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#3D8B5E",
    borderRadius: 3,
  },
  checklistItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#D0CCC5",
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: "#3D8B5E",
    borderColor: "#3D8B5E",
  },
  checklistText: {
    fontSize: 15,
    color: "#1A1A1A",
    flex: 1,
  },
  checklistTextDone: {
    textDecorationLine: "line-through",
    color: "#999999",
  },
  emptyState: {
    padding: 24,
    alignItems: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: "#999999",
  },
});
