import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const SOCKET_URL = "http://10.0.2.2:5000";
const API = "http://10.0.2.2:5000/api";

const SocketContext = createContext(null);

export function useSocket() {
  return useContext(SocketContext);
}

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);

  useEffect(() => {
    initSocket();
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const initSocket = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const res = await axios.get(`${API}/auth/autologin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const userId = res.data.user._id;
      setCurrentUserId(userId);

      const socket = io(SOCKET_URL);
      socketRef.current = socket;

      socket.on("connect", () => {
        setConnected(true);
        socket.emit("join", userId);
      });

      // Listen for incoming friend requests
      socket.on("newFriendRequest", (request) => {
        setPendingRequests((prev) => [request, ...prev]);
      });

      // Listen for accepted friend requests
      socket.on("friendRequestAccepted", (request) => {
        setPendingRequests((prev) =>
          prev.filter((r) => r._id !== request._id)
        );
      });

      // Listen for rejected friend requests
      socket.on("friendRequestRejected", ({ requestId }) => {
        setPendingRequests((prev) =>
          prev.filter((r) => r._id !== requestId)
        );
      });

      socket.on("disconnect", () => {
        setConnected(false);
      });

      // Fetch initial pending requests
      const pendingRes = await axios.get(`${API}/friends/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPendingRequests(pendingRes.data);
    } catch {}
  };

  // Reconnect socket (call after login/signup)
  const reconnect = useCallback(async () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    await initSocket();
  }, []);

  // emitGreet - classwork requirement
  const emitGreet = useCallback((name) => {
    if (socketRef.current && connected) {
      socketRef.current.emit("greet", name);
    }
  }, [connected]);

  // Send friend request via socket
  const sendFriendRequest = useCallback((toUserId) => {
    if (socketRef.current && currentUserId) {
      socketRef.current.emit("sendFriendRequest", {
        fromUserId: currentUserId,
        toUserId,
      });
    }
  }, [currentUserId]);

  // Accept friend request via socket
  const acceptFriendRequest = useCallback((requestId) => {
    if (socketRef.current && currentUserId) {
      socketRef.current.emit("acceptFriendRequest", {
        requestId,
        userId: currentUserId,
      });
      setPendingRequests((prev) =>
        prev.filter((r) => r._id !== requestId)
      );
    }
  }, [currentUserId]);

  // Reject friend request via socket
  const rejectFriendRequest = useCallback((requestId) => {
    if (socketRef.current && currentUserId) {
      socketRef.current.emit("rejectFriendRequest", {
        requestId,
        userId: currentUserId,
      });
      setPendingRequests((prev) =>
        prev.filter((r) => r._id !== requestId)
      );
    }
  }, [currentUserId]);

  const value = {
    socket: socketRef.current,
    connected,
    currentUserId,
    pendingRequests,
    setPendingRequests,
    emitGreet,
    sendFriendRequest,
    acceptFriendRequest,
    rejectFriendRequest,
    reconnect,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}
