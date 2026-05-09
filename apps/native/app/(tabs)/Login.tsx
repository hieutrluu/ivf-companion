import { useRouter } from "expo-router";
import { Heart } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "@/src/lib/db";

export default function LoginScreen() {
  const { user, isLoading } = db.useAuth();
  const router = useRouter();

  const [stage, setStage] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && !isLoading) {
      router.replace("/(tabs)/");
    }
  }, [user, isLoading, router]);

  const sendCode = async () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError(null);
    try {
      await db.auth.sendMagicCode({ email: trimmed });
      setStage("code");
    } catch (e: unknown) {
      setError(extractErrorMessage(e, "Could not send code. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const verifyCode = async () => {
    const trimmedCode = code.trim();
    const trimmedEmail = email.trim();
    if (!trimmedCode) return;
    setSubmitting(true);
    setError(null);
    try {
      await db.auth.signInWithMagicCode({
        email: trimmedEmail,
        code: trimmedCode,
        extraFields: {
          firstName: firstName.trim() || trimmedEmail.split("@")[0] || "",
          role: "patient",
          createdAt: Date.now(),
        },
      });
    } catch (e: unknown) {
      setError(extractErrorMessage(e, "Invalid code. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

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

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Heart size={40} color="#3D8B5E" />
          </View>

          <Text style={styles.title}>Welcome to IVF Companion</Text>
          <Text style={styles.subtitle}>
            {stage === "email"
              ? "Sign in with your email to get started"
              : `Enter the code we sent to ${email}`}
          </Text>

          {stage === "email" ? (
            <View style={styles.formBlock}>
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="#BBBBBB"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                First name (optional)
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Jane"
                placeholderTextColor="#BBBBBB"
                value={firstName}
                onChangeText={setFirstName}
              />

              <TouchableOpacity
                style={[styles.button, submitting && styles.buttonDisabled]}
                onPress={sendCode}
                disabled={submitting || !email.trim()}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>Send code</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.formBlock}>
              <Text style={styles.fieldLabel}>Magic code</Text>
              <TextInput
                style={styles.input}
                placeholder="123456"
                placeholderTextColor="#BBBBBB"
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />

              <TouchableOpacity
                style={[styles.button, submitting && styles.buttonDisabled]}
                onPress={verifyCode}
                disabled={submitting || !code.trim()}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>Sign in</Text>
                )}
              </TouchableOpacity>

              <Pressable
                onPress={() => {
                  setStage("email");
                  setCode("");
                  setError(null);
                }}
                style={styles.linkButton}
              >
                <Text style={styles.linkText}>Use a different email</Text>
              </Pressable>
            </View>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Text style={styles.terms}>
            By continuing, you agree to our Terms & Privacy Policy.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function extractErrorMessage(e: unknown, fallback: string): string {
  if (typeof e === "object" && e !== null) {
    const maybeBody = (e as { body?: { message?: unknown } }).body;
    if (
      typeof maybeBody === "object" &&
      maybeBody !== null &&
      typeof maybeBody.message === "string"
    ) {
      return maybeBody.message;
    }
    const maybeMessage = (e as { message?: unknown }).message;
    if (typeof maybeMessage === "string") return maybeMessage;
  }
  return fallback;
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
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E8F5E9",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 24,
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
    marginBottom: 28,
  },
  formBlock: {
    width: "100%",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666666",
    marginBottom: 6,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#1A1A1A",
    borderWidth: 1,
    borderColor: "#E0DDD8",
  },
  button: {
    backgroundColor: "#3D8B5E",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 22,
    shadowColor: "#3D8B5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  linkButton: {
    alignItems: "center",
    marginTop: 12,
  },
  linkText: {
    color: "#3D8B5E",
    fontSize: 13,
    fontWeight: "500",
  },
  errorText: {
    color: "#B23A3A",
    marginTop: 14,
    textAlign: "center",
    fontSize: 13,
  },
  terms: {
    fontSize: 12,
    color: "#BBBBBB",
    textAlign: "center",
    marginTop: 24,
    lineHeight: 18,
  },
});
