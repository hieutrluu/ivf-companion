import React from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import {
  Building2,
  CheckCircle,
  Crown,
  LogOut,
  Mail,
  Shield,
  User as UserIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/src/utils/query-client";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function UserScreen() {
  const { signOut, isLoading, role, user } = useYboardAuth();
  const router = useRouter();

  // Backend API health check
  const { data: healthStatus, error: healthError } = useQuery(
    orpc.healthCheck.queryOptions(),
  );

  // Redirect to Login when user logs out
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

  const getRoleColor = (userRole: string | null) => {
    switch (userRole?.toLowerCase()) {
      case "admin":
        return { bg: "#FEF3C7", text: "#92400E", icon: "#F59E0B" };
      case "owner":
        return { bg: "#DBEAFE", text: "#1E40AF", icon: "#3B82F6" };
      case "member":
        return { bg: "#D1FAE5", text: "#065F46", icon: "#10B981" };
      default:
        return { bg: "#F3F4F6", text: "#374151", icon: "#6B7280" };
    }
  };

  const roleColors = getRoleColor(role ?? "");

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading your profile...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <UserIcon size={64} color="#E5E7EB" />
          <Text style={styles.emptyTitle}>Login to view Profile</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <React.Suspense fallback={<ActivityIndicator />}>
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ title: "Profile" }} />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Profile Card */}
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <View style={styles.avatarContainer}>
                  <UserIcon size={32} color="#6366F1" />
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>
                    {user.firstName && user.lastName
                      ? `${user.firstName} ${user.lastName}`
                      : user.email?.split("@")[0] || "User"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Backend API Status */}
            <View style={styles.apiCard}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View
                    style={[
                      styles.cardIcon,
                      {
                        backgroundColor:
                          healthStatus === "OK" ? "#D1FAE5" : "#FEE2E2",
                      },
                    ]}
                  >
                    <CheckCircle
                      size={20}
                      color={healthStatus === "OK" ? "#10B981" : "#EF4444"}
                    />
                  </View>
                  <Text style={styles.cardTitle}>Backend API</Text>
                </View>
              </View>
              <View style={styles.cardContent}>
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>Health Check</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      healthStatus !== "OK" && { backgroundColor: "#FEE2E2" },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        healthStatus !== "OK" && { backgroundColor: "#EF4444" },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        healthStatus !== "OK" && { color: "#991B1B" },
                      ]}
                    >
                      {healthError
                        ? `Error: ${healthError.message}`
                        : (healthStatus ?? "Loading...")}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Information Cards */}
            <View style={styles.cardsContainer}>
              {/* Account Information */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.cardIcon}>
                      <Mail size={20} color="#6366F1" />
                    </View>
                    <Text style={styles.cardTitle}>Account Information</Text>
                  </View>
                </View>
                <View style={styles.cardContent}>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Email Address</Text>
                    <Text style={styles.infoValue}>{user.email}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Account Status</Text>
                    <View style={styles.statusBadge}>
                      <View style={styles.statusDot} />
                      <Text style={styles.statusText}>Active</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Organization Information */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.cardIcon}>
                      <Building2 size={20} color="#6366F1" />
                    </View>
                    <Text style={styles.cardTitle}>Organization</Text>
                  </View>
                </View>
                <View style={styles.cardContent}>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Your Role</Text>
                    <View
                      style={[
                        styles.roleBadge,
                        { backgroundColor: roleColors.bg },
                      ]}
                    >
                      {role === "admin" && (
                        <Crown size={14} color={roleColors.icon} />
                      )}
                      {role === "owner" && (
                        <Shield size={14} color={roleColors.icon} />
                      )}
                      {role === "member" && (
                        <CheckCircle size={14} color={roleColors.icon} />
                      )}
                      <Text
                        style={[styles.roleText, { color: roleColors.text }]}
                      >
                        {role
                          ? role.charAt(0).toUpperCase() + role.slice(1)
                          : "Member"}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              style={styles.signOutButtonLarge}
              onPress={handleSignOut}
              activeOpacity={0.7}
            >
              <LogOut size={20} color="#EF4444" />
              <Text style={styles.signOutButtonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </React.Suspense>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFA",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#6B7280",
  },
  signOutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 20,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 16,
    color: "#6B7280",
    marginBottom: 12,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  roleText: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  cardsContainer: {
    gap: 16,
    marginBottom: 32,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  apiCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EEF2FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  cardSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 2,
  },
  cardContent: {
    gap: 16,
  },
  infoItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "500",
    textAlign: "right",
    flex: 1,
  },
  codeContainer: {
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  codeText: {
    fontSize: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    color: "#374151",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10B981",
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#065F46",
  },
  permissionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  permissionBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  permissionText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#166534",
    marginLeft: 6,
  },
  signOutButtonLarge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  signOutButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#EF4444",
    marginLeft: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FAFAFA",
  },
  loadingContent: {
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    backgroundColor: "#FAFAFA",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#374151",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
  },
});
