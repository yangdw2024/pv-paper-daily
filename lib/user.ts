"use client";

import type { Collection, UserData, UserProfile } from "@/types/user";

const STORAGE_KEY = "solpaper:users";
const SESSION_KEY = "solpaper:session";
const DEFAULT_COLLECTION_ID = "favorites";

interface UserStore {
  users: Record<string, { profile: UserProfile; passwordHash: string; data: UserData }>;
}

function hash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return `h${Math.abs(h).toString(36)}`;
}

function readStore(): UserStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as UserStore;
  } catch {}
  return { users: {} };
}

function writeStore(store: UserStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

function newEmptyData(profile: UserProfile): UserData {
  const now = new Date().toISOString();
  return {
    profile,
    collections: [
      {
        id: DEFAULT_COLLECTION_ID,
        name: "默认收藏夹",
        description: "系统创建的默认收藏夹",
        paperIds: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    papers: {},
  };
}

function uid(): string {
  return "c" + Math.random().toString(36).slice(2, 10);
}

export function getCurrentUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function signUp(username: string, password: string): { ok: boolean; error?: string } {
  username = username.trim();
  if (username.length < 2) return { ok: false, error: "用户名至少2个字符" };
  if (password.length < 4) return { ok: false, error: "密码至少4个字符" };
  const store = readStore();
  if (store.users[username]) return { ok: false, error: "该用户名已存在" };
  const profile: UserProfile = { username, createdAt: new Date().toISOString() };
  store.users[username] = {
    profile,
    passwordHash: hash(password),
    data: newEmptyData(profile),
  };
  writeStore(store);
  localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
  return { ok: true };
}

export function signIn(username: string, password: string): { ok: boolean; error?: string } {
  username = username.trim();
  const store = readStore();
  const u = store.users[username];
  if (!u) return { ok: false, error: "用户不存在" };
  if (u.passwordHash !== hash(password)) return { ok: false, error: "密码错误" };
  localStorage.setItem(SESSION_KEY, JSON.stringify(u.profile));
  return { ok: true };
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
}

export function getUserData(): UserData | null {
  const profile = getCurrentUser();
  if (!profile) return null;
  const store = readStore();
  return store.users[profile.username]?.data || null;
}

function saveUserData(data: UserData) {
  const profile = getCurrentUser();
  if (!profile) return;
  const store = readStore();
  if (!store.users[profile.username]) return;
  store.users[profile.username].data = data;
  writeStore(store);
}

export function createCollection(name: string, description?: string): Collection | null {
  const data = getUserData();
  if (!data) return null;
  const c: Collection = {
    id: uid(),
    name: name.trim() || "新收藏夹",
    description,
    paperIds: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.collections.push(c);
  saveUserData(data);
  return c;
}

export function deleteCollection(id: string) {
  if (id === DEFAULT_COLLECTION_ID) return;
  const data = getUserData();
  if (!data) return;
  data.collections = data.collections.filter((c) => c.id !== id);
  saveUserData(data);
}

export function updateCollection(id: string, patch: { name?: string; description?: string }) {
  const data = getUserData();
  if (!data) return;
  const c = data.collections.find((cc) => cc.id === id);
  if (!c) return;
  if (patch.name) c.name = patch.name;
  if (patch.description !== undefined) c.description = patch.description;
  c.updatedAt = new Date().toISOString();
  saveUserData(data);
}

export function addToCollection(collectionId: string, paper: {
  id: string;
  title: string;
  journal?: string;
  summary?: string;
  htmlUrl?: string;
}): boolean {
  const data = getUserData();
  if (!data) return false;
  const c = data.collections.find((cc) => cc.id === collectionId);
  if (!c) return false;
  if (!c.paperIds.includes(paper.id)) c.paperIds.unshift(paper.id);
  data.papers[paper.id] = paper;
  c.updatedAt = new Date().toISOString();
  saveUserData(data);
  return true;
}

export function removeFromCollection(collectionId: string, paperId: string): boolean {
  const data = getUserData();
  if (!data) return false;
  const c = data.collections.find((cc) => cc.id === collectionId);
  if (!c) return false;
  c.paperIds = c.paperIds.filter((id) => id !== paperId);
  c.updatedAt = new Date().toISOString();
  saveUserData(data);
  return true;
}

export function isPaperInCollection(collectionId: string, paperId: string): boolean {
  const data = getUserData();
  if (!data) return false;
  const c = data.collections.find((cc) => cc.id === collectionId);
  if (!c) return false;
  return c.paperIds.includes(paperId);
}

export function getCollections(): Collection[] {
  return getUserData()?.collections || [];
}

export function getCollectionPaper(collectionId: string): Collection | null {
  return getUserData()?.collections.find((c) => c.id === collectionId) || null;
}
