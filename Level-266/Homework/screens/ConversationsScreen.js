import { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Animated,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

const API = "http://10.0.2.2:5000/api";

export default function ConversationsScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);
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
      fetchConversations();
    }, [])
  );

  const fetchConversations = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const res = await axios.get(`${API}/messages/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConversations(res.data);
    } catch {}
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.convCard}
      onPress={() =>
        navigation.navigate("Chat", {
          friendId: item.friend._id,
          friendName: item.friend.username,
        })
      }
    >
      <View style={styles.convAvatar}>
        <Text style={styles.convAvatarText}>
          {item.friend.username?.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.convInfo}>
        <Text style={styles.convName}>{item.friend.username}</Text>
        <Text style={styles.convLastMsg} numberOfLines={1}>
          {item.lastMessage
            ? item.lastMessage.text
            : "Start a conversation..."}
        </Text>
      </View>
      <View style={styles.convRight}>
        {item.lastMessage && (
          <Text style={styles.convTime}>
            {new Date(item.lastMessage.createdAt).toLocaleDateString()}
          </Text>
        )}
        {item.unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{item.unreadCount}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fadeAnim, flex: 1 }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>{"\u2190"} Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Messages</Text>

        <FlatList
          data={conversations}
          keyExtractor={(item) => item.friend._id}
          renderItem={renderItem}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No conversations yet. Add friends and start chatting!
            </Text>
          }
        />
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
    marginBottom: 24,
  },
  convCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  convAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  convAvatarText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  convInfo: {
    flex: 1,
  },
  convName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#e0e0f0",
    marginBottom: 4,
  },
  convLastMsg: {
    fontSize: 14,
    color: "#8888aa",
  },
  convRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  convTime: {
    fontSize: 12,
    color: "#555577",
  },
  unreadBadge: {
    backgroundColor: "#6C63FF",
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  unreadText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
  },
  emptyText: {
    textAlign: "center",
    color: "#555577",
    fontSize: 15,
    marginTop: 40,
    lineHeight: 22,
  },
});
