import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Animated,
} from "react-native";
import axios from "axios";

const API = "http://10.0.2.2:5000/api";

export default function SearchScreen({ navigation }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSearch = async (text) => {
    setQuery(text);
    if (!text.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    try {
      const res = await axios.get(`${API}/users/search?q=${text}`);
      setResults(res.data);
      setSearched(true);
    } catch {}
  };

  const renderUser = ({ item, index }) => (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [
          {
            translateX: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-30, 0],
            }),
          },
        ],
      }}
    >
      <TouchableOpacity
        style={styles.userCard}
        onPress={() => navigation.navigate("UserProfile", { userId: item._id })}
      >
        <View style={styles.userAvatar}>
          <Text style={styles.userAvatarText}>
            {item.username?.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.username}>{item.username}</Text>
          <Text style={styles.email}>{item.email}</Text>
        </View>
        <Text style={styles.arrow}>{"\u203A"}</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fadeAnim }}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>{"\u2190"} Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Search Users</Text>

        <TextInput
          style={styles.input}
          placeholder="Search by username..."
          placeholderTextColor="#555577"
          value={query}
          onChangeText={handleSearch}
          autoCapitalize="none"
        />
      </Animated.View>

      <FlatList
        data={results}
        keyExtractor={(item) => item._id}
        renderItem={renderUser}
        ListEmptyComponent={
          searched ? (
            <Text style={styles.emptyText}>No users found</Text>
          ) : null
        }
      />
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
    marginBottom: 20,
    textAlign: "center",
    color: "#fff",
  },
  input: {
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    fontSize: 16,
    color: "#fff",
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a4a",
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#6C63FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  userAvatarText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 17,
    fontWeight: "700",
    color: "#e0e0f0",
  },
  email: {
    fontSize: 14,
    color: "#8888aa",
    marginTop: 3,
  },
  arrow: {
    fontSize: 28,
    color: "#555577",
  },
  emptyText: {
    textAlign: "center",
    color: "#555577",
    fontSize: 15,
    marginTop: 30,
  },
});
