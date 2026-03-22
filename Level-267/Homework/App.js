import { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

import { SocketProvider } from "./context/SocketContext";

import LoginScreen from "./screens/LoginScreen";
import SignupScreen from "./screens/SignupScreen";
import ProfileScreen from "./screens/ProfileScreen";
import CreatePostScreen from "./screens/CreatePostScreen";
import SearchScreen from "./screens/SearchScreen";
import UserProfileScreen from "./screens/UserProfileScreen";
import FriendRequestsScreen from "./screens/FriendRequestsScreen";
import ConversationsScreen from "./screens/ConversationsScreen";
import ChatScreen from "./screens/ChatScreen";

const Stack = createNativeStackNavigator();
const API = "http://10.0.2.2:5000/api";

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);
  const [autoUser, setAutoUser] = useState(null);

  useEffect(() => {
    const checkToken = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (token) {
          const res = await axios.get(`${API}/auth/autologin`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setAutoUser(res.data.user);
          setInitialRoute("Profile");
        } else {
          setInitialRoute("Login");
        }
      } catch {
        setInitialRoute("Login");
      }
    };
    checkToken();
  }, []);

  if (!initialRoute) return null;

  return (
    <SocketProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            initialParams={autoUser ? { user: autoUser } : undefined}
          />
          <Stack.Screen name="CreatePost" component={CreatePostScreen} />
          <Stack.Screen name="Search" component={SearchScreen} />
          <Stack.Screen name="UserProfile" component={UserProfileScreen} />
          <Stack.Screen name="FriendRequests" component={FriendRequestsScreen} />
          <Stack.Screen name="Conversations" component={ConversationsScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SocketProvider>
  );
}
