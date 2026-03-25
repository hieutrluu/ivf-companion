import { useRouter, usePathname } from "expo-router";
import {
  House,
  Pill,
  BookOpen,
  User,
} from "lucide-react-native";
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
  }: {
    route: string;
    icon: React.ComponentType<{ size: number; color: string; strokeWidth?: number }>;
    label: string;
  }) => {
    const isActive = activeTab === route;

    return (
      <TouchableOpacity
        style={styles.tabButton}
        onPress={() => handleTabPress(route)}
        accessibilityLabel={label}
        activeOpacity={0.7}
      >
        <View style={[styles.iconCircle, isActive && styles.iconCircleActive]}>
          <Icon
            size={22}
            color={isActive ? "#FFFFFF" : "#999999"}
            strokeWidth={isActive ? 2.5 : 2}
          />
        </View>
        <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (!user) {
    return null;
  }

  return (
    <View
      style={[styles.container, Platform.OS === "ios" && styles.iosPadding]}
    >
      <View style={styles.inner}>
        <View style={styles.row}>
          <TabButton route="/" icon={House} label="HOME" />
          <TabButton route="/medications" icon={Pill} label="MEDS" />
          <TabButton route="/journal" icon={BookOpen} label="JOURNAL" />
          <TabButton route="/profile" icon={User} label="PROFILE" />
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
  inner: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
    backgroundColor: "transparent",
  },
  iconCircleActive: {
    backgroundColor: "#3D8B5E",
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
    color: "#999999",
    letterSpacing: 0.5,
  },
  tabLabelActive: {
    color: "#3D8B5E",
  },
});

export default AppSidebar;
