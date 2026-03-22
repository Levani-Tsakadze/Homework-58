import { useEffect, useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { io } from "socket.io-client";
import { useFocusEffect } from "@react-navigation/native";

const API = "http://10.0.2.2:5000/api";
const SOCKET_URL = "http://10.0.2.2:5000";

export default function ChatScreen({ route, navigation }) {
  const { friendId, friendName } = route.params;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const socketRef = useRef(null);
  const flatListRef = useRef(null);
  const typingTimeout = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();

    init();
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (currentUserId) {
        markAsRead();
      }
    }, [currentUserId])
  );

  const init = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.get(`${API}/auth/autologin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const userId = res.data.user._id;
      setCurrentUserId(userId);

      // Fetch existing messages
      const msgRes = await axios.get(`${API}/messages/${friendId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessages(msgRes.data);

      // Mark as read
      await axios.put(`${API}/messages/read/${friendId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Connect socket
      const socket = io(SOCKET_URL);
      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("join", userId);
      });

      socket.on("newMessage", (message) => {
        const isSameConversation =
          (message.sender._id === friendId || message.sender === friendId) ||
          (message.receiver._id === friendId || message.receiver === friendId);

        if (isSameConversation) {
          setMessages((prev) => {
            const exists = prev.some((m) => m._id === message._id);
            if (exists) return prev;
            return [...prev, message];
          });
        }
      });

      socket.on("userTyping", ({ userId: typingUserId }) => {
        if (typingUserId === friendId) setIsTyping(true);
      });

      socket.on("userStopTyping", ({ userId: typingUserId }) => {
        if (typingUserId === friendId) setIsTyping(false);
      });
    } catch {}
  };

  const markAsRead = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      await axios.put(`${API}/messages/read/${friendId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {}
  };

  const handleSend = () => {
    if (!text.trim() || !socketRef.current || !currentUserId) return;

    socketRef.current.emit("sendMessage", {
      senderId: currentUserId,
      receiverId: friendId,
      text: text.trim(),
    });

    socketRef.current.emit("stopTyping", {
      senderId: currentUserId,
      receiverId: friendId,
    });

    setText("");
  };

  const handleTyping = (value) => {
    setText(value);
    if (!socketRef.current || !currentUserId) return;

    socketRef.current.emit("typing", {
      senderId: currentUserId,
      receiverId: friendId,
    });

    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socketRef.current.emit("stopTyping", {
        senderId: currentUserId,
        receiverId: friendId,
      });
    }, 2000);
  };

  const renderMessage = ({ item }) => {
    const senderId = item.sender._id || item.sender;
    const isMe = senderId === currentUserId;

    return (
      <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}>
        <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.theirMessageText]}>
          {item.text}
        </Text>
        <Text style={[styles.messageTime, isMe ? styles.myMessageTime : styles.theirMessageTime]}>
          {new Date(item.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>{"\u2190"}</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {friendName?.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.headerName}>{friendName}</Text>
            {isTyping && <Text style={styles.typingText}>typing...</Text>}
          </View>
        </View>
      </Animated.View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item._id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
        onLayout={() =>
          flatListRef.current?.scrollToEnd({ animated: false })
        }
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#555577"
          value={text}
          onChangeText={handleTyping}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim()}
        >
          <Text style={styles.sendText}>{"\u27A4"}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f1a",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: "#1a1a2e",
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a4a",
  },
  backBtn: {
    fontSize: 24,
    color: "#6C63FF",
    marginRight: 16,
  },
  headerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  headerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  headerAvatarText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  headerName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  typingText: {
    fontSize: 13,
    color: "#1DB954",
    fontStyle: "italic",
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  messageBubble: {
    maxWidth: "78%",
    padding: 14,
    borderRadius: 18,
    marginBottom: 10,
  },
  myMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#6C63FF",
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#1a1a2e",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  myMessageText: {
    color: "#fff",
  },
  theirMessageText: {
    color: "#e0e0f0",
  },
  messageTime: {
    fontSize: 11,
    marginTop: 6,
  },
  myMessageTime: {
    color: "rgba(255,255,255,0.6)",
    textAlign: "right",
  },
  theirMessageTime: {
    color: "#555577",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    paddingBottom: Platform.OS === "ios" ? 30 : 12,
    backgroundColor: "#1a1a2e",
    borderTopWidth: 1,
    borderTopColor: "#2a2a4a",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: "#12122a",
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 16,
    color: "#fff",
    borderWidth: 1,
    borderColor: "#2a2a4a",
    maxHeight: 100,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6C63FF",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  sendBtnDisabled: {
    backgroundColor: "#2a2a4a",
    shadowOpacity: 0,
    elevation: 0,
  },
  sendText: {
    color: "#fff",
    fontSize: 20,
  },
});
