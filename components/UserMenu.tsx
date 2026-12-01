"use client";

import { useEffect, useState } from "react";
import {
  getCurrentUser,
  signIn,
  signUp,
  signOut,
  getCollections,
  addToCollection,
  removeFromCollection,
  createCollection,
  isPaperInCollection,
} from "@/lib/user";
import type { Collection, UserProfile } from "@/types/user";

export function UserMenu() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [showPanel, setShowPanel] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  function doSubmit() {
    setMessage(null);
    const fn = mode === "login" ? signIn : signUp;
    const r = fn(username, password);
    if (r.ok) {
      setUser(getCurrentUser());
      setShowPanel(false);
      setUsername("");
      setPassword("");
    } else {
      setMessage(r.error || "操作失败");
    }
  }

  function doSignOut() {
    signOut();
    setUser(null);
  }

  return (
    <div className="relative">
      {user ? (
        <div className="flex items-center gap-3">
          <a
            href="/user"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-sm"
          >
            <span className="h-6 w-6 rounded-full bg-gradient-to-br from-solar-500 to-solar-700 text-white flex items-center justify-center text-xs font-bold">
              {user.username.slice(0, 1).toUpperCase()}
            </span>
            <span className="text-slate-700">{user.username}</span>
          </a>
          <button
            onClick={doSignOut}
            className="text-xs text-slate-500 hover:text-slate-700"
          >
            退出
          </button>
        </div>
      ) : (
        <>
          <button
            onClick={() => setShowPanel((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-solar-600 text-solar-700 text-sm hover:bg-solar-50"
          >
            登录 / 注册
          </button>
          {showPanel && (
            <Panel
              mode={mode}
              setMode={setMode}
              username={username}
              setUsername={setUsername}
              password={password}
              setPassword={setPassword}
              onSubmit={doSubmit}
              message={message}
              onClose={() => setShowPanel(false)}
            />
          )}
        </>
      )}
    </div>
  );
}

interface PanelProps {
  mode: "login" | "register";
  setMode: (m: "login" | "register") => void;
  username: string;
  setUsername: (s: string) => void;
  password: string;
  setPassword: (s: string) => void;
  onSubmit: () => void;
  message: string | null;
  onClose: () => void;
}

function Panel({ mode, setMode, username, setUsername, password, setPassword, onSubmit, message, onClose }: PanelProps) {
  return (
    <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl border shadow-lg p-4 z-40">
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm font-semibold text-slate-800">
          {mode === "login" ? "欢迎回来" : "创建账户"}
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
      </div>

      <div className="flex gap-1 mb-4 bg-slate-100 rounded-lg p-1 text-xs">
        <button
          onClick={() => setMode("login")}
          className={`flex-1 py-1.5 rounded ${mode === "login" ? "bg-white shadow text-slate-800" : "text-slate-500"}`}
        >
          登录
        </button>
        <button
          onClick={() => setMode("register")}
          className={`flex-1 py-1.5 rounded ${mode === "register" ? "bg-white shadow text-slate-800" : "text-slate-500"}`}
        >
          注册
        </button>
      </div>

      <div className="space-y-2">
        <input
          type="text"
          placeholder="用户名"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-solar-400"
        />
        <input
          type="password"
          placeholder="密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-solar-400"
        />
        {message && (
          <div className="text-xs text-rose-600 bg-rose-50 p-2 rounded">{message}</div>
        )}
        <button
          onClick={onSubmit}
          className="w-full py-2 rounded-lg bg-solar-600 text-white text-sm font-medium hover:bg-solar-700"
        >
          {mode === "login" ? "登录" : "注册"}
        </button>
        <div className="text-[11px] text-slate-500 leading-relaxed pt-1">
          本网站使用浏览器本地存储（localStorage）保存账户与收藏，所有数据仅保存在当前设备中，无需联网也可使用。
        </div>
      </div>
    </div>
  );
}

export function AddToCollectionButton({ paper }: { paper: { id: string; title: string; journal?: string; summary?: string; htmlUrl?: string } }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser());
    refresh();
  }, []);

  function refresh() {
    setCollections(getCollections());
  }

  function toggle(id: string) {
    const inColl = isPaperInCollection(id, paper.id);
    if (inColl) removeFromCollection(id, paper.id);
    else addToCollection(id, paper);
    refresh();
  }

  function doCreate() {
    if (!newName.trim()) return;
    createCollection(newName, "用户创建");
    setNewName("");
    setCreating(false);
    refresh();
  }

  const inAny = collections.some((c) => c.paperIds.includes(paper.id));

  return (
    <div className="relative inline-block">
      <button
        disabled={!user}
        onClick={() => user && setShowMenu((v) => !v)}
        className={`rounded-lg px-2 py-1 text-xs border transition ${
          !user
            ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
            : inAny
            ? "bg-solar-100 text-solar-700 border-solar-300 hover:bg-solar-200"
            : "hover:bg-slate-50"
        }`}
        title={user ? "添加到收藏夹" : "请先登录"}
      >
        {inAny ? "★ 已收藏" : "☆ 收藏"}
      </button>
      {showMenu && user && (
        <div className="absolute right-0 z-40 mt-1 w-60 bg-white border rounded-lg shadow-lg p-2">
          <div className="text-xs text-slate-500 px-2 py-1">选择收藏夹</div>
          <div className="max-h-60 overflow-y-auto">
            {collections.map((c) => {
              const inC = c.paperIds.includes(paper.id);
              return (
                <button
                  key={c.id}
                  onClick={() => toggle(c.id)}
                  className={`w-full flex items-center justify-between text-left px-2 py-1.5 rounded text-xs ${
                    inC ? "bg-solar-50 text-solar-700" : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="text-[10px] text-slate-400">{c.paperIds.length}</span>
                </button>
              );
            })}
          </div>
          {creating ? (
            <div className="mt-2 flex gap-1 border-t pt-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="新收藏夹名称"
                className="flex-1 text-xs rounded border px-2 py-1"
                onKeyDown={(e) => e.key === "Enter" && doCreate()}
                autoFocus
              />
              <button onClick={doCreate} className="text-xs text-solar-700 hover:bg-solar-50 px-2 rounded">
                新建
              </button>
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              className="w-full text-xs text-slate-500 hover:bg-slate-50 px-2 py-1 rounded mt-1 border-t pt-2"
            >
              + 新建收藏夹
            </button>
          )}
        </div>
      )}
    </div>
  );
}
