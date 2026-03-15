import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Image,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

const API = "http://10.0.2.2:5000/api";
const BASE = "http://10.0.2.2:5000";

export default function ProfileScreen({ route, navigation }) {
  const [user, setUser] = useState(route.params?.user || null);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    if (!user) autologin();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (user) fetchMyPosts();
    }, [user])
  );

  const autologin = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return navigation.replace("Login");

      const res = await axios.get(`${API}/auth/autologin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.data.user);
    } catch {
      await AsyncStorage.removeItem("token");
      navigation.replace("Login");
    }
  };

  const fetchMyPosts = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.get(`${API}/posts/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(res.data);
    } catch {
      // ignore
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

  const renderPost = ({ item }) => (
    <View style={styles.postCard}>
      {item.image && (
        <Image source={{ uri: `${BASE}${item.image}` }} style={styles.postImage} />
      )}
      <Text style={styles.postTitle}>{item.title}</Text>
      <Text style={styles.postBody}>{item.body}</Text>
      <Text style={styles.postDate}>
        {new Date(item.createdAt).toLocaleDateString()}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item._id}
        renderItem={renderPost}
        ListHeaderComponent={
          <View style={styles.header}>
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
            </View>

            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => navigation.navigate("CreatePost")}
              >
                <Text style={styles.addBtnText}>+ New Post</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.searchBtn}
                onPress={() => navigation.navigate("Search")}
              >
                <Text style={styles.searchBtnText}>Search Users</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>

            {posts.length > 0 && (
              <Text style={styles.sectionTitle}>My Posts</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No posts yet. Create your first post!</Text>
        }
        contentContainerStyle={styles.list}
      />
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
    backgroundColor: "#f5f5f5",
  },
  list: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: "center",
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
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: "100%",
    marginBottom: 20,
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
  btnRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  addBtn: {
    backgroundColor: "#4A90D9",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  searchBtn: {
    backgroundColor: "#27ae60",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  searchBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  logoutBtn: {
    backgroundColor: "#e74c3c",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 48,
    marginBottom: 24,
  },
  logoutText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  postCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  postImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 6,
  },
  postBody: {
    fontSize: 15,
    color: "#444",
    marginBottom: 8,
  },
  postDate: {
    fontSize: 12,
    color: "#aaa",
  },
  emptyText: {
    textAlign: "center",
    color: "#aaa",
    fontSize: 15,
    marginTop: 20,
  },
});
