import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API = "http://10.0.2.2:5000/api";
const BASE = "http://10.0.2.2:5000";

export default function UserProfileScreen({ route, navigation }) {
  const { userId } = route.params;
  const [currentUserId, setCurrentUserId] = useState(null);
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [commentModal, setCommentModal] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [friendStatus, setFriendStatus] = useState("none");
  const [requestId, setRequestId] = useState(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchCurrentUser();
    fetchUser();
    fetchPosts();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [userId]);

  const getToken = () => AsyncStorage.getItem("token");

  const fetchCurrentUser = async () => {
    try {
      const token = await getToken();
      if (token) {
        const res = await axios.get(`${API}/auth/autologin`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCurrentUserId(res.data.user._id);
        fetchFriendStatus(token);
      }
    } catch {}
  };

  const fetchFriendStatus = async (token) => {
    try {
      const res = await axios.get(`${API}/friends/status/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFriendStatus(res.data.status);
      if (res.data.requestId) setRequestId(res.data.requestId);
    } catch {}
  };

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API}/users/${userId}`);
      setUser(res.data);
    } catch {}
  };

  const fetchPosts = async () => {
    try {
      const res = await axios.get(`${API}/posts/user/${userId}`);
      setPosts(res.data);
    } catch {}
  };

  const handleSendRequest = async () => {
    try {
      const token = await getToken();
      await axios.post(`${API}/friends/send/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFriendStatus("sent");
      Alert.alert("Success", "Friend request sent!");
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed");
    }
  };

  const handleCancelRequest = async () => {
    try {
      const token = await getToken();
      await axios.delete(`${API}/friends/cancel/${requestId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFriendStatus("none");
      setRequestId(null);
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed");
    }
  };

  const handleAcceptRequest = async () => {
    try {
      const token = await getToken();
      await axios.put(`${API}/friends/accept/${requestId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFriendStatus("friends");
      setRequestId(null);
      Alert.alert("Success", "You are now friends!");
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed");
    }
  };

  const handleRejectRequest = async () => {
    try {
      const token = await getToken();
      await axios.put(`${API}/friends/reject/${requestId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFriendStatus("none");
      setRequestId(null);
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed");
    }
  };

  const handleLike = async (postId) => {
    try {
      const token = await getToken();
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
      const token = await getToken();
      const res = await axios.post(
        `${API}/comments/${commentModal}`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComments((prev) => [res.data, ...prev]);
      setCommentText("");
    } catch {}
  };

  if (!user) return null;

  const renderFriendButton = () => {
    if (currentUserId === userId) return null;

    switch (friendStatus) {
      case "friends":
        return (
          <View style={styles.friendActions}>
            <View style={styles.friendBadge}>
              <Text style={styles.friendBadgeText}>Friends</Text>
            </View>
            <TouchableOpacity
              style={styles.messageBtn}
              onPress={() =>
                navigation.navigate("Chat", {
                  friendId: userId,
                  friendName: user.username,
                })
              }
            >
              <Text style={styles.messageBtnText}>Message</Text>
            </TouchableOpacity>
          </View>
        );
      case "sent":
        return (
          <TouchableOpacity style={styles.cancelReqBtn} onPress={handleCancelRequest}>
            <Text style={styles.cancelReqText}>Cancel Request</Text>
          </TouchableOpacity>
        );
      case "received":
        return (
          <View style={styles.receivedRow}>
            <TouchableOpacity style={styles.acceptBtn} onPress={handleAcceptRequest}>
              <Text style={styles.acceptBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectBtn} onPress={handleRejectRequest}>
              <Text style={styles.rejectBtnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        );
      default:
        return (
          <TouchableOpacity style={styles.addFriendBtn} onPress={handleSendRequest}>
            <Text style={styles.addFriendText}>+ Add Friend</Text>
          </TouchableOpacity>
        );
    }
  };

  const renderPost = ({ item }) => {
    const isLiked = currentUserId && item.likes?.includes(currentUserId);
    return (
      <Animated.View style={[styles.postCard, { opacity: fadeAnim }]}>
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
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.backBtn}>{"\u2190"} Back</Text>
            </TouchableOpacity>

            <View style={styles.avatarGradient}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.username?.charAt(0).toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.name}>{user.username}</Text>

            {renderFriendButton()}

            <View style={styles.card}>
              <InfoRow label="Email" value={user.email} />
              <InfoRow label="Username" value={user.username} />
              {user.age != null && (
                <InfoRow label="Age" value={String(user.age)} />
              )}
            </View>

            {posts.length > 0 && (
              <Text style={styles.sectionTitle}>Posts</Text>
            )}
          </Animated.View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>This user has no posts yet.</Text>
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
                placeholderTextColor="#555577"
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
  backBtn: {
    alignSelf: "flex-start",
    color: "#6C63FF",
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 20,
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
    marginBottom: 16,
    color: "#fff",
  },

  // Friend request buttons
  friendActions: {
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  messageBtn: {
    backgroundColor: "#5B5FC7",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    shadowColor: "#5B5FC7",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  messageBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  addFriendBtn: {
    backgroundColor: "#6C63FF",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginBottom: 20,
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  addFriendText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  cancelReqBtn: {
    backgroundColor: "transparent",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#FF9F43",
  },
  cancelReqText: {
    color: "#FF9F43",
    fontSize: 16,
    fontWeight: "700",
  },
  friendBadge: {
    backgroundColor: "#1DB954",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  friendBadgeText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  receivedRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  acceptBtn: {
    backgroundColor: "#1DB954",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  acceptBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  rejectBtn: {
    backgroundColor: "transparent",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 2,
    borderColor: "#FF6B6B",
  },
  rejectBtnText: {
    color: "#FF6B6B",
    fontSize: 16,
    fontWeight: "700",
  },

  card: {
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 20,
    width: "100%",
    marginBottom: 24,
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

  // Modal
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
