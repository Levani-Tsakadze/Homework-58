import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
} from "react-native";
import axios from "axios";

const API = "http://10.0.2.2:5000/api";
const BASE = "http://10.0.2.2:5000";

export default function UserProfileScreen({ route, navigation }) {
  const { userId } = route.params;
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    fetchUser();
    fetchPosts();
  }, [userId]);

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API}/users/${userId}`);
      setUser(res.data);
    } catch {
      // ignore
    }
  };

  const fetchPosts = async () => {
    try {
      const res = await axios.get(`${API}/posts/user/${userId}`);
      setPosts(res.data);
    } catch {
      // ignore
    }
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
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.backBtn}>Back</Text>
            </TouchableOpacity>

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

            {posts.length > 0 && (
              <Text style={styles.sectionTitle}>Posts</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>This user has no posts yet.</Text>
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
  backBtn: {
    alignSelf: "flex-start",
    color: "#4A90D9",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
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
    marginBottom: 24,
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
