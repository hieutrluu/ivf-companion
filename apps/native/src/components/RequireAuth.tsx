import { View, Text, ActivityIndicator } from "react-native";
import { db } from "@/src/lib/db";

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, isLoading } = db.useAuth();

  if (isLoading) {
    return (
      <View
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <ActivityIndicator size="large" />
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <Text>You must be signed in to access this page.</Text>
      </View>
    );
  }

  return <>{children}</>;
};

export default RequireAuth;
