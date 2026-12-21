import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const envUrl = process.env.EXPO_PUBLIC_API_URL;
const defaultUrl = Platform.OS === "android"
  ? "http://10.0.2.2:5000"
  : "http://localhost:5000";

export const API_URL = envUrl || defaultUrl;

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("recipehub_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      "Something went wrong";
    return Promise.reject(new Error(message));
  }
);
