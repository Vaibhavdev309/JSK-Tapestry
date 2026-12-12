import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ShopContext } from "../context/ShopContext";
import { IoChatbubbleEllipsesSharp, IoClose } from "react-icons/io5";
import io from "socket.io-client";

const UserChat = () => {
  const { backendUrl, token } = useContext(ShopContext);
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [chatId, setChatId] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  // The socket logs in with the user's token; only signed-in users connect.
  // The server picks the user's rooms from the token.
  const [socketReady, setSocketReady] = useState(0);
  useEffect(() => {
    if (!backendUrl || !token) return;
    const socket = io(backendUrl, { auth: { token } });
    socketRef.current = socket;
    // (Re)join the chat room on every connect, including reconnects.
    socket.on("connect", () => setSocketReady((n) => n + 1));

    return () => {
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [backendUrl, token]);

  // Forget the previous user's chat on logout.
  useEffect(() => {
    if (!token) {
      setChatId(null);
      setMessages([]);
      setUnreadCount(0);
    }
  }, [token]);

  useEffect(() => {
    if (chatId && socketRef.current?.connected) {
      socketRef.current.emit("join chat", String(chatId));
    }
  }, [chatId, socketReady]);

  useEffect(() => {
    if (!socketRef.current) return;
    const socket = socketRef.current;
    
    socket.on("message received", (msg) => {
      if (!chatId || String(msg?.chatId) !== String(chatId)) return;
      setMessages((prev) => {
        const id = msg?._id;
        if (!id || prev.some((m) => String(m._id) === String(id))) return prev;
        return [...prev, msg];
      });
      if (isOpen && msg?.sender === "admin") {
        axios.post(
          `${backendUrl}/api/message/mark-read`,
          { chatId },
          { headers: { token } }
        ).then(() => setUnreadCount(0)).catch(() => {});
      }
    });
    return () => socket.off("message received");
  }, [chatId, isOpen, backendUrl, token, socketReady]);

  useEffect(() => {
    if (!socketRef.current) return;
    const socket = socketRef.current;
    
    socket.on("unread update", (data) => {
      if (!data?.chatId || String(data.chatId) !== String(chatId) || isOpen) return;
      if (typeof data.count === "number") {
        setUnreadCount(data.count);
      } else {
        fetchUnreadCount(chatId);
      }
    });
    return () => socket.off("unread update");
  }, [chatId, isOpen, socketReady]);

  useEffect(() => {
    if (!socketRef.current) return;
    const socket = socketRef.current;
    
    // Only show typing for this user's own chat.
    const isThisChat = (data) => !data?.chatId || String(data.chatId) === String(chatId);
    socket.on("typing", (data) => isThisChat(data) && setIsTyping(true));
    socket.on("stop typing", (data) => isThisChat(data) && setIsTyping(false));
    return () => {
      socket.off("typing");
      socket.off("stop typing");
    };
  }, [chatId, socketReady]);

  useEffect(() => {
    const fetchChat = async () => {
      if (!token) return;
      try {
        const response = await axios.post(
          `${backendUrl}/api/chat/accesschat`,
          {},
          { headers: { token } }
        );
        if (response.data.success) {
          const fetchedChatId = response.data.chat._id;
          setChatId(fetchedChatId);
          fetchMessages(fetchedChatId);
          fetchUnreadCount(fetchedChatId);
        }
      } catch (error) {
        console.error("Chat fetch error:", error.message);
      }
    };
    fetchChat();
  }, [backendUrl, token]);

  const fetchMessages = async (chatIdParam, options = {}) => {
    try {
      const response = await axios.get(
        `${backendUrl}/api/message/${chatIdParam}`,
        { headers: { token } }
      );
      if (response.data.success) {
        setMessages(response.data.messages);
        if (options.markRead) {
          await axios.post(
            `${backendUrl}/api/message/mark-read`,
            { chatId: chatIdParam },
            { headers: { token } }
          );
          setUnreadCount(0);
        }
      }
    } catch (error) {
      console.error("Message fetch error:", error.message);
    }
  };

  const fetchUnreadCount = async (chatIdParam) => {
    const id = chatIdParam ?? chatId;
    if (!id || isOpen || !token) return;
    try {
      const response = await axios.get(
        `${backendUrl}/api/message/unread/${id}`,
        { headers: { token } }
      );
      setUnreadCount(response.data.count ?? 0);
    } catch (error) {
      console.error("Error fetching unread count:", error.message);
    }
  };

  const sendMessage = async (optionalContent) => {
    // Called with a string from quick replies; otherwise use the input box.
    const text = (typeof optionalContent === "string" ? optionalContent : newMessage).trim();
    if (!text || !chatId) return;
    try {
      const response = await axios.post(
        `${backendUrl}/api/message/send`,
        { chatId, content: text },
        { headers: { token } }
      );
      if (response.data.success) {
        const next = [response.data.message];
        if (response.data.botReply) next.push(response.data.botReply);
        // The server also broadcasts these over the socket; skip duplicates.
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => String(m._id)));
          return [...prev, ...next.filter((m) => !seen.has(String(m._id)))];
        });
        setNewMessage("");
        if (socketRef.current) {
          socketRef.current.emit("stop typing", String(chatId));
        }
      }
    } catch (error) {
      console.error("Message send error:", error.message);
    }
  };

  const quickReplies = [
    "Hi, I need help",
    "Shipping & delivery?",
    "What sizes do you offer?",
    "How does price approval work?",
    "Contact / WhatsApp",
  ];

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const typingHandler = (e) => {
    setNewMessage(e.target.value);
    if (!socketRef.current || !chatId) return;

    if (!typingTimeout) {
      socketRef.current.emit("typing", String(chatId));
    }

    if (typingTimeout) clearTimeout(typingTimeout);

    setTypingTimeout(
      setTimeout(() => {
        if (socketRef.current) {
          socketRef.current.emit("stop typing", String(chatId));
        }
        setTypingTimeout(null);
      }, 2000)
    );
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(scrollToBottom, [messages]);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-col items-end z-50">
      <button
        onClick={() => {
          const opening = !isOpen;
          setIsOpen(opening);
          if (opening && chatId) {
            fetchMessages(chatId, { markRead: true });
          }
        }}
        className="bg-amber-600 text-white p-3 sm:p-4 rounded-full shadow-xl hover:bg-amber-700 transition-all duration-300 hover:scale-110 hover:shadow-2xl relative focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
        aria-label="Open support chat"
      >
        <IoChatbubbleEllipsesSharp size={24} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="fixed left-4 right-4 bottom-24 sm:left-auto sm:right-6 sm:w-80 w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] sm:max-w-[22rem] bg-white shadow-2xl border border-stone-200 rounded-2xl flex flex-col"
          style={{
            maxHeight: "min(70vh, calc(100vh - 120px))",
            height: "70vh",
          }}
        >
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-4 py-3 flex justify-between items-center rounded-t-2xl">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Support Chat</span>
              {token && isTyping && (
                <span className="text-xs opacity-90">Admin is typing...</span>
              )}
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="hover:bg-amber-700/80 p-1 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
              aria-label="Close chat"
            >
              <IoClose size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-stone-50">
            {!token ? (
              <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
                <p className="text-stone-600">Log in to chat with our support team.</p>
                <button
                  onClick={() => { setIsOpen(false); navigate("/login"); }}
                  className="px-4 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
                >
                  Go to Login
                </button>
              </div>
            ) : (
            <div className="space-y-3">
              {messages.length === 0 && (
                <div className="text-center space-y-3">
                  <p className="text-stone-600 text-sm">
                    Hi! 👋 Ask me about shipping, sizes, price requests, or tap a quick reply below. Our team will also reply when they’re online.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {quickReplies.map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => sendMessage(label)}
                        className="px-3 py-2 text-xs font-medium rounded-xl bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-200 transition-colors"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((msg) => (
                <div
                  key={msg._id || msg.createdAt}
                  className={`flex ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 ${
                      msg.sender === "user"
                        ? "bg-amber-600 text-white"
                        : msg.sender === "bot"
                          ? "bg-emerald-50 text-stone-800 shadow-md border border-emerald-100"
                          : "bg-white text-stone-800 shadow-md border border-stone-100"
                    }`}
                  >
                    {(msg.sender === "admin" || msg.sender === "bot") && (
                      <p className="text-xs font-semibold text-stone-500 mb-0.5">
                        {msg.sender === "bot" ? "Support Bot" : "Support"}
                      </p>
                    )}
                    <p className="text-sm break-words whitespace-pre-line">{msg.content}</p>
                    <p className={`text-xs mt-1 ${
                      msg.sender === "user" ? "opacity-80" : "text-stone-500"
                    }`}>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {messages.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center pt-1">
                  {quickReplies.map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => sendMessage(label)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            )}
          </div>

          {token && (
          <div className="p-4 border-t border-stone-200 bg-white rounded-b-2xl">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Type your message... (Enter to send)"
                value={newMessage}
                onChange={typingHandler}
                onKeyDown={handleKeyDown}
                className="flex-1 px-4 py-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/40 text-sm text-stone-800 placeholder-stone-400"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!newMessage.trim()}
                className="bg-amber-600 text-white p-2.5 rounded-xl hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
                aria-label="Send message"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
              </button>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserChat;
