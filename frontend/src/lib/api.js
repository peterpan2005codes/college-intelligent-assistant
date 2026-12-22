import axios from "axios";

// Vite does not expose Create React App's process.env.REACT_APP_* variables.
const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
export const API = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API, timeout: 60000 });
export const getStats = () => client.get("/stats").then((r) => r.data);
export const getNotifications = (params) => client.get("/notifications", { params }).then((r) => r.data);
export const setNoticeState = (id, state) => client.patch(`/notifications/${id}/state`, { state }).then((r) => r.data);
export const manualFetch = () => client.post("/notifications/fetch").then((r) => r.data);
export const getSources = () => client.get("/sources").then((r) => r.data);
export const createSource = (body) => client.post("/sources", body).then((r) => r.data);
export const updateSource = (id, body) => client.patch(`/sources/${id}`, body).then((r) => r.data);
export const deleteSource = (id) => client.delete(`/sources/${id}`).then((r) => r.data);
export const testSource = (id) => client.post(`/sources/${id}/test`).then((r) => r.data);
export const getLogs = (limit = 50) => client.get("/fetch-logs", { params: { limit } }).then((r) => r.data);
export const sendChat = (payload) => client.post("/chat", payload, { timeout: 60000 }).then((r) => r.data);
export default client;
