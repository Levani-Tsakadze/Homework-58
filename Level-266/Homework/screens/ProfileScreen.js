import { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Image,
  Modal,
  TextInput,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

const API = "http://10.0.2.2:5000/api";
const BASE = "http://10.0.2.2:5000";

export default function ProfileScreen({ route, navigation }) {
  const [user, setUser] = useState(route.params?.user || null);
  const [posts, setPosts] = useState([]);
  const [commentModal, setCommentModal] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [pendingCount, setPendingCount] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    if (!user) autologin();
    else animateIn();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        fetchMyPosts();
        fetchPendingCount();
      }
    }, [user])
  );

  const animateIn = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 40,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const autologin = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return navigation.replace("Login");
      const res = await axios.get(`${API}/auth/autologin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.data.user);
      animateIn();
    } catch {
      await AsyncStorage.removeItem("token");
      navigation.replace("Login");
    }
  };

  const fetchPendingCount = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.get(`${API}/friends/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPendingCount(res.data.length);
    } catch {}
  };

  const fetchMyPosts = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.get(`${API}/posts/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts(res.data);
    } catch {}
  };

  const handleLike = async (postId) => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.put(`${API}/posts/${postId}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? res.data : p))
      );
    } catch {}
  };

  const openComments = async (postId) => {
    setCommentModal(postId);
    try {
      const res = await axios.get(`${API}/comments/${postId}`);
      setComments(res.data);
    } catch {}
  };

  const closeComments = () => {
    setCommentModal(null);
    setComments([]);
    setCommentText("");
  };

  const submitComment = async () => {
    if (!commentText.trim()) return;
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.post(
        `${API}/comments/${commentModal}`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComments((prev) => [res.data, ...prev]);
      setCommentText("");
    } catch {}
  };

  const handleLogout = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      await axios.post(`${API}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {}
    await AsyncStorage.removeItem("token");
    navigation.replace("Login");
  };

  if (!user) return null;

  const renderPost = ({ item, index }) => {
    const isLiked = item.likes?.includes(user._id);
    return (
      <Animated.View
        style={[
          styles.postCard,
          {
            opacity: fadeAnim,
            transform: [
              {
                translateY: slideAnim.interpolate({
                  inputRange: [0, 300],
                  outputRange: [0, 50 + index * 20],
                }),
              },
            ],
          },
        ]}
      >
        {item.image && (
          <Image source={{ uri: `${BASE}${item.image}` }} style={styles.postImage} />
        )}
        <Text style={styles.postTitle}>{item.title}</Text>
        <Text style={styles.postBody}>{item.body}</Text>
        <Text style={styles.postDate}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, isLiked && styles.actionBtnActive]}
            onPress={() => handleLike(item._id)}
          >
            <Text style={[styles.actionIcon, isLiked && styles.actionIconActive]}>
              {isLiked ? "\u2764\uFE0F" : "\u2661"}
            </Text>
            <Text style={[styles.actionText, isLiked && styles.actionTextActive]}>
              {item.likes?.length || 0}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openComments(item._id)}
          >
            <Text style={styles.actionIcon}>{"\uD83D\uDCAC"}</Text>
            <Text style={styles.actionText}>Comments</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item._id}
        renderItem={renderPost}
        ListHeaderComponent={
          <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
            <View style={styles.avatarGradient}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.username?.charAt(0).toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.name}>{user.username}</Text>

            <View style={styles.card}>
              <InfoRow label="Email" value={user.email} />
              <InfoRow label="Username" value={user.username} />
              {user.age != null && (
                <InfoRow label="Age" value={String(user.age)} />
              )}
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

            <TouchableOpacity
              style={styles.friendsBtn}
              onPress={() => navigation.navigate("FriendRequests")}
            >
              <Text style={styles.friendsBtnText}>
                Friends {pendingCount > 0 ? `(${pendingCount} new)` : ""}
              </Text>
              {pendingCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{pendingCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.messagesBtn}
              onPress={() => navigation.navigate("Conversations")}
            >
              <Text style={styles.messagesBtnText}>Messages</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>

            {posts.length > 0 && (
              <Text style={styles.sectionTitle}>My Posts</Text>
            )}
          </Animated.View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No posts yet. Create your first post!
          </Text>
        }
        contentContainerStyle={styles.list}
      />

      <Modal
        visible={!!commentModal}
        animationType="slide"
        transparent
        onRequestClose={closeComments}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalContainer}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Comments</Text>
              <TouchableOpacity onPress={closeComments}>
                <Text style={styles.modalClose}>{"\u2715"}</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={comments}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.commentAvatarText}>
                      {item.author?.username?.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.commentContent}>
                    <Text style={styles.commentAuthor}>
                      {item.author?.username}
                    </Text>
                    <Text style={styles.commentText}>{item.text}</Text>
                    <Text style={styles.commentDate}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyComments}>
                  No comments yet. Be the first!
                </Text>
              }
              style={styles.commentsList}
            />

            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="Write a comment..."
                value={commentText}
                onChangeText={setCommentText}
              />
              <TouchableOpacity
                style={styles.commentSendBtn}
                onPress={submitComment}
              >
                <Text style={styles.commentSendText}>Send</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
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
    backgroundColor: "#0f0f1a",
  },
  list: {
    padding: 20,
    paddingTop: 56,
  },
  header: {
    alignItems: "center",
  },
  avatarGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#1a1a2e",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#6C63FF",
    fontSize: 38,
    fontWeight: "bold",
  },
  name: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#fff",
  },
  card: {
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 20,
    width: "100%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a4a",
  },
  label: {
    fontSize: 15,
    color: "#8888aa",
  },
  value: {
    fontSize: 15,
    fontWeight: "500",
    color: "#e0e0f0",
  },
  btnRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  addBtn: {
    backgroundColor: "#6C63FF",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  searchBtn: {
    backgroundColor: "#1DB954",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  searchBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  friendsBtn: {
    backgroundColor: "#FF9F43",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#FF9F43",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  friendsBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#FF6B6B",
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
    paddingHorizontal: 6,
  },
  badgeText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
  },
  messagesBtn: {
    backgroundColor: "#5B5FC7",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginBottom: 12,
    shadowColor: "#5B5FC7",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  messagesBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  logoutBtn: {
    backgroundColor: "transparent",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 48,
    marginBottom: 28,
    borderWidth: 2,
    borderColor: "#FF6B6B",
  },
  logoutText: {
    color: "#FF6B6B",
    fontSize: 17,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    alignSelf: "flex-start",
    marginBottom: 16,
    color: "#fff",
  },
  postCard: {
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  postImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 14,
  },
  postTitle: {
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 6,
    color: "#fff",
  },
  postBody: {
    fontSize: 15,
    color: "#a0a0c0",
    marginBottom: 10,
    lineHeight: 22,
  },
  postDate: {
    fontSize: 12,
    color: "#555577",
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#2a2a4a",
    paddingTop: 12,
    gap: 20,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "#12122a",
  },
  actionBtnActive: {
    backgroundColor: "#2d1a3e",
  },
  actionIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  actionIconActive: {
    color: "#FF6B6B",
  },
  actionText: {
    fontSize: 14,
    color: "#8888aa",
    fontWeight: "500",
  },
  actionTextActive: {
    color: "#FF6B6B",
  },
  emptyText: {
    textAlign: "center",
    color: "#555577",
    fontSize: 15,
    marginTop: 20,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#1a1a2e",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "75%",
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a4a",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  modalClose: {
    fontSize: 22,
    color: "#8888aa",
    padding: 4,
  },
  commentsList: {
    paddingHorizontal: 16,
  },
  commentItem: {
    flexDirection: "row",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a4a",
  },
  commentAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  commentAvatarText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  commentContent: {
    flex: 1,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#e0e0f0",
    marginBottom: 3,
  },
  commentText: {
    fontSize: 15,
    color: "#a0a0c0",
    lineHeight: 20,
  },
  commentDate: {
    fontSize: 11,
    color: "#555577",
    marginTop: 4,
  },
  emptyComments: {
    textAlign: "center",
    color: "#555577",
    fontSize: 14,
    paddingVertical: 30,
  },
  commentInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#2a2a4a",
    gap: 10,
  },
  commentInput: {
    flex: 1,
    backgroundColor: "#12122a",
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 15,
    color: "#fff",
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  commentSendBtn: {
    backgroundColor: "#6C63FF",
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  commentSendText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
