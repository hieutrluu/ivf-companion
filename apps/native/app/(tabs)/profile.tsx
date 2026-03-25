import React from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Crypto from "expo-crypto";
import {
  LogOut,
  Heart,
} from "lucide-react-native";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc, client } from "@/src/utils/query-client";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { signOut, isLoading, user } = useYboardAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profileData } = useQuery(
    orpc.patientProfiles.selectAll.queryOptions(),
  );
  const currentProfile = profileData?.[0];

  const { data: notifPrefs } = useQuery(
    orpc.notificationPreferences.selectAll.queryOptions(),
  );
  const currentPrefs = notifPrefs?.[0];

  const updatePrefsMutation = useMutation({
    mutationFn: async (prefs: {
      medicationReminders?: boolean;
      appointmentAlerts?: boolean;
      wellnessTips?: boolean;
    }) => {
      if (currentPrefs) {
        return client.notificationPreferences.updateMany({
          items: [{ id: currentPrefs.id, ...prefs }],
        });
      }
      return client.notificationPreferences.insertMany({
        items: [
          {
            id: Crypto.randomUUID(),
            userId: user?.id ?? "",
            medicationReminders: prefs.medicationReminders ?? true,
            appointmentAlerts: prefs.appointmentAlerts ?? true,
            wellnessTips: prefs.wellnessTips ?? false,
          },
        ],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey:
          orpc.notificationPreferences.selectAll.queryOptions().queryKey,
      });
    },
  });

  useEffect(() => {
    if (!user && !isLoading) {
      router.replace("/(tabs)/Login");
    }
  }, [user, isLoading, router]);

  const handleSignOut = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      signOut();
    } else {
      signOut({ returnTo: process.env.EXPO_PUBLIC_WEB_URL! });
    }
  };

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

  const userName =
    user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : user.email?.split("@")[0] ?? "User";

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const currentStageName = currentProfile?.currentStage
    ? currentProfile.currentStage.charAt(0).toUpperCase() +
      currentProfile.currentStage.slice(1).replace("_", " ")
    : "Not set";

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Role Badge */}
          <View style={styles.roleBadgeTop}>
            <Heart size={12} color="#3D8B5E" />
            <Text style={styles.roleBadgeTopText}>Patient</Text>
          </View>

          {/* Profile Card */}
          <View style={styles.profileSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.profileName}>{userName}</Text>
            <Text style={styles.profileSubtitle}>
              IVF Patient · Cycle {currentProfile?.currentCycle ?? 1}
            </Text>
          </View>

          {/* Personal Information */}
          <View style={styles.infoCard}>
            <Text style={styles.cardTitle}>Personal Information</Text>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Role</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>Patient</Text>
              </View>
            </View>
            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Treating Doctor</Text>
              <Text style={styles.infoValue}>
                {currentProfile?.treatingDoctor ?? "Not set"}
              </Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Current Cycle</Text>
              <Text style={styles.infoValue}>
                Cycle {currentProfile?.currentCycle ?? 1}
              </Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Current Stage</Text>
              <Text style={styles.infoValue}>{currentStageName}</Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user.email ?? "—"}</Text>
            </View>
          </View>

          {/* Notifications */}
          <View style={styles.infoCard}>
            <Text style={styles.cardTitle}>Notifications</Text>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Medication Reminders</Text>
              <Switch
                value={currentPrefs?.medicationReminders ?? true}
                onValueChange={(val) =>
                  updatePrefsMutation.mutate({ medicationReminders: val })
                }
                trackColor={{ false: "#D0CCC5", true: "#3D8B5E" }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={styles.divider} />

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Appointment Alerts</Text>
              <Switch
                value={currentPrefs?.appointmentAlerts ?? true}
                onValueChange={(val) =>
                  updatePrefsMutation.mutate({ appointmentAlerts: val })
                }
                trackColor={{ false: "#D0CCC5", true: "#3D8B5E" }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={styles.divider} />

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Wellness Tips</Text>
              <Switch
                value={currentPrefs?.wellnessTips ?? false}
                onValueChange={(val) =>
                  updatePrefsMutation.mutate({ wellnessTips: val })
                }
                trackColor={{ false: "#D0CCC5", true: "#3D8B5E" }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Sign Out */}
          <TouchableOpacity
            style={styles.signOutButton}
            onPress={handleSignOut}
            activeOpacity={0.7}
          >
            <LogOut size={20} color="#E53935" />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>

          {/* Privacy & Version */}
          <TouchableOpacity style={styles.privacyLink}>
            <Text style={styles.privacyText}>Privacy Policy</Text>
          </TouchableOpacity>

          <Text style={styles.versionText}>IVF Companion v1.0.0</Text>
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
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  roleBadgeTop: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    alignSelf: "flex-start",
    gap: 4,
    marginBottom: 20,
  },
  roleBadgeTopText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3D8B5E",
  },
  profileSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: "700",
    color: "#3D8B5E",
  },
  profileName: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  profileSubtitle: {
    fontSize: 14,
    color: "#999999",
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1A1A",
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 14,
    color: "#666666",
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1A1A",
  },
  divider: {
    height: 1,
    backgroundColor: "#F0EDEA",
    marginVertical: 10,
  },
  roleBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3D8B5E",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1A1A1A",
  },
  signOutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FFCDD2",
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 16,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#E53935",
    marginLeft: 8,
  },
  privacyLink: {
    alignItems: "center",
    marginBottom: 8,
  },
  privacyText: {
    fontSize: 13,
    color: "#3D8B5E",
    fontWeight: "500",
  },
  versionText: {
    fontSize: 12,
    color: "#CCCCCC",
    textAlign: "center",
    marginBottom: 16,
  },
});
