import { useEffect, useState } from "react";
import { useYboardAuth } from "@yboard/auth-mobile";
import { View, Text, ActivityIndicator } from "react-native";

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { getUser, isLoading } = useYboardAuth();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function fetchUser() {
      const user = await getUser();
      setUser(user);
    }
    fetchUser();
  }, [getUser]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>You must be signed in to access this page.</Text>
      </View>
    );
  }

  return <>{children}</>;
};

export default RequireAuth;
