import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API = "http://10.0.2.2:5000/api";

export default function ProfileScreen({ route, navigation }) {
  const [user, setUser] = useState(route.params?.user || null);

  useEffect(() => {
    if (!user) {
      autologin();
    }
  }, []);

  const autologin = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        navigation.replace("Login");
        return;
      }

      const res = await axios.get(`${API}/auth/autologin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.data.user);
    } catch {
      await AsyncStorage.removeItem("token");
      navigation.replace("Login");
    }
  };

  const handleLogout = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      await axios.post(`${API}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore
    }
    await AsyncStorage.removeItem("token");
    navigation.replace("Login");
  };

  if (!user) return null;

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {user.username?.charAt(0).toUpperCase()}
        </Text>
      </View>

      <Text style={styles.name}>{user.username}</Text>

      <View style={styles.card}>
        <InfoRow label="Email" value={user.email} />
        <InfoRow label="Username" value={user.username} />
        {user.age != null && <InfoRow label="Age" value={String(user.age)} />}
        {user._id && <InfoRow label="ID" value={user._id} />}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    paddingTop: 80,
    padding: 24,
    backgroundColor: "#f5f5f5",
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#4A90D9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarText: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
  },
  name: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 24,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: "100%",
    marginBottom: 32,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  label: {
    fontSize: 15,
    color: "#888",
  },
  value: {
    fontSize: 15,
    fontWeight: "500",
  },
  logoutBtn: {
    backgroundColor: "#e74c3c",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 48,
  },
  logoutText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});
