import { useRouter, usePathname } from "expo-router";
import { House, User } from "lucide-react-native";
import * as React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { useYboardAuth } from "@yboard/auth-mobile";
import { useEffect } from "react";
import * as Haptics from "expo-haptics";

const AppSidebar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useYboardAuth();
  const [activeTab, setActiveTab] = React.useState("/");

  useEffect(() => {
    setActiveTab(pathname);
  }, [pathname]);

  const handleTabPress = (route: string) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setActiveTab(route);
    router.push(route);
  };

  const TabButton = ({
    route,
    icon: Icon,
    label,
    accessibilityLabel,
  }: {
    route: string;
    icon: React.ComponentType<any>;
    label: string;
    accessibilityLabel: string;
  }) => {
    const isActive = activeTab === route;

    return (
      <TouchableOpacity
        style={styles.tabButton}
        onPress={() => handleTabPress(route)}
        accessibilityLabel={accessibilityLabel}
        activeOpacity={0.7}
      >
        <View style={[styles.iconCircle, isActive && styles.iconCircleActive]}>
          <Icon
            size={22}
            color={isActive ? "#FFFFFF" : "#6B7280"}
            strokeWidth={isActive ? 2.5 : 2}
          />
        </View>
        <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[styles.container, Platform.OS === "ios" && styles.iosPadding]}
    >
      <View style={styles.border} />
      <View style={styles.inner}>
        <View style={styles.row}>
          {!user ? (
            <TabButton
              route="/Login"
              icon={House}
              label="Login"
              accessibilityLabel="Login"
            />
          ) : (
            <TabButton
              route="/"
              icon={User}
              label="Profile"
              accessibilityLabel="User Profile"
            />
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    paddingBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  iosPadding: {
    paddingBottom: 32,
  },
  border: {
    height: 1,
    backgroundColor: "#F3F4F6",
    width: "100%",
  },
  inner: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    gap: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 16,
    minHeight: 64,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    backgroundColor: "transparent",
  },
  iconCircleActive: {
    backgroundColor: "#6366F1",
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 2,
    color: "#6B7280",
  },
  tabLabelActive: {
    color: "#6366F1",
    fontWeight: "600",
  },
});

export default AppSidebar;
