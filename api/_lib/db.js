import { AVATAR_COLORS } from "./validate.js";

const API = "https://api.jsonbin.io/v3";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function config() {
  if (!process.env.JSONBIN_MASTER_KEY || !process.env.JSONBIN_USERS_BIN_ID) {
    throw new Error("JSONBin environment variables are not configured");
  }
  return {
    key: process.env.JSONBIN_MASTER_KEY,
    binId: process.env.JSONBIN_USERS_BIN_ID
  };
}

function normalizeDb(data) {
  if (!data || typeof data !== "object" || !Array.isArray(data.users)) {
    return { meta: { version: 0, updatedAt: "" }, users: [] };
  }
  if (!data.meta || typeof data.meta !== "object") {
    data.meta = { version: 0, updatedAt: "" };
  }
  return data;
}

export async function readDb() {
  const { key, binId } = config();
  const response = await fetch(`${API}/b/${binId}/latest`, {
    method: "GET",
    cache: "no-store",
    headers: {
      "X-Master-Key": key,
      "X-Bin-Meta": "false"
    }
  });
  if (!response.ok) throw new Error(`JSONBin read failed (${response.status})`);
  const payload = await response.json();
  return normalizeDb(payload.record || payload);
}

export async function writeDb(data) {
  const { key, binId } = config();
  const response = await fetch(`${API}/b/${binId}`, {
    method: "PUT",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Master-Key": key
    },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error(`JSONBin write failed (${response.status})`);
  return data;
}

export async function mutate(fn) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const before = await readDb();
    const versionBefore = before.meta?.version ?? 0;
    const next = await fn(structuredClone(before));
    if (!next) return null;
    next.meta = next.meta || { version: 0, updatedAt: "" };
    next.meta.version = versionBefore + 1;
    next.meta.updatedAt = new Date().toISOString();

    await delay(attempt * 75);
    const confirmed = await readDb();
    if ((confirmed.meta?.version ?? 0) !== versionBefore) continue;
    await writeDb(next);
    return next;
  }
  throw new Error("Database update conflict");
}

export function findUserById(db, id) {
  return db.users.find((user) => user.id === id) || null;
}

export function findUserByUsername(db, username) {
  return db.users.find((user) => user.username === String(username).toLowerCase()) || null;
}

export function findUserByEmail(db, email) {
  return db.users.find((user) => user.email === String(email).toLowerCase()) || null;
}

export function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarColor: AVATAR_COLORS.includes(user.avatarColor) ? user.avatarColor : AVATAR_COLORS[0],
    createdAt: user.createdAt
  };
}

export function toSelfUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    avatarColor: AVATAR_COLORS.includes(user.avatarColor) ? user.avatarColor : AVATAR_COLORS[0],
    createdAt: user.createdAt
  };
}
