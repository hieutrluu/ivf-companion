import { useYboardAuth } from "@yboard/auth-mobile";
import { useRouter } from "expo-router";
import { Heart } from "lucide-react-native";
import { useEffect } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const { user, signIn, isLoading } = useYboardAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !isLoading) {
      router.replace("/(tabs)/");
    }
  }, [user, isLoading]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#3D8B5E" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleSignIn = async () => {
    try {
      await signIn();
    } catch {
      // silently handle
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Heart Icon */}
        <View style={styles.iconContainer}>
          <Heart size={40} color="#3D8B5E" />
        </View>

        {/* Title */}
        <Text style={styles.title}>Welcome to IVF Companion</Text>
        <Text style={styles.subtitle}>
          Enter your phone number to get started
        </Text>

        {/* Login Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={handleSignIn}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Click to login</Text>
        </TouchableOpacity>

        {/* Terms */}
        <Text style={styles.terms}>
          By continuing, you agree to our Terms & Privacy Policy.
        </Text>
      </View>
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
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#999999",
    fontWeight: "500",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#1A1A1A",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#999999",
    textAlign: "center",
    marginBottom: 40,
  },
  button: {
    backgroundColor: "#3D8B5E",
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
    shadowColor: "#3D8B5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  terms: {
    fontSize: 12,
    color: "#BBBBBB",
    textAlign: "center",
    marginTop: 24,
    lineHeight: 18,
  },
});
