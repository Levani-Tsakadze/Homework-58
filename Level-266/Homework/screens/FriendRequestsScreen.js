import { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Animated,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

const API = "http://10.0.2.2:5000/api";

export default function FriendRequestsScreen({ navigation }) {
  const [tab, setTab] = useState("pending");
  const [pending, setPending] = useState([]);
  const [friends, setFriends] = useState([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPending();
      fetchFriends();
    }, [])
  );

  const getToken = () => AsyncStorage.getItem("token");

  const fetchPending = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`${API}/friends/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPending(res.data);
    } catch {}
  };

  const fetchFriends = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`${API}/friends/friends`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFriends(res.data);
    } catch {}
  };

  const handleAccept = async (id) => {
    try {
      const token = await getToken();
      await axios.put(`${API}/friends/accept/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPending((prev) => prev.filter((r) => r._id !== id));
      fetchFriends();
      Alert.alert("Success", "Friend request accepted!");
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed");
    }
  };

  const handleReject = async (id) => {
    try {
      const token = await getToken();
      await axios.put(`${API}/friends/reject/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPending((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed");
    }
  };

  const renderPendingItem = ({ item }) => (
    <View style={styles.requestCard}>
      <View style={styles.requestAvatar}>
        <Text style={styles.requestAvatarText}>
          {item.from?.username?.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.requestInfo}>
        <Text style={styles.requestName}>{item.from?.username}</Text>
        <Text style={styles.requestEmail}>{item.from?.email}</Text>
      </View>
      <View style={styles.requestActions}>
        <TouchableOpacity
          style={styles.acceptBtn}
          onPress={() => handleAccept(item._id)}
        >
          <Text style={styles.acceptText}>Accept</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.rejectBtn}
          onPress={() => handleReject(item._id)}
        >
          <Text style={styles.rejectText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderFriendItem = ({ item }) => (
    <TouchableOpacity
      style={styles.friendCard}
      onPress={() => navigation.navigate("UserProfile", { userId: item._id })}
    >
      <View style={styles.friendAvatar}>
        <Text style={styles.friendAvatarText}>
          {item.username?.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.username}</Text>
        <Text style={styles.friendEmail}>{item.email}</Text>
      </View>
      <Text style={styles.arrow}>{"\u203A"}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>{"\u2190"} Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Friends</Text>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, tab === "pending" && styles.tabActive]}
            onPress={() => setTab("pending")}
          >
            <Text style={[styles.tabText, tab === "pending" && styles.tabTextActive]}>
              Requests {pending.length > 0 ? `(${pending.length})` : ""}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === "friends" && styles.tabActive]}
            onPress={() => setTab("friends")}
          >
            <Text style={[styles.tabText, tab === "friends" && styles.tabTextActive]}>
              Friends ({friends.length})
            </Text>
          </TouchableOpacity>
        </View>

        {tab === "pending" ? (
          <FlatList
            data={pending}
            keyExtractor={(item) => item._id}
            renderItem={renderPendingItem}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No pending requests</Text>
            }
          />
        ) : (
          <FlatList
            data={friends}
            keyExtractor={(item) => item._id}
            renderItem={renderFriendItem}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No friends yet</Text>
            }
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f1a",
    paddingTop: 56,
    paddingHorizontal: 20,
  },
  backBtn: {
    color: "#6C63FF",
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 20,
  },
  tabRow: {
    flexDirection: "row",
    marginBottom: 20,
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: "#6C63FF",
  },
  tabText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#8888aa",
  },
  tabTextActive: {
    color: "#fff",
  },
  requestCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  requestAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FF9F43",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  requestAvatarText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  requestInfo: {
    flex: 1,
  },
  requestName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#e0e0f0",
  },
  requestEmail: {
    fontSize: 13,
    color: "#8888aa",
    marginTop: 2,
  },
  requestActions: {
    gap: 8,
  },
  acceptBtn: {
    backgroundColor: "#1DB954",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  acceptText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  rejectBtn: {
    backgroundColor: "transparent",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#FF6B6B",
  },
  rejectText: {
    color: "#FF6B6B",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  friendCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  friendAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  friendAvatarText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#e0e0f0",
  },
  friendEmail: {
    fontSize: 13,
    color: "#8888aa",
    marginTop: 2,
  },
  arrow: {
    fontSize: 28,
    color: "#555577",
  },
  emptyText: {
    textAlign: "center",
    color: "#555577",
    fontSize: 15,
    marginTop: 40,
  },
});
