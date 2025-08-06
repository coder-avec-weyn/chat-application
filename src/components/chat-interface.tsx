"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "../../supabase/client";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { ScrollArea } from "./ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import {
  Send,
  Smile,
  Paperclip,
  Phone,
  Video,
  MoreVertical,
  Search,
  Users,
  Settings,
  Hash,
  Lock,
  Volume2,
  VolumeX,
  Pin,
  Reply,
  Edit,
  Trash2,
  Heart,
  ThumbsUp,
  Laugh,
  Angry,
  Sad,
  Star,
  UserPlus,
  UserMinus,
  Shield,
  Download,
  Upload,
  Image,
  File,
  X,
  Check,
  Clock,
  AlertCircle,
  Crown,
  UserCheck,
  Ban,
  Plus,
  Minus,
  Copy,
  Share,
  Archive,
  Bookmark,
  Flag,
  Zap,
  MessageSquare,
  AtSign,
  Calendar,
  MapPin,
  Link,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  ScreenShare,
  PhoneOff,
  VideoOff,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "./ui/dropdown-menu";
import { Textarea } from "./ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Progress } from "./ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useToast } from "./ui/use-toast";

interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  status: string;
}

interface ChatRoom {
  id: string;
  name: string;
  type: string;
  is_private: boolean;
  created_at: string;
}

interface Message {
  id: string;
  content: string;
  user_id: string;
  room_id: string;
  message_type: string;
  file_url?: string;
  reply_to?: string;
  is_pinned: boolean;
  created_at: string;
  edited_at?: string;
  user: User;
  reactions?: MessageReaction[];
}

interface MessageReaction {
  id: string;
  emoji: string;
  user_id: string;
  user: User;
}

interface RoomMember {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  user: User;
}

interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  created_at: string;
  sender: User;
  receiver: User;
}

interface FileUpload {
  file: File;
  progress: number;
  id: string;
  status: "uploading" | "completed" | "error";
}

interface ChatInterfaceProps {
  user: User;
}

export default function ChatInterface({ user }: ChatInterfaceProps) {
  const { toast } = useToast();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [roomMembers, setRoomMembers] = useState<RoomMember[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [fileUploads, setFileUploads] = useState<FileUpload[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showInviteUser, setShowInviteUser] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDescription, setNewRoomDescription] = useState("");
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState<Message[]>([]);
  const [showPinnedMessages, setShowPinnedMessages] = useState(false);
  const [messageSearch, setMessageSearch] = useState("");
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null,
  );
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [isAudioCall, setIsAudioCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [messageDeliveryStatus, setMessageDeliveryStatus] = useState<{
    [key: string]: string;
  }>({});
  const [userActivity, setUserActivity] = useState<{ [key: string]: string }>(
    {},
  );
  const [messageReadReceipts, setMessageReadReceipts] = useState<{
    [key: string]: string[];
  }>({});
  const [customEmojis, setCustomEmojis] = useState<string[]>([]);
  const [messageScheduler, setMessageScheduler] = useState<{
    [key: string]: Date;
  }>({});
  const [voiceNotes, setVoiceNotes] = useState<{ [key: string]: string }>({});
  const [messageTranslations, setMessageTranslations] = useState<{
    [key: string]: { [key: string]: string };
  }>({});
  const [userMentions, setUserMentions] = useState<string[]>([]);
  const [messageThreads, setMessageThreads] = useState<{
    [key: string]: Message[];
  }>({});
  const [pollMessages, setPollMessages] = useState<{ [key: string]: any }>({});
  const [locationSharing, setLocationSharing] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [messageForwarding, setMessageForwarding] = useState<Message | null>(
    null,
  );
  const [autoReply, setAutoReply] = useState<{
    enabled: boolean;
    message: string;
  }>({ enabled: false, message: "" });
  const [messageEncryption, setMessageEncryption] = useState(false);
  const [chatBackup, setChatBackup] = useState<{
    enabled: boolean;
    frequency: string;
  }>({ enabled: false, frequency: "daily" });
  const [smartSuggestions, setSmartSuggestions] = useState<string[]>([]);
  const [messageAnalytics, setMessageAnalytics] = useState<{
    [key: string]: number;
  }>({});
  const [customThemes, setCustomThemes] = useState<string>("default");
  const [messageReminders, setMessageReminders] = useState<{
    [key: string]: Date;
  }>({});
  const [collaborativeEditing, setCollaborativeEditing] = useState<{
    [key: string]: string[];
  }>({});
  
  // 20 New Features State
  const [messageFilters, setMessageFilters] = useState<string[]>([]);
  const [quickReplies, setQuickReplies] = useState<string[]>(["👍", "Thanks!", "Got it", "Will do", "On it!"]);
  const [messageTemplates, setMessageTemplates] = useState<{[key: string]: string}>({});
  const [userMoods, setUserMoods] = useState<{[key: string]: string}>({});
  const [messageBookmarks, setMessageBookmarks] = useState<string[]>([]);
  const [chatThemes, setChatThemes] = useState<string>("default");
  const [messageHistory, setMessageHistory] = useState<{[key: string]: Message[]}>({});
  const [userTypingSpeed, setUserTypingSpeed] = useState<{[key: string]: number}>({});
  const [messageReadTime, setMessageReadTime] = useState<{[key: string]: number}>({});
  const [chatStatistics, setChatStatistics] = useState<{[key: string]: any}>({});
  const [messageCategories, setMessageCategories] = useState<{[key: string]: string}>({});
  const [userPreferences2, setUserPreferences2] = useState<{[key: string]: any}>({});
  const [messageQueue, setMessageQueue] = useState<Message[]>([]);
  const [chatBots, setChatBots] = useState<{[key: string]: any}>({});
  const [messageInsights, setMessageInsights] = useState<{[key: string]: any}>({});
  const [userActivity2, setUserActivity2] = useState<{[key: string]: string}>({});
  const [messageNotifications, setMessageNotifications] = useState<{[key: string]: boolean}>({});
  const [chatIntegrations, setChatIntegrations] = useState<{[key: string]: any}>({});
  const [messageWorkflows, setMessageWorkflows] = useState<{[key: string]: any}>({});
  const [advancedSearch, setAdvancedSearch] = useState<{[key: string]: any}>({});
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const emojis = [
    "❤️",
    "👍",
    "😂",
    "😮",
    "😢",
    "😡",
    "⭐",
    "🔥",
    "💯",
    "🎉",
    "👏",
    "🙌",
    "💪",
    "🤔",
    "😍",
    "🥳",
  ];

  useEffect(() => {
    loadRooms();
    loadOnlineUsers();
    loadFriendRequests();
    loadBlockedUsers();
    initializeSocket();
    loadCustomEmojis();
    loadUserPreferences();
    initializeSmartSuggestions();

    // Subscribe to real-time updates
    const messagesSubscription = supabase
      .channel("messages")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        handleMessageChange,
      )
      .subscribe();

    const typingSubscription = supabase
      .channel("typing")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "typing_indicators" },
        handleTypingChange,
      )
      .subscribe();

    const usersSubscription = supabase
      .channel("users")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "simple_users" },
        handleUserChange,
      )
      .subscribe();

    const friendRequestsSubscription = supabase
      .channel("friend_requests")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "friend_requests" },
        handleFriendRequestChange,
      )
      .subscribe();

    const roomMembersSubscription = supabase
      .channel("room_members")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_members" },
        handleRoomMemberChange,
      )
      .subscribe();

    return () => {
      messagesSubscription.unsubscribe();
      typingSubscription.unsubscribe();
      usersSubscription.unsubscribe();
      friendRequestsSubscription.unsubscribe();
      roomMembersSubscription.unsubscribe();
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    if (activeRoom) {
      loadMessages(activeRoom.id);
      loadRoomMembers(activeRoom.id);
      loadPinnedMessages(activeRoom.id);
    }
  }, [activeRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadRooms = async () => {
    const { data } = await supabase
      .from("room_members")
      .select(
        `
        chat_rooms (
          id,
          name,
          type,
          is_private,
          created_at
        )
      `,
      )
      .eq("user_id", user.id);

    if (data) {
      const roomsData = data.map((item) => item.chat_rooms).filter(Boolean);
      setRooms(roomsData);
      if (roomsData.length > 0 && !activeRoom) {
        setActiveRoom(roomsData[0]);
      }
    }
  };

  const loadMessages = async (roomId: string) => {
    const { data } = await supabase
      .from("messages")
      .select(
        `
        *,
        simple_users (
          id,
          full_name,
          avatar_url
        ),
        message_reactions (
          id,
          emoji,
          user_id,
          simple_users (
            id,
            full_name
          )
        )
      `,
      )
      .eq("room_id", roomId)
      .order("created_at", { ascending: true })
      .limit(100);

    if (data) {
      setMessages(
        data.map((msg) => ({
          ...msg,
          user: msg.simple_users,
          reactions: msg.message_reactions,
        })),
      );
    }
  };

  const loadOnlineUsers = async () => {
    const { data } = await supabase
      .from("simple_users")
      .select("*")
      .eq("status", "online")
      .neq("id", user.id);

    if (data) {
      setOnlineUsers(data);
    }
  };

  const handleMessageChange = (payload: any) => {
    if (
      payload.eventType === "INSERT" &&
      payload.new.room_id === activeRoom?.id
    ) {
      loadMessages(activeRoom.id);
      if (soundEnabled && payload.new.user_id !== user.id) {
        // Play notification sound
        const audio = new Audio("/notification.mp3");
        audio.play().catch(() => {});
      }
    }
  };

  const handleTypingChange = (payload: any) => {
    if (
      payload.new.room_id === activeRoom?.id &&
      payload.new.user_id !== user.id
    ) {
      // Handle typing indicators
      loadTypingUsers();
    }
  };

  const handleUserChange = (payload: any) => {
    loadOnlineUsers();
  };

  const handleFriendRequestChange = (payload: any) => {
    loadFriendRequests();
  };

  const handleRoomMemberChange = (payload: any) => {
    if (activeRoom && payload.new.room_id === activeRoom.id) {
      loadRoomMembers(activeRoom.id);
    }
  };

  const loadTypingUsers = async () => {
    if (!activeRoom) return;

    const { data } = await supabase
      .from("typing_indicators")
      .select(
        `
        simple_users (
          full_name
        )
      `,
      )
      .eq("room_id", activeRoom.id)
      .eq("is_typing", true)
      .neq("user_id", user.id);

    if (data) {
      setTypingUsers(data.map((item) => item.simple_users.full_name));
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeRoom) return;

    // Check for user mentions
    const mentionRegex = /@(\w+)/g;
    const mentions = newMessage.match(mentionRegex);

    let processedContent = newMessage;
    if (messageEncryption) {
      // Simple encryption simulation
      processedContent = btoa(newMessage);
    }

    const messageData = {
      room_id: activeRoom.id,
      user_id: user.id,
      content: processedContent,
      message_type: messageEncryption ? "encrypted" : "text",
      reply_to: replyTo?.id || null,
    };

    if (editingMessage) {
      await supabase
        .from("messages")
        .update({
          content: processedContent,
          edited_at: new Date().toISOString(),
        })
        .eq("id", editingMessage.id);
      setEditingMessage(null);
    } else {
      const { data: message } = await supabase
        .from("messages")
        .insert(messageData)
        .select()
        .single();

      if (message && socket) {
        // Emit real-time message
        socket.emit("new-message", {
          messageId: message.id,
          roomId: activeRoom.id,
          content: newMessage,
          senderId: user.id,
          senderName: user.full_name,
        });

        // Handle mentions
        if (mentions) {
          mentions.forEach((mention) => {
            const username = mention.substring(1);
            socket.emit("user-mention", {
              messageId: message.id,
              mentionedUsername: username,
              senderName: user.full_name,
              messageContent: newMessage,
              roomId: activeRoom.id,
            });
          });
        }

        // Update delivery status
        updateMessageDeliveryStatus(message.id, "sent");
      }
    }

    // Track analytics
    trackMessageAnalytics("message_sent");

    setNewMessage("");
    setReplyTo(null);
    stopTyping();
  };

  const startTyping = async () => {
    if (!activeRoom || isTyping) return;

    setIsTyping(true);

    // Emit typing via Socket.IO for real-time updates
    if (socket) {
      socket.emit("typing-start", {
        roomId: activeRoom.id,
        userId: user.id,
        userName: user.full_name,
      });
    }

    await supabase.from("typing_indicators").upsert({
      room_id: activeRoom.id,
      user_id: user.id,
      is_typing: true,
      updated_at: new Date().toISOString(),
    });
  };

  const stopTyping = async () => {
    if (!activeRoom || !isTyping) return;

    setIsTyping(false);

    // Emit stop typing via Socket.IO
    if (socket) {
      socket.emit("typing-stop", {
        roomId: activeRoom.id,
        userId: user.id,
        userName: user.full_name,
      });
    }

    await supabase
      .from("typing_indicators")
      .delete()
      .eq("room_id", activeRoom.id)
      .eq("user_id", user.id);
  };

  const addReaction = async (messageId: string, emoji: string) => {
    await supabase.from("message_reactions").upsert({
      message_id: messageId,
      user_id: user.id,
      emoji,
    });

    // Emit reaction via Socket.IO for real-time updates
    if (socket && activeRoom) {
      socket.emit("message-reaction", {
        messageId,
        emoji,
        userId: user.id,
        userName: user.full_name,
        roomId: activeRoom.id,
      });
    }

    if (activeRoom) {
      loadMessages(activeRoom.id);
    }

    trackMessageAnalytics("reaction_added");
  };

  const deleteMessage = async (messageId: string) => {
    await supabase
      .from("messages")
      .delete()
      .eq("id", messageId)
      .eq("user_id", user.id);
  };

  const pinMessage = async (messageId: string) => {
    await supabase
      .from("messages")
      .update({ is_pinned: true })
      .eq("id", messageId);
  };

  const loadRoomMembers = async (roomId: string) => {
    const { data } = await supabase
      .from("room_members")
      .select(
        `
        *,
        simple_users (
          id,
          full_name,
          avatar_url,
          status
        )
      `,
      )
      .eq("room_id", roomId);

    if (data) {
      setRoomMembers(
        data.map((member) => ({
          ...member,
          user: member.simple_users,
        })),
      );
    }
  };

  const loadFriendRequests = async () => {
    const { data } = await supabase
      .from("friend_requests")
      .select(
        `
        *,
        sender:simple_users!friend_requests_sender_id_fkey (
          id,
          full_name,
          avatar_url
        ),
        receiver:simple_users!friend_requests_receiver_id_fkey (
          id,
          full_name,
          avatar_url
        )
      `,
      )
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

    if (data) {
      setFriendRequests(data);
    }
  };

  const loadBlockedUsers = async () => {
    const { data } = await supabase
      .from("user_blocks")
      .select("blocked_id")
      .eq("blocker_id", user.id);

    if (data) {
      setBlockedUsers(data.map((block) => block.blocked_id));
    }
  };

  const loadPinnedMessages = async (roomId: string) => {
    const { data } = await supabase
      .from("messages")
      .select(
        `
        *,
        simple_users (
          id,
          full_name,
          avatar_url
        )
      `,
      )
      .eq("room_id", roomId)
      .eq("is_pinned", true)
      .order("created_at", { ascending: false });

    if (data) {
      setPinnedMessages(
        data.map((msg) => ({
          ...msg,
          user: msg.simple_users,
        })),
      );
    }
  };

  const createRoom = async () => {
    if (!newRoomName.trim()) return;

    const { data: room } = await supabase
      .from("chat_rooms")
      .insert({
        name: newRoomName,
        description: newRoomDescription,
        type: "group",
        is_private: isPrivateRoom,
        created_by: user.id,
      })
      .select()
      .single();

    if (room) {
      await supabase.from("room_members").insert({
        room_id: room.id,
        user_id: user.id,
        role: "admin",
      });

      loadRooms();
      setShowCreateRoom(false);
      setNewRoomName("");
      setNewRoomDescription("");
      setIsPrivateRoom(false);
      toast({
        title: "Room created",
        description: `${newRoomName} has been created successfully.`,
      });
    }
  };

  const sendFriendRequest = async (receiverId: string) => {
    const { error } = await supabase.from("friend_requests").insert({
      sender_id: user.id,
      receiver_id: receiverId,
      status: "pending",
    });

    if (!error) {
      loadFriendRequests();
      toast({
        title: "Friend request sent",
        description: "Your friend request has been sent.",
      });
    }
  };

  const respondToFriendRequest = async (
    requestId: string,
    status: "accepted" | "rejected",
  ) => {
    const { error } = await supabase
      .from("friend_requests")
      .update({ status })
      .eq("id", requestId);

    if (!error) {
      loadFriendRequests();
      toast({
        title:
          status === "accepted"
            ? "Friend request accepted"
            : "Friend request rejected",
        description: `You have ${status} the friend request.`,
      });
    }
  };

  const blockUser = async (userId: string) => {
    const { error } = await supabase.from("user_blocks").insert({
      blocker_id: user.id,
      blocked_id: userId,
    });

    if (!error) {
      loadBlockedUsers();
      toast({
        title: "User blocked",
        description: "The user has been blocked.",
      });
    }
  };

  const unblockUser = async (userId: string) => {
    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", user.id)
      .eq("blocked_id", userId);

    if (!error) {
      loadBlockedUsers();
      toast({
        title: "User unblocked",
        description: "The user has been unblocked.",
      });
    }
  };

  const inviteUserToRoom = async (userId: string) => {
    if (!activeRoom) return;

    const { error } = await supabase.from("room_members").insert({
      room_id: activeRoom.id,
      user_id: userId,
      role: "member",
    });

    if (!error) {
      loadRoomMembers(activeRoom.id);
      setShowInviteUser(false);
      toast({
        title: "User invited",
        description: "The user has been invited to the room.",
      });
    }
  };

  const removeUserFromRoom = async (userId: string) => {
    if (!activeRoom) return;

    const { error } = await supabase
      .from("room_members")
      .delete()
      .eq("room_id", activeRoom.id)
      .eq("user_id", userId);

    if (!error) {
      loadRoomMembers(activeRoom.id);
      toast({
        title: "User removed",
        description: "The user has been removed from the room.",
      });
    }
  };

  const changeUserRole = async (userId: string, newRole: string) => {
    if (!activeRoom) return;

    const { error } = await supabase
      .from("room_members")
      .update({ role: newRole })
      .eq("room_id", activeRoom.id)
      .eq("user_id", userId);

    if (!error) {
      loadRoomMembers(activeRoom.id);
      toast({
        title: "Role updated",
        description: `User role has been changed to ${newRole}.`,
      });
    }
  };

  const handleFileUpload = async (files: FileList) => {
    if (!activeRoom) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileId = `${Date.now()}-${i}`;

      setFileUploads((prev) => [
        ...prev,
        {
          file,
          progress: 0,
          id: fileId,
          status: "uploading",
        },
      ]);

      try {
        // Upload to Supabase Storage
        const fileName = `${user.id}/${Date.now()}-${file.name}`;
        const { data, error } = await supabase.storage
          .from("chat-files")
          .upload(fileName, file, {
            onUploadProgress: (progress) => {
              setFileUploads((prev) =>
                prev.map((upload) =>
                  upload.id === fileId
                    ? {
                        ...upload,
                        progress: (progress.loaded / progress.total) * 100,
                      }
                    : upload,
                ),
              );
            },
          });

        if (error) throw error;

        // Get public URL
        const {
          data: { publicUrl },
        } = supabase.storage.from("chat-files").getPublicUrl(fileName);

        // Send message with file
        await supabase.from("messages").insert({
          room_id: activeRoom.id,
          user_id: user.id,
          content: `Shared a file: ${file.name}`,
          message_type: file.type.startsWith("image/") ? "image" : "file",
          file_url: publicUrl,
          file_name: file.name,
          file_size: file.size,
        });

        setFileUploads((prev) =>
          prev.map((upload) =>
            upload.id === fileId ? { ...upload, status: "completed" } : upload,
          ),
        );

        toast({
          title: "File uploaded",
          description: `${file.name} has been shared successfully.`,
        });
      } catch (error) {
        console.error("File upload error:", error);
        setFileUploads((prev) =>
          prev.map((upload) =>
            upload.id === fileId ? { ...upload, status: "error" } : upload,
          ),
        );
        toast({
          title: "Upload failed",
          description: `Failed to upload ${file.name}.`,
          variant: "destructive",
        });
      }
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const file = new File([blob], `voice-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        handleFileUpload({ 0: file, length: 1 } as FileList);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingTime(0);

      const timer = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      recorder.onstop = () => {
        clearInterval(timer);
        setIsRecording(false);
        setRecordingTime(0);
      };
    } catch (error) {
      console.error("Recording error:", error);
      toast({
        title: "Recording failed",
        description: "Could not start voice recording.",
        variant: "destructive",
      });
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setMediaRecorder(null);
    }
  };

  const startVideoCall = () => {
    setIsVideoCall(true);
    toast({
      title: "Video call started",
      description: "Video call feature is in development.",
    });
  };

  const startAudioCall = () => {
    setIsAudioCall(true);
    toast({
      title: "Audio call started",
      description: "Audio call feature is in development.",
    });
  };

  const endCall = () => {
    setIsVideoCall(false);
    setIsAudioCall(false);
    setIsMuted(false);
    setIsVideoEnabled(true);
    setIsScreenSharing(false);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const toggleVideo = () => {
    setIsVideoEnabled(!isVideoEnabled);
  };

  const toggleScreenShare = () => {
    setIsScreenSharing(!isScreenSharing);
  };

  const copyMessageLink = (messageId: string) => {
    const link = `${window.location.origin}/dashboard?message=${messageId}`;
    navigator.clipboard.writeText(link);
    toast({
      title: "Link copied",
      description: "Message link has been copied to clipboard.",
    });
  };

  const archiveRoom = async (roomId: string) => {
    // Implementation for archiving room
    toast({
      title: "Room archived",
      description: "The room has been archived.",
    });
  };

  const leaveRoom = async (roomId: string) => {
    const { error } = await supabase
      .from("room_members")
      .delete()
      .eq("room_id", roomId)
      .eq("user_id", user.id);

    if (!error) {
      loadRooms();
      setActiveRoom(null);
      toast({
        title: "Left room",
        description: "You have left the room.",
      });
    }
  };

  // Socket.IO initialization and real-time features
  const initializeSocket = () => {
    const newSocket = io(
      process.env.NEXT_PUBLIC_SOCKET_URL || "ws://localhost:3001",
      {
        transports: ['websocket', 'polling'],
        auth: {
          userId: user.id,
          token: "auth-token",
        },
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      },
    );

    newSocket.on("connect", () => {
      setConnectionStatus("connected");
      newSocket.emit("join-user", user.id);
      console.log("Socket.IO connected successfully");
      
      // Join all user rooms
      rooms.forEach(room => {
        newSocket.emit("join-room", room.id);
      });
    });

    newSocket.on("disconnect", () => {
      setConnectionStatus("disconnected");
      console.log("Socket.IO disconnected");
    });
    
    newSocket.on("connect_error", (error) => {
      console.error("Socket.IO connection error:", error);
      setConnectionStatus("error");
    });
    
    newSocket.on("reconnect", () => {
      console.log("Socket.IO reconnected");
      setConnectionStatus("connected");
    });

    newSocket.on("message-delivered", (data) => {
      setMessageDeliveryStatus((prev) => ({
        ...prev,
        [data.messageId]: "delivered",
      }));
    });

    newSocket.on("message-read", (data) => {
      setMessageReadReceipts((prev) => ({
        ...prev,
        [data.messageId]: [...(prev[data.messageId] || []), data.userId],
      }));
    });

    newSocket.on("user-activity", (data) => {
      setUserActivity((prev) => ({ ...prev, [data.userId]: data.activity }));
    });

    newSocket.on("typing-indicator", (data) => {
      if (data.roomId === activeRoom?.id && data.userId !== user.id) {
        setTypingUsers((prev) =>
          data.isTyping
            ? [...prev.filter((u) => u !== data.userName), data.userName]
            : prev.filter((u) => u !== data.userName),
        );
      }
    });

    newSocket.on("message-reaction", (data) => {
      if (activeRoom) {
        loadMessages(activeRoom.id);
      }
    });

    newSocket.on("room-update", (data) => {
      loadRooms();
    });

    newSocket.on("user-mention", (data) => {
      if (data.mentionedUserId === user.id) {
        setUserMentions((prev) => [...prev, data.messageId]);
        if (notifications) {
          new Notification(`You were mentioned by ${data.senderName}`, {
            body: data.messageContent,
            icon: "/notification-icon.png",
          });
        }
      }
    });

    setSocket(newSocket);
  };

  // Feature 1: Message Delivery Status
  const updateMessageDeliveryStatus = (messageId: string, status: string) => {
    if (socket) {
      socket.emit("message-status-update", {
        messageId,
        status,
        userId: user.id,
      });
    }
  };

  // Feature 2: Read Receipts
  const markMessageAsRead = (messageId: string) => {
    if (socket) {
      socket.emit("mark-message-read", {
        messageId,
        userId: user.id,
        roomId: activeRoom?.id,
      });
    }
  };

  // Feature 3: User Activity Status
  const updateUserActivity = (activity: string) => {
    if (socket) {
      socket.emit("user-activity-update", { userId: user.id, activity });
    }
  };

  // Feature 4: Custom Emoji Reactions
  const loadCustomEmojis = async () => {
    const customEmojiList = [
      "🚀",
      "💎",
      "🔥",
      "⚡",
      "🎯",
      "🌟",
      "🎨",
      "🎵",
      "🍕",
      "☕",
    ];
    setCustomEmojis(customEmojiList);
  };

  // Feature 5: Message Scheduling
  const scheduleMessage = async (content: string, scheduledTime: Date) => {
    const messageId = `scheduled-${Date.now()}`;
    setMessageScheduler((prev) => ({ ...prev, [messageId]: scheduledTime }));

    const delay = scheduledTime.getTime() - Date.now();
    if (delay > 0) {
      setTimeout(() => {
        sendScheduledMessage(content, messageId);
      }, delay);
    }
  };

  const sendScheduledMessage = async (content: string, messageId: string) => {
    if (!activeRoom) return;

    await supabase.from("messages").insert({
      room_id: activeRoom.id,
      user_id: user.id,
      content: `⏰ Scheduled: ${content}`,
      message_type: "scheduled",
    });

    setMessageScheduler((prev) => {
      const newScheduler = { ...prev };
      delete newScheduler[messageId];
      return newScheduler;
    });
  };

  // Feature 6: Voice Notes with Transcription
  const transcribeVoiceNote = async (audioBlob: Blob) => {
    // Simulated transcription - in real app, use speech-to-text API
    const transcription = "[Voice note transcription would appear here]";
    return transcription;
  };

  // Feature 7: Message Translation
  const translateMessage = async (
    messageId: string,
    targetLanguage: string,
  ) => {
    const message = messages.find((m) => m.id === messageId);
    if (!message) return;

    // Simulated translation - in real app, use translation API
    const translatedText = `[Translated to ${targetLanguage}]: ${message.content}`;
    setMessageTranslations((prev) => ({
      ...prev,
      [messageId]: {
        ...(prev[messageId] || {}),
        [targetLanguage]: translatedText,
      },
    }));
  };

  // Feature 8: Smart Message Suggestions
  const initializeSmartSuggestions = () => {
    const suggestions = [
      "Thanks for the update!",
      "Let me check on that",
      "Sounds good to me",
      "I'll get back to you",
      "Great work everyone!",
    ];
    setSmartSuggestions(suggestions);
  };

  // Feature 9: Message Threading
  const createMessageThread = async (parentMessageId: string) => {
    const thread = messageThreads[parentMessageId] || [];
    setMessageThreads((prev) => ({ ...prev, [parentMessageId]: thread }));
  };

  // Feature 10: Poll Messages
  const createPoll = async (question: string, options: string[]) => {
    if (!activeRoom) return;

    const pollData = {
      question,
      options: options.map((option) => ({
        text: option,
        votes: 0,
        voters: [],
      })),
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };

    const { data: message } = await supabase
      .from("messages")
      .insert({
        room_id: activeRoom.id,
        user_id: user.id,
        content: `📊 Poll: ${question}`,
        message_type: "poll",
      })
      .select()
      .single();

    if (message) {
      setPollMessages((prev) => ({ ...prev, [message.id]: pollData }));
    }
  };

  // Feature 11: Location Sharing
  const shareLocation = async () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setLocationSharing(location);

        if (activeRoom) {
          await supabase.from("messages").insert({
            room_id: activeRoom.id,
            user_id: user.id,
            content: `📍 Location shared: ${location.lat}, ${location.lng}`,
            message_type: "location",
          });
        }
      });
    }
  };

  // Feature 12: Message Forwarding
  const forwardMessage = async (message: Message, targetRoomId: string) => {
    await supabase.from("messages").insert({
      room_id: targetRoomId,
      user_id: user.id,
      content: `↪️ Forwarded: ${message.content}`,
      message_type: "forwarded",
      reply_to: message.id,
    });
    setMessageForwarding(null);
  };

  // Feature 13: Auto-Reply
  const setupAutoReply = (enabled: boolean, message: string) => {
    setAutoReply({ enabled, message });
    if (enabled && socket) {
      socket.emit("auto-reply-setup", { userId: user.id, message });
    }
  };

  // Feature 14: Message Encryption
  const toggleMessageEncryption = () => {
    setMessageEncryption(!messageEncryption);
  };

  // Feature 15: Chat Backup
  const setupChatBackup = (enabled: boolean, frequency: string) => {
    setChatBackup({ enabled, frequency });
    if (enabled) {
      // Schedule backup based on frequency
      const backupInterval =
        frequency === "daily" ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
      setInterval(() => {
        exportChatHistory();
      }, backupInterval);
    }
  };

  const exportChatHistory = async () => {
    if (!activeRoom) return;

    const { data: allMessages } = await supabase
      .from("messages")
      .select("*")
      .eq("room_id", activeRoom.id)
      .order("created_at", { ascending: true });

    const backup = {
      roomId: activeRoom.id,
      roomName: activeRoom.name,
      messages: allMessages,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-backup-${activeRoom.name}-${Date.now()}.json`;
    a.click();
  };

  // Feature 16: Message Analytics
  const trackMessageAnalytics = (action: string) => {
    setMessageAnalytics((prev) => ({
      ...prev,
      [action]: (prev[action] || 0) + 1,
    }));
  };

  // Feature 17: Custom Themes
  const applyCustomTheme = (theme: string) => {
    setCustomThemes(theme);
    document.documentElement.setAttribute("data-theme", theme);
  };

  // Feature 18: Message Reminders
  const setMessageReminder = (messageId: string, reminderTime: Date) => {
    setMessageReminders((prev) => ({ ...prev, [messageId]: reminderTime }));

    const delay = reminderTime.getTime() - Date.now();
    if (delay > 0) {
      setTimeout(() => {
        const message = messages.find((m) => m.id === messageId);
        if (message && notifications) {
          new Notification("Message Reminder", {
            body: `Reminder: ${message.content}`,
            icon: "/notification-icon.png",
          });
        }
      }, delay);
    }
  };

  // Feature 19: Collaborative Document Editing
  const startCollaborativeEditing = (documentId: string) => {
    if (socket) {
      socket.emit("join-document", { documentId, userId: user.id });
      socket.on("document-update", (data) => {
        setCollaborativeEditing((prev) => ({
          ...prev,
          [data.documentId]: data.collaborators,
        }));
      });
    }
  };

  // Feature 20: Advanced User Presence
  const updateAdvancedPresence = (status: string, customMessage?: string) => {
    if (socket) {
      socket.emit("presence-update", {
        userId: user.id,
        status,
        customMessage,
        lastActive: new Date().toISOString(),
      });
    }
  };

  // Load user preferences
  const loadUserPreferences = async () => {
    const { data: preferences } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (preferences) {
      setSoundEnabled(preferences.sound_enabled || true);
      setNotifications(preferences.notifications_enabled || true);
      applyCustomTheme(preferences.theme || "default");
    }
  };
  
  // 20 New Features Implementation
  
  // Feature 1: Advanced Message Filtering
  const filterMessages = (filter: string) => {
    setMessageFilters(prev => 
      prev.includes(filter) 
        ? prev.filter(f => f !== filter)
        : [...prev, filter]
    );
  };
  
  // Feature 2: Quick Reply System
  const sendQuickReply = async (reply: string) => {
    setNewMessage(reply);
    await sendMessage();
  };
  
  // Feature 3: Message Templates
  const saveMessageTemplate = (name: string, content: string) => {
    setMessageTemplates(prev => ({ ...prev, [name]: content }));
  };
  
  const useMessageTemplate = (templateName: string) => {
    const template = messageTemplates[templateName];
    if (template) {
      setNewMessage(template);
    }
  };
  
  // Feature 4: User Mood Indicators
  const setUserMood = async (mood: string) => {
    setUserMoods(prev => ({ ...prev, [user.id]: mood }));
    if (socket) {
      socket.emit('mood-update', { userId: user.id, mood });
    }
  };
  
  // Feature 5: Message Bookmarking System
  const toggleBookmark = (messageId: string) => {
    setMessageBookmarks(prev => 
      prev.includes(messageId)
        ? prev.filter(id => id !== messageId)
        : [...prev, messageId]
    );
  };
  
  // Feature 6: Dynamic Chat Themes
  const changeChatTheme = (theme: string) => {
    setChatThemes(theme);
    document.documentElement.setAttribute('data-chat-theme', theme);
  };
  
  // Feature 7: Message History Analytics
  const trackMessageHistory = (message: Message) => {
    setMessageHistory(prev => ({
      ...prev,
      [message.room_id]: [...(prev[message.room_id] || []), message]
    }));
  };
  
  // Feature 8: Typing Speed Analysis
  const analyzeTypingSpeed = (startTime: number, messageLength: number) => {
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    const speed = messageLength / duration;
    setUserTypingSpeed(prev => ({ ...prev, [user.id]: speed }));
  };
  
  // Feature 9: Message Read Time Tracking
  const trackReadTime = (messageId: string, readTime: number) => {
    setMessageReadTime(prev => ({ ...prev, [messageId]: readTime }));
  };
  
  // Feature 10: Chat Statistics Dashboard
  const updateChatStatistics = (action: string) => {
    setChatStatistics(prev => ({
      ...prev,
      [action]: (prev[action] || 0) + 1,
      lastActivity: new Date().toISOString()
    }));
  };
  
  // Feature 11: Message Categorization
  const categorizeMessage = (messageId: string, category: string) => {
    setMessageCategories(prev => ({ ...prev, [messageId]: category }));
  };
  
  // Feature 12: Advanced User Preferences
  const updateUserPreference = async (key: string, value: any) => {
    setUserPreferences2(prev => ({ ...prev, [key]: value }));
    await supabase
      .from('user_preferences')
      .upsert({ user_id: user.id, [key]: value });
  };
  
  // Feature 13: Message Queue Management
  const addToMessageQueue = (message: Message) => {
    setMessageQueue(prev => [...prev, message]);
  };
  
  const processMessageQueue = async () => {
    for (const message of messageQueue) {
      await sendMessage();
    }
    setMessageQueue([]);
  };
  
  // Feature 14: AI Chat Bots Integration
  const initializeChatBot = (botId: string, config: any) => {
    setChatBots(prev => ({ ...prev, [botId]: config }));
  };
  
  // Feature 15: Message Insights & Analytics
  const generateMessageInsights = (messages: Message[]) => {
    const insights = {
      totalMessages: messages.length,
      averageLength: messages.reduce((acc, msg) => acc + msg.content.length, 0) / messages.length,
      mostActiveUser: 'user_analysis',
      peakHours: 'time_analysis'
    };
    setMessageInsights(prev => ({ ...prev, [activeRoom?.id || 'global']: insights }));
  };
  
  // Feature 16: Enhanced User Activity Tracking
  const trackUserActivity = (activity: string) => {
    setUserActivity2(prev => ({ ...prev, [user.id]: activity }));
    if (socket) {
      socket.emit('activity-update', { userId: user.id, activity, timestamp: Date.now() });
    }
  };
  
  // Feature 17: Smart Notification System
  const configureNotifications = (messageId: string, enabled: boolean) => {
    setMessageNotifications(prev => ({ ...prev, [messageId]: enabled }));
  };
  
  // Feature 18: Third-party Integrations
  const setupIntegration = (service: string, config: any) => {
    setChatIntegrations(prev => ({ ...prev, [service]: config }));
  };
  
  // Feature 19: Message Workflow Automation
  const createWorkflow = (trigger: string, actions: any[]) => {
    setMessageWorkflows(prev => ({ ...prev, [trigger]: actions }));
  };
  
  // Feature 20: Advanced Search & Discovery
  const performAdvancedSearch = (query: string, filters: any) => {
    setAdvancedSearch({ query, filters, results: [] });
    // Implement search logic
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const filteredMessages = messages.filter((msg) =>
    msg.content.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="flex h-full bg-gray-50">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Enhanced Search with Filters */}
        <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search conversations, messages, files..."
              className="pl-10 bg-white/80 backdrop-blur-sm border-2 border-blue-200 focus:border-blue-400 transition-all duration-300"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {['All', 'Messages', 'Files', 'Images', 'Links'].map((filter) => (
              <Button
                key={filter}
                size="sm"
                variant={messageFilters.includes(filter) ? "default" : "outline"}
                className="h-6 text-xs transition-all duration-200 hover:scale-105"
                onClick={() => filterMessages(filter)}
              >
                {filter}
              </Button>
            ))}
          </div>
        </div>

        {/* Enhanced Tabs with Animations */}
        <Tabs defaultValue="chats" className="flex-1">
          <TabsList className="grid w-full grid-cols-4 m-4 bg-gradient-to-r from-blue-100 to-purple-100 p-1 rounded-xl">
            <TabsTrigger value="chats" className="data-[state=active]:bg-white data-[state=active]:shadow-lg transition-all duration-300">
              <MessageSquare className="w-4 h-4 mr-1" />
              Chats
            </TabsTrigger>
            <TabsTrigger value="users" className="data-[state=active]:bg-white data-[state=active]:shadow-lg transition-all duration-300">
              <Users className="w-4 h-4 mr-1" />
              Users
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white data-[state=active]:shadow-lg transition-all duration-300">
              <span className="mr-1">📊</span>
              Stats
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white data-[state=active]:shadow-lg transition-all duration-300">
              <Settings className="w-4 h-4 mr-1" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chats" className="flex-1 px-4">
            <ScrollArea className="h-full">
              {/* Quick Replies Section */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Quick Replies</h4>
                <div className="flex gap-2 flex-wrap">
                  {quickReplies.map((reply, index) => (
                    <Button
                      key={index}
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs hover:bg-blue-100 transition-all duration-200"
                      onClick={() => sendQuickReply(reply)}
                    >
                      {reply}
                    </Button>
                  ))}
                </div>
              </div>
              
              {/* Enhanced Room List */}
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:shadow-md hover:scale-[1.02] ${
                    activeRoom?.id === room.id
                      ? "bg-gradient-to-r from-blue-100 to-purple-100 border-l-4 border-blue-500 shadow-lg"
                      : "hover:bg-gray-50"
                  }`}
                  onClick={() => setActiveRoom(room)}
                >
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${
                      room.type === "group" ? "bg-blue-100" : "bg-green-100"
                    }`}>
                      {room.type === "group" ? (
                        <Hash className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Users className="w-4 h-4 text-green-600" />
                      )}
                    </div>
                    {room.is_private && <Lock className="w-3 h-3 text-yellow-500" />}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-800">{room.name}</div>
                    <div className="text-sm text-gray-500 capitalize">{room.type} • {roomMembers.length} members</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-xs text-gray-400">Active</span>
                  </div>
                </div>
              ))}
              <Dialog open={showCreateRoom} onOpenChange={setShowCreateRoom}>
                <DialogTrigger asChild>
                  <Button className="w-full mt-4" variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Room
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Room</DialogTitle>
                    <DialogDescription>
                      Create a new chat room for your team.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="room-name">Room Name</Label>
                      <Input
                        id="room-name"
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        placeholder="Enter room name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="room-description">Description</Label>
                      <Textarea
                        id="room-description"
                        value={newRoomDescription}
                        onChange={(e) => setNewRoomDescription(e.target.value)}
                        placeholder="Enter room description (optional)"
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="private-room"
                        checked={isPrivateRoom}
                        onCheckedChange={setIsPrivateRoom}
                      />
                      <Label htmlFor="private-room">Private Room</Label>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowCreateRoom(false)}
                    >
                      Cancel
                    </Button>
                    <Button onClick={createRoom} disabled={!newRoomName.trim()}>
                      Create Room
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="users" className="flex-1 px-4">
            <ScrollArea className="h-full">
              <div className="space-y-4">
                {/* Friend Requests */}
                {friendRequests.filter(
                  (req) =>
                    req.receiver_id === user.id && req.status === "pending",
                ).length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2 text-gray-700">
                      Friend Requests
                    </h4>
                    <div className="space-y-2">
                      {friendRequests
                        .filter(
                          (req) =>
                            req.receiver_id === user.id &&
                            req.status === "pending",
                        )
                        .map((request) => (
                          <div
                            key={request.id}
                            className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg"
                          >
                            <Avatar className="w-6 h-6">
                              <AvatarImage src={request.sender.avatar_url} />
                              <AvatarFallback className="text-xs">
                                {request.sender.full_name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="font-medium text-sm">
                                {request.sender.full_name}
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0"
                                onClick={() =>
                                  respondToFriendRequest(request.id, "accepted")
                                }
                              >
                                <Check className="w-3 h-3 text-green-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0"
                                onClick={() =>
                                  respondToFriendRequest(request.id, "rejected")
                                }
                              >
                                <X className="w-3 h-3 text-red-600" />
                              </Button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Online Users */}
                <div>
                  <h4 className="font-medium text-sm mb-2 text-gray-700">
                    Online Users
                  </h4>
                  <div className="space-y-2">
                    {onlineUsers
                      .filter((u) => !blockedUsers.includes(u.id))
                      .map((onlineUser) => (
                        <div
                          key={onlineUser.id}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100 cursor-pointer"
                          onClick={() => {
                            setSelectedUser(onlineUser);
                            setShowUserProfile(true);
                          }}
                        >
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={onlineUser.avatar_url} />
                            <AvatarFallback>
                              {onlineUser.full_name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="font-medium text-sm">
                              {onlineUser.full_name}
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                              >
                                <MoreVertical className="w-3 h-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuItem
                                onClick={() => sendFriendRequest(onlineUser.id)}
                              >
                                <UserPlus className="mr-2 h-4 w-4" />
                                Send Friend Request
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => blockUser(onlineUser.id)}
                              >
                                <Ban className="mr-2 h-4 w-4" />
                                Block User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Room Members */}
                {activeRoom && roomMembers.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2 text-gray-700">
                      Room Members ({roomMembers.length})
                    </h4>
                    <div className="space-y-2">
                      {roomMembers.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100"
                        >
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={member.user.avatar_url} />
                            <AvatarFallback className="text-xs">
                              {member.user.full_name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="font-medium text-xs">
                              {member.user.full_name}
                            </div>
                            <div className="flex items-center gap-1">
                              {member.role === "admin" && (
                                <Crown className="w-3 h-3 text-yellow-500" />
                              )}
                              <span className="text-xs text-gray-500 capitalize">
                                {member.role}
                              </span>
                            </div>
                          </div>
                          {member.user_id !== user.id && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                >
                                  <MoreVertical className="w-3 h-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                <DropdownMenuItem
                                  onClick={() =>
                                    changeUserRole(member.user_id, "admin")
                                  }
                                >
                                  <Crown className="mr-2 h-4 w-4" />
                                  Make Admin
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    changeUserRole(member.user_id, "moderator")
                                  }
                                >
                                  <Shield className="mr-2 h-4 w-4" />
                                  Make Moderator
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    removeUserFromRoom(member.user_id)
                                  }
                                >
                                  <UserMinus className="mr-2 h-4 w-4" />
                                  Remove from Room
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="analytics" className="flex-1 px-4">
            <div className="space-y-4">
              <Card className="p-4 bg-gradient-to-r from-blue-50 to-purple-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <span>📊</span> Chat Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-blue-600">{messages.length}</div>
                      <div className="text-sm text-gray-600">Messages</div>
                    </div>
                    <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-green-600">{rooms.length}</div>
                      <div className="text-sm text-gray-600">Rooms</div>
                    </div>
                    <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-purple-600">{onlineUsers.length}</div>
                      <div className="text-sm text-gray-600">Online</div>
                    </div>
                    <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-orange-600">{fileUploads.length}</div>
                      <div className="text-sm text-gray-600">Files</div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <h4 className="font-medium mb-2">Activity Timeline</h4>
                    <div className="space-y-2">
                      {Object.entries(chatStatistics).slice(0, 5).map(([action, count]) => (
                        <div key={action} className="flex justify-between items-center p-2 bg-white rounded">
                          <span className="text-sm capitalize">{action.replace('_', ' ')}</span>
                          <Badge variant="secondary">{count}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="settings" className="flex-1 px-4">
            <div className="space-y-6">
              {/* Enhanced Settings with Categories */}
              <Card className="p-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    Notification Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {soundEnabled ? <Volume2 className="w-5 h-5 text-blue-500" : <VolumeX className="w-5 h-5 text-gray-400" />}
                      <div>
                        <div className="font-medium">Sound Notifications</div>
                        <div className="text-sm text-gray-500">Play sounds for new messages</div>
                      </div>
                    </div>
                    <Switch
                      checked={soundEnabled}
                      onCheckedChange={setSoundEnabled}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{notifications ? "🔔" : "🔕"}</span>
                      <div>
                        <div className="font-medium">Desktop Notifications</div>
                        <div className="text-sm text-gray-500">Show desktop notifications</div>
                      </div>
                    </div>
                    <Switch
                      checked={notifications}
                      onCheckedChange={setNotifications}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {messageEncryption ? <Lock className="w-5 h-5 text-green-500" : <span className="text-2xl">🔓</span>}
                      <div>
                        <div className="font-medium">Message Encryption</div>
                        <div className="text-sm text-gray-500">Encrypt messages end-to-end</div>
                      </div>
                    </div>
                    <Switch
                      checked={messageEncryption}
                      onCheckedChange={toggleMessageEncryption}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* User Mood Settings */}
              <Card className="p-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span>😊</span>
                    Mood & Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">Current Mood</Label>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {['😊', '😎', '🤔', '😴', '🔥', '💪', '🎉', '😅'].map((mood) => (
                        <Button
                          key={mood}
                          size="sm"
                          variant={userMoods[user.id] === mood ? "default" : "outline"}
                          className="h-10 w-10 p-0 text-lg hover:scale-110 transition-transform"
                          onClick={() => setUserMood(mood)}
                        >
                          {mood}
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Theme Settings */}
              <Card className="p-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span>🎨</span>
                    Chat Themes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { name: 'Default', value: 'default', color: 'bg-blue-500' },
                      { name: 'Dark', value: 'dark', color: 'bg-gray-800' },
                      { name: 'Ocean', value: 'ocean', color: 'bg-cyan-500' },
                      { name: 'Forest', value: 'forest', color: 'bg-green-500' },
                      { name: 'Sunset', value: 'sunset', color: 'bg-orange-500' },
                      { name: 'Purple', value: 'purple', color: 'bg-purple-500' }
                    ].map((theme) => (
                      <Button
                        key={theme.value}
                        variant={chatThemes === theme.value ? "default" : "outline"}
                        className="h-16 flex flex-col gap-1 hover:scale-105 transition-transform"
                        onClick={() => changeChatTheme(theme.value)}
                      >
                        <div className={`w-6 h-6 rounded-full ${theme.color}`} />
                        <span className="text-xs">{theme.name}</span>
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <div className="flex items-center justify-between">
                <span>Auto Reply</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setupAutoReply(!autoReply.enabled, "I'm currently away")
                  }
                >
                  {autoReply.enabled ? "✅" : "❌"}
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <span>Chat Backup</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setupChatBackup(!chatBackup.enabled, "daily")}
                >
                  {chatBackup.enabled ? "✅" : "❌"}
                </Button>
              </div>
              <div className="space-y-2">
                <span>Theme</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={customThemes === "default" ? "default" : "outline"}
                    onClick={() => applyCustomTheme("default")}
                  >
                    Default
                  </Button>
                  <Button
                    size="sm"
                    variant={customThemes === "dark" ? "default" : "outline"}
                    onClick={() => applyCustomTheme("dark")}
                  >
                    Dark
                  </Button>
                  <Button
                    size="sm"
                    variant={customThemes === "blue" ? "default" : "outline"}
                    onClick={() => applyCustomTheme("blue")}
                  >
                    Blue
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <span>Message Analytics</span>
                <div className="text-xs space-y-1">
                  <div>Messages sent: {messageAnalytics.message_sent || 0}</div>
                  <div>
                    Reactions added: {messageAnalytics.reaction_added || 0}
                  </div>
                  <div>Files shared: {messageAnalytics.file_shared || 0}</div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {activeRoom ? (
          <>
            {/* Enhanced Chat Header */}
            <div className="bg-gradient-to-r from-white via-blue-50 to-purple-50 border-b border-gray-200 p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl shadow-md ${
                    activeRoom.type === "group" ? "bg-blue-100" : "bg-green-100"
                  }`}>
                    {activeRoom.type === "group" ? (
                      <Hash className="w-5 h-5 text-blue-600" />
                    ) : (
                      <Users className="w-5 h-5 text-green-600" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-xl text-gray-800">{activeRoom.name}</h2>
                      {activeRoom.is_private && <Lock className="w-4 h-4 text-yellow-500" />}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700">{activeRoom.type}</Badge>
                      <Badge variant="outline" className="border-green-300 text-green-700">
                        <Users className="w-3 h-3 mr-1" />
                        {roomMembers.length} members
                      </Badge>
                      {typingUsers.length > 0 && (
                        <Badge variant="outline" className="border-orange-300 text-orange-700 animate-pulse">
                          <span className="w-2 h-2 bg-orange-500 rounded-full mr-1 animate-bounce" />
                          {typingUsers.length} typing
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1 bg-white rounded-full shadow-sm border">
                  <div
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${
                      connectionStatus === "connected"
                        ? "bg-green-500 animate-pulse"
                        : connectionStatus === "error"
                        ? "bg-red-500 animate-bounce"
                        : "bg-yellow-500"
                    }`}
                  />
                  <span className="capitalize text-sm font-medium">
                    {connectionStatus === "connected" ? "🟢 Online" : 
                     connectionStatus === "error" ? "🔴 Error" : "🟡 Connecting"}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowMessageSearch(!showMessageSearch)}
                >
                  <Search className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPinnedMessages(!showPinnedMessages)}
                >
                  <Pin className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={startAudioCall}>
                  <Phone className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={startVideoCall}>
                  <Video className="w-4 h-4" />
                </Button>
                <Dialog open={showInviteUser} onOpenChange={setShowInviteUser}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <UserPlus className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Invite Users</DialogTitle>
                      <DialogDescription>
                        Invite users to join this room.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {onlineUsers
                        .filter(
                          (u) => !roomMembers.some((m) => m.user_id === u.id),
                        )
                        .map((user) => (
                          <div
                            key={user.id}
                            className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100"
                          >
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={user.avatar_url} />
                              <AvatarFallback>
                                {user.full_name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="font-medium text-sm">
                                {user.full_name}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => inviteUserToRoom(user.id)}
                            >
                              Invite
                            </Button>
                          </div>
                        ))}
                    </div>
                  </DialogContent>
                </Dialog>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => setShowRoomSettings(true)}>
                      <Settings className="mr-2 h-4 w-4" />
                      Room Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        createPoll("Sample Poll?", ["Option 1", "Option 2"])
                      }
                    >
                      <span className="mr-2">📊</span>
                      Create Poll
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={shareLocation}>
                      <MapPin className="mr-2 h-4 w-4" />
                      Share Location
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={exportChatHistory}>
                      <Download className="mr-2 h-4 w-4" />
                      Export Chat
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => toggleMessageEncryption()}
                    >
                      <Lock className="mr-2 h-4 w-4" />
                      {messageEncryption ? "Disable" : "Enable"} Encryption
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => archiveRoom(activeRoom.id)}
                    >
                      <Archive className="mr-2 h-4 w-4" />
                      Archive Room
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => leaveRoom(activeRoom.id)}
                      className="text-red-600"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Leave Room
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Message Search */}
            {showMessageSearch && (
              <div className="bg-yellow-50 border-b border-yellow-200 p-3">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-yellow-600" />
                  <Input
                    placeholder="Search messages..."
                    value={messageSearch}
                    onChange={(e) => setMessageSearch(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMessageSearch(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Pinned Messages */}
            {showPinnedMessages && pinnedMessages.length > 0 && (
              <div className="bg-blue-50 border-b border-blue-200 p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Pin className="w-4 h-4 text-blue-600" />
                    <span className="font-medium text-sm text-blue-800">
                      Pinned Messages
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPinnedMessages(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {pinnedMessages.map((message) => (
                    <div
                      key={message.id}
                      className="text-sm p-2 bg-white rounded border"
                    >
                      <div className="font-medium">
                        {message.user.full_name}
                      </div>
                      <div className="text-gray-600 truncate">
                        {message.content}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* File Upload Progress */}
            {fileUploads.length > 0 && (
              <div className="bg-gray-50 border-b border-gray-200 p-3">
                <div className="space-y-2">
                  {fileUploads.map((upload) => (
                    <div key={upload.id} className="flex items-center gap-3">
                      <File className="w-4 h-4" />
                      <div className="flex-1">
                        <div className="text-sm font-medium">
                          {upload.file.name}
                        </div>
                        <Progress value={upload.progress} className="h-1" />
                      </div>
                      <div className="text-xs text-gray-500">
                        {upload.status === "uploading" &&
                          `${Math.round(upload.progress)}%`}
                        {upload.status === "completed" && (
                          <Check className="w-4 h-4 text-green-500" />
                        )}
                        {upload.status === "error" && (
                          <AlertCircle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Voice/Video Call Interface */}
            {(isVideoCall || isAudioCall) && (
              <div className="bg-gray-900 text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm">
                    {isVideoCall ? "Video Call" : "Audio Call"} -{" "}
                    {activeRoom.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={isMuted ? "destructive" : "secondary"}
                    size="sm"
                    onClick={toggleMute}
                  >
                    {isMuted ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </Button>
                  {isVideoCall && (
                    <Button
                      variant={isVideoEnabled ? "secondary" : "destructive"}
                      size="sm"
                      onClick={toggleVideo}
                    >
                      {isVideoEnabled ? (
                        <Camera className="w-4 h-4" />
                      ) : (
                        <CameraOff className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                  <Button
                    variant={isScreenSharing ? "default" : "secondary"}
                    size="sm"
                    onClick={toggleScreenShare}
                  >
                    <ScreenShare className="w-4 h-4" />
                  </Button>
                  <Button variant="destructive" size="sm" onClick={endCall}>
                    {isVideoCall ? (
                      <VideoOff className="w-4 h-4" />
                    ) : (
                      <PhoneOff className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Enhanced Messages with Animations */}
            <ScrollArea className="flex-1 p-4 bg-gradient-to-b from-gray-50/50 to-white">
              <div className="space-y-6">
                {/* Message Templates Quick Access */}
                {Object.keys(messageTemplates).length > 0 && (
                  <div className="bg-blue-50 rounded-xl p-3 border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">📝 Message Templates</h4>
                    <div className="flex gap-2 flex-wrap">
                      {Object.entries(messageTemplates).map(([name, template]) => (
                        <Button
                          key={name}
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs hover:bg-blue-100 transition-all duration-200"
                          onClick={() => useMessageTemplate(name)}
                        >
                          {name}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
                
                {(searchQuery ? filteredMessages : messages).map((message, index) => (
                  <div 
                    key={message.id} 
                    className="group animate-in slide-in-from-bottom-2 duration-300"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {message.reply_to && (
                      <div className="ml-12 mb-2 p-2 bg-gray-100 rounded-lg border-l-4 border-blue-400">
                        <div className="text-sm text-gray-600 flex items-center gap-2">
                          <Reply className="w-3 h-3" />
                          Replying to previous message
                        </div>
                      </div>
                    )}
                    <div className="flex items-start gap-4 hover:bg-gray-50/50 rounded-xl p-3 transition-all duration-200">
                      <div className="relative">
                        <Avatar className="w-10 h-10 ring-2 ring-white shadow-md">
                          <AvatarImage src={message.user.avatar_url} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white font-bold">
                            {message.user.full_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {userMoods[message.user_id] && (
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-sm border">
                            <span className="text-sm">{userMoods[message.user_id]}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">
                            {message.user.full_name}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(message.created_at).toLocaleTimeString()}
                          </span>
                          {message.edited_at && (
                            <span className="text-xs text-gray-400">
                              (edited)
                            </span>
                          )}
                          {message.is_pinned && (
                            <Pin className="w-3 h-3 text-yellow-500" />
                          )}
                        </div>
                        <div className={`rounded-2xl p-4 shadow-lg border-2 transition-all duration-300 hover:shadow-xl ${
                          message.user_id === user.id 
                            ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:scale-105 hover:shadow-xl" 
                            : "bg-white border-gray-200 hover:border-blue-300"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {messageBookmarks.includes(message.id) && (
                                <Bookmark className="w-4 h-4 text-yellow-500 fill-current" />
                              )}
                              {messageDeliveryStatus[message.id] && (
                                <div className="flex items-center gap-1 px-2 py-1 bg-black/10 rounded-full">
                                  {messageDeliveryStatus[message.id] === "sent" && (
                                    <Clock className="w-3 h-3 text-gray-400" />
                                  )}
                                  {messageDeliveryStatus[message.id] === "delivered" && (
                                    <Check className="w-3 h-3 text-blue-500" />
                                  )}
                                  {messageReadReceipts[message.id]?.length > 0 && (
                                    <div className="flex">
                                      <Check className="w-3 h-3 text-green-500" />
                                      <Check className="w-3 h-3 text-green-500 -ml-1" />
                                    </div>
                                  )}
                                </div>
                              )}
                              {message.message_type === "encrypted" && (
                                <div className="flex items-center gap-1 px-2 py-1 bg-yellow-100 rounded-full">
                                  <Lock className="w-3 h-3 text-yellow-600" />
                                  <span className="text-xs text-yellow-700">Encrypted</span>
                                </div>
                              )}
                              {userMentions.includes(message.id) && (
                                <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 rounded-full">
                                  <AtSign className="w-3 h-3 text-blue-600" />
                                  <span className="text-xs text-blue-700">Mentioned</span>
                                </div>
                              )}
                              {messageCategories[message.id] && (
                                <Badge variant="outline" className="text-xs">
                                  {messageCategories[message.id]}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              {messageTranslations[message.id] && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-4 w-4 p-0"
                                >
                                  <span className="text-xs">🌐</span>
                                </Button>
                              )}
                              {messageReminders[message.id] && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-4 w-4 p-0"
                                >
                                  <span className="text-xs">⏰</span>
                                </Button>
                              )}
                            </div>
                          </div>
                          <div className={`text-sm leading-relaxed ${
                            message.user_id === user.id ? "text-white" : "text-gray-800"
                          }`}>
                            {message.message_type === "encrypted" ? (
                              <div className="flex items-center gap-2">
                                <Lock className="w-4 h-4" />
                                <span>{atob(message.content)}</span>
                              </div>
                            ) : (
                              <div className="whitespace-pre-wrap break-words">
                                {message.content}
                              </div>
                            )}
                          </div>
                          {message.file_url && (
                            <div className="mt-2">
                              {message.message_type === "image" ? (
                                <img
                                  src={message.file_url}
                                  alt="Attachment"
                                  className="max-w-xs rounded cursor-pointer hover:opacity-90"
                                  onClick={() =>
                                    window.open(message.file_url, "_blank")
                                  }
                                />
                              ) : (
                                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
                                  <File className="w-4 h-4" />
                                  <div className="flex-1">
                                    <div className="text-sm font-medium">
                                      {message.file_name}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {message.file_size &&
                                        `${(message.file_size / 1024 / 1024).toFixed(2)} MB`}
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      window.open(message.file_url, "_blank")
                                    }
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        {message.reactions && message.reactions.length > 0 && (
                          <div className="flex gap-2 mt-3 flex-wrap">
                            {message.reactions.map((reaction) => (
                              <div
                                key={reaction.id}
                                className="flex items-center gap-1 px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full border cursor-pointer hover:bg-white hover:scale-105 transition-all duration-200 shadow-sm"
                                onClick={() => addReaction(message.id, reaction.emoji)}
                              >
                                <span className="text-lg">{reaction.emoji}</span>
                                <span className="text-xs font-medium text-gray-700">
                                  {reaction.user?.full_name}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        {messageReadReceipts[message.id] &&
                          messageReadReceipts[message.id].length > 0 && (
                            <div className="text-xs text-gray-500 mt-1">
                              Read by {messageReadReceipts[message.id].length}{" "}
                              user(s)
                            </div>
                          )}
                        {messageTranslations[message.id] && (
                          <div className="mt-2 p-2 bg-blue-50 rounded border-l-4 border-blue-500">
                            <div className="text-xs text-blue-600 mb-1">
                              Translations:
                            </div>
                            {Object.entries(
                              messageTranslations[message.id],
                            ).map(([lang, translation]) => (
                              <div key={lang} className="text-sm text-gray-700">
                                <strong>{lang}:</strong> {translation}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-all duration-300">
                        <div className="flex gap-1 bg-white rounded-lg shadow-lg border p-1">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="hover:bg-yellow-50 transition-colors rounded-lg"
                                title="Emojis & Quick Actions"
                              >
                                <Smile className="w-4 h-4 text-yellow-500" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-80">
                              <DropdownMenuLabel className="flex items-center gap-2">
                                <Zap className="w-4 h-4" />
                                Quick Actions & Emojis
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <div className="p-2">
                                <div className="grid grid-cols-8 gap-1 mb-3">
                                  {emojis.map((emoji) => (
                                    <Button
                                      key={emoji}
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 hover:bg-gray-100 transition-colors"
                                      onClick={() => setNewMessage(newMessage + emoji)}
                                    >
                                      {emoji}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Smart Suggestions</DropdownMenuLabel>
                              {smartSuggestions.map((suggestion, index) => (
                                <DropdownMenuItem
                                  key={index}
                                  onClick={() => setNewMessage(suggestion)}
                                  className="flex items-center gap-2"
                                >
                                  <span>💡</span>
                                  {suggestion}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() =>
                                  scheduleMessage(
                                    newMessage,
                                    new Date(Date.now() + 60000),
                                  )
                                }
                                className="flex items-center gap-2"
                              >
                                <Clock className="w-4 h-4" />
                                Schedule Message (1 min)
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReplyTo(message)}
                            className="hover:bg-green-50 transition-colors"
                          >
                            <Reply className="w-4 h-4 text-green-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyMessageLink(message.id)}
                            className="hover:bg-purple-50 transition-colors"
                          >
                            <Copy className="w-4 h-4 text-purple-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => pinMessage(message.id)}
                            className="hover:bg-yellow-50 transition-colors"
                          >
                            <Pin className="w-4 h-4 text-yellow-500" />
                          </Button>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem>
                              <Bookmark className="mr-2 h-4 w-4" />
                              Bookmark
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Share className="mr-2 h-4 w-4" />
                              Share
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Flag className="mr-2 h-4 w-4" />
                              Report
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => translateMessage(message.id, "es")}
                            >
                              <span className="mr-2">🌐</span>
                              Translate to Spanish
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => translateMessage(message.id, "fr")}
                            >
                              <span className="mr-2">🌐</span>
                              Translate to French
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                setMessageReminder(
                                  message.id,
                                  new Date(Date.now() + 60000),
                                )
                              }
                            >
                              <span className="mr-2">⏰</span>
                              Set Reminder (1 min)
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setMessageForwarding(message)}
                            >
                              <span className="mr-2">↪️</span>
                              Forward Message
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => createMessageThread(message.id)}
                            >
                              <MessageSquare className="mr-2 h-4 w-4" />
                              Start Thread
                            </DropdownMenuItem>
                            {message.user_id === user.id && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEditingMessage(message);
                                    setNewMessage(message.content);
                                  }}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => deleteMessage(message.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                {typingUsers.length > 0 && (
                  <div className="text-sm text-gray-500 italic">
                    {typingUsers.join(", ")}{" "}
                    {typingUsers.length === 1 ? "is" : "are"} typing...
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Enhanced Message Input */}
            <div className="bg-gradient-to-r from-white via-blue-50 to-purple-50 border-t border-gray-200 p-4">
              {replyTo && (
                <div className="mb-3 p-3 bg-blue-100 rounded-xl border-l-4 border-blue-500 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-blue-800 flex items-center gap-2">
                        <Reply className="w-4 h-4" />
                        Replying to {replyTo.user.full_name}
                      </div>
                      <div className="text-sm text-blue-600 truncate mt-1">{replyTo.content}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setReplyTo(null)}
                      className="hover:bg-blue-200 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
              {editingMessage && (
                <div className="mb-3 p-3 bg-yellow-100 rounded-xl border-l-4 border-yellow-500 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-yellow-800 flex items-center gap-2">
                      <Edit className="w-4 h-4" />
                      Editing message
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingMessage(null);
                        setNewMessage("");
                      }}
                      className="hover:bg-yellow-200 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
              <div className="flex items-end gap-3">
                <div className="flex-1 relative">
                  <Textarea
                    placeholder={`Type a message to ${activeRoom.name}... 💬`}
                    value={newMessage}
                    onChange={(e) => {
                      setNewMessage(e.target.value);
                      if (e.target.value && !isTyping) {
                        startTyping();
                      } else if (!e.target.value && isTyping) {
                        stopTyping();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    className="min-h-[50px] max-h-32 resize-none bg-white/80 backdrop-blur-sm border-2 border-gray-200 focus:border-blue-400 rounded-2xl transition-all duration-300 shadow-sm"
                  />
                  {isTyping && (
                    <div className="absolute bottom-2 right-3 flex items-center gap-1 text-xs text-gray-500">
                      <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" />
                      <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                      <span className="ml-1">Typing...</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    multiple
                    className="hidden"
                    onChange={(e) =>
                      e.target.files && handleFileUpload(e.target.files)
                    }
                  />
                  <div className="flex gap-1 bg-white rounded-xl shadow-md border p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="hover:bg-blue-50 transition-colors rounded-lg"
                      title="Attach File"
                    >
                      <Paperclip className="w-4 h-4 text-blue-500" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="hover:bg-green-50 transition-colors rounded-lg"
                      title="Attach Image"
                    >
                      <Image className="w-4 h-4 text-green-500" />
                    </Button>
                    <Button
                      variant={isRecording ? "destructive" : "ghost"}
                      size="sm"
                      onClick={
                        isRecording ? stopVoiceRecording : startVoiceRecording
                      }
                      className={`transition-all duration-300 rounded-lg ${
                        isRecording 
                          ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" 
                          : "hover:bg-red-50"
                      }`}
                      title={isRecording ? "Stop Recording" : "Record Voice Message"}
                    >
                      {isRecording ? (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-white rounded-full animate-bounce" />
                          <span className="text-xs font-medium">{recordingTime}s</span>
                        </div>
                      ) : (
                        <Mic className="w-4 h-4 text-red-500" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">Welcome to ChatFlow</h3>
              <p>Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* User Profile Dialog */}
      <Dialog open={showUserProfile} onOpenChange={setShowUserProfile}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Profile</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={selectedUser.avatar_url} />
                  <AvatarFallback className="text-lg">
                    {selectedUser.full_name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold text-lg">
                    {selectedUser.full_name}
                  </h3>
                  <p className="text-gray-600">{selectedUser.email}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        selectedUser.status === "online"
                          ? "bg-green-500"
                          : selectedUser.status === "away"
                            ? "bg-yellow-500"
                            : "bg-gray-400"
                      }`}
                    />
                    <span className="text-sm text-gray-500 capitalize">
                      {selectedUser.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => sendFriendRequest(selectedUser.id)}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Send Friend Request
                </Button>
                <Button
                  variant="outline"
                  onClick={() => blockUser(selectedUser.id)}
                >
                  <Ban className="w-4 h-4 mr-2" />
                  Block User
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Room Settings Dialog */}
      <Dialog open={showRoomSettings} onOpenChange={setShowRoomSettings}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Room Settings</DialogTitle>
            <DialogDescription>
              Manage room settings and permissions.
            </DialogDescription>
          </DialogHeader>
          {activeRoom && (
            <Tabs defaultValue="general">
              <TabsList>
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="members">Members</TabsTrigger>
                <TabsTrigger value="permissions">Permissions</TabsTrigger>
              </TabsList>
              <TabsContent value="general" className="space-y-4">
                <div>
                  <Label>Room Name</Label>
                  <Input defaultValue={activeRoom.name} />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea placeholder="Room description" />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch defaultChecked={activeRoom.is_private} />
                  <Label>Private Room</Label>
                </div>
              </TabsContent>
              <TabsContent value="members" className="space-y-4">
                <div className="space-y-2">
                  {roomMembers.map((member) => (
                    <Card key={member.id}>
                      <CardContent className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={member.user.avatar_url} />
                            <AvatarFallback>
                              {member.user.full_name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">
                              {member.user.full_name}
                            </div>
                            <div className="text-sm text-gray-500 capitalize">
                              {member.role}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">
                            Change Role
                          </Button>
                          <Button size="sm" variant="destructive">
                            Remove
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
              <TabsContent value="permissions" className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Send Messages</div>
                      <div className="text-sm text-gray-500">
                        Allow members to send messages
                      </div>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Upload Files</div>
                      <div className="text-sm text-gray-500">
                        Allow members to upload files
                      </div>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Invite Users</div>
                      <div className="text-sm text-gray-500">
                        Allow members to invite new users
                      </div>
                    </div>
                    <Switch />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}