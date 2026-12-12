import { createContext, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toItem, track } from "../utils/analytics";

export const ShopContext = createContext();

const getBackendUrl = () => {
  if (typeof window === "undefined") return import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
  const h = window.location.hostname;
  if (h === "localhost" || h === "127.0.0.1") return import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
  if (/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(h)) return `http://${h}:4000`;
  return import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
};

const GUEST_CART_KEY = "guestCart";

const readStored = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const ShopContextProvider = (props) => {
  const currency = "₹";
  const backendUrl = getBackendUrl();
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  // Guest carts survive a refresh; a logged-in cart is loaded from the server.
  const [cartItems, setCartItems] = useState(() =>
    localStorage.getItem("token") ? {} : readStored(GUEST_CART_KEY, {})
  );
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  // Read synchronously so pages see the token on their very first render
  // (otherwise a refresh on /profile or /place-order redirected away).
  const [token, setTokenState] = useState(() => localStorage.getItem("token") || "");

  const setToken = useCallback((newToken) => {
    if (newToken) localStorage.setItem("token", newToken);
    else localStorage.removeItem("token");
    setTokenState(newToken || "");
  }, []);

  const addToCart = async (itemId, size) => {
    if (!size) {
      toast.error("Select Product Size");
      return;
    }
    let cartData = structuredClone(cartItems);
    if (cartData[itemId]) {
      if (cartData[itemId][size]) {
        cartData[itemId][size] += 1;
      } else {
        cartData[itemId][size] = 1;
      }
    } else {
      cartData[itemId] = {};
      cartData[itemId][size] = 1;
    }
    setCartItems(cartData);
    const product = products.find((p) => p._id === itemId);
    track("add_to_cart", { currency: "INR", items: [toItem(product || { _id: itemId }, { size, quantity: 1 })] });
    if (token) {
      try {
        const response = await axios.post(
          backendUrl + "/api/cart/add",
          { itemId, size },
          {
            headers: {
              token,
            },
          }
        );
        if (response.data.success) {
          toast.success(response.data.message);
        } else {
          toast.error(response.data.message);
        }
      } catch (error) {
        toast.error(error.response?.data?.message || error.message);
      }
    } else {
      toast.success("Item added to cart");
    }
  };
  const getCartCount = () => {
    let totalCount = 0;
    for (const items in cartItems) {
      for (const item in cartItems[items]) {
        if (cartItems[items][item] > 0) {
          totalCount += cartItems[items][item];
        }
      }
    }
    return totalCount;
  };

  const getCartAmount = () => {
    let totalAmount = 0;
    for (const items in cartItems) {
      const itemInfo = products.find((product) => product._id === items);
      if (!itemInfo) continue;
      for (const item in cartItems[items]) {
        if (cartItems[items][item] > 0) {
          totalAmount += itemInfo.price * cartItems[items][item];
        }
      }
    }
    return totalAmount;
  };
  const getProductData = async () => {
    try {
      const response = await axios.get(backendUrl + "/api/product/list");
      if (response.data.success) {
        setProducts(response.data.message);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };
  const updateQuantity = async (itemId, size, quantity) => {
    let cartData = structuredClone(cartItems);
    if (!cartData[itemId]) cartData[itemId] = {};
    cartData[itemId][size] = quantity;
    setCartItems(cartData);
    if (token) {
      try {
        const response = await axios.post(
          backendUrl + "/api/cart/update",
          { itemId, size, quantity },
          {
            headers: {
              token,
            },
          }
        );
        // No toast on success: one per click was noisy.
        if (!response.data.success) {
          toast.error(response.data.message);
        }
      } catch (error) {
        toast.error(error.response?.data?.message || error.message);
      }
    }
  };

  // Load the server cart when a user logs in (or on refresh), merging in
  // anything they added as a guest first.
  const loadUserCart = async (authToken) => {
    try {
      const response = await axios.get(backendUrl + "/api/cart/get", {
        headers: { token: authToken },
      });
      if (!response.data.success) {
        toast.error(response.data.message);
        return;
      }
      const serverCart = response.data.cartData || {};
      const guestCart = readStored(GUEST_CART_KEY, {});
      const merged = structuredClone(serverCart);
      const toSync = [];
      for (const itemId in guestCart) {
        for (const size in guestCart[itemId]) {
          const qty = guestCart[itemId][size];
          if (!(qty > 0)) continue;
          const current = merged[itemId]?.[size] || 0;
          if (qty > current) {
            merged[itemId] = { ...(merged[itemId] || {}), [size]: qty };
            toSync.push({ itemId, size, quantity: qty });
          }
        }
      }
      localStorage.removeItem(GUEST_CART_KEY);
      setCartItems(merged);
      await Promise.all(
        toSync.map((item) =>
          axios
            .post(backendUrl + "/api/cart/update", item, { headers: { token: authToken } })
            .catch(() => {})
        )
      );
    } catch (error) {
      if (error.response?.status === 401) {
        // Expired or revoked session: sign out instead of failing every request.
        setToken("");
        setCartItems({});
        toast.info("Your session has expired. Please log in again.");
        return;
      }
      toast.error(error.message);
    }
  };

  useEffect(() => {
    getProductData();
  }, []);

  // A 401 on a request that carried our token means the session is no longer
  // valid (e.g. it was revoked): sign out so pages stop bouncing to /login.
  useEffect(() => {
    const id = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const sentToken = error.config?.headers?.token;
        if (error.response?.status === 401 && sentToken && sentToken === localStorage.getItem("token")) {
          setToken("");
          setCartItems({});
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, [setToken]);

  useEffect(() => {
    if (token) loadUserCart(token);
  }, [token]);

  // Persist the guest cart.
  useEffect(() => {
    if (!token) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cartItems));
  }, [cartItems, token]);

  const value = {
    products,
    currency,
    search,
    showSearch,
    setSearch,
    setShowSearch,
    cartItems,
    setCartItems,
    getCartAmount,
    addToCart,
    getCartCount,
    updateQuantity,
    navigate,
    token,
    setToken,
    backendUrl,
  };

  return (
    <ShopContext.Provider value={value}>{props.children}</ShopContext.Provider>
  );
};

export default ShopContextProvider;
