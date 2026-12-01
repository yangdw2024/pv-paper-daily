"use client";

import { useEffect, useState } from "react";
import { getCurrentUser, getCollections, getUserData, deleteCollection, createCollection, updateCollection, removeFromCollection } from "@/lib/user";
import type { Collection, UserProfile, UserData } from "@/types/user";
import { JournalBadge } from "@/components/JournalBadge";

export default function UserPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [data, setData] = useState<UserData | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    const u = getCurrentUser();
    setUser(u);
    if (u) {
      const d = getUserData();
      setData(d);
      if (d?.collections[0]) setActive(d.collections[0].id);
    }
  }, []);

  function refresh() {
    setData(getUserData());
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-dashed bg-white p-12 text-center">
        <h1 className="text-xl font-bold text-slate-800 mb-2">欢迎使用文献收藏</h1>
        <p className="text-sm text-slate-600 mb-6">请先在右上角点击 "登录 / 注册" 创建账户</p>
        <a href="/" className="text-solar-700 hover:underline text-sm">← 返回首页浏览文献</a>
      </div>
    );
  }

  const activeColl = data?.collections.find((c) => c.id === active);
  const activePapers = activeColl
    ? activeColl.paperIds.map((pid) => data!.papers[pid]).filter(Boolean)
    : [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
      <aside className="rounded-xl border bg-white p-4 h-fit">
        <div className="flex items-center gap-3 pb-3 border-b">
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-solar-500 to-solar-700 text-white flex items-center justify-center font-bold">
            {user.username.slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-slate-800 truncate">{user.username}</div>
            <div className="text-xs text-slate-500">加入于 {user.createdAt.slice(0, 10)}</div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-600 uppercase">我的收藏夹</h3>
            <button
              onClick={() => setEditing("_new")}
              className="text-solar-700 hover:bg-solar-50 text-xs px-2 py-0.5 rounded"
            >
              + 新建
            </button>
          </div>
          <div className="space-y-1">
            {data?.collections.map((c) => (
              <div key={c.id} className="group">
                {editing === c.id ? (
                  <div className="flex gap-1 p-1">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 text-xs rounded border px-2 py-1"
                      onKeyDown={(e) => e.key === "Enter" && (updateCollection(c.id, { name: editName }), setEditing(null), setEditName(""), refresh())}
                      autoFocus
                    />
                    <button onClick={() => (updateCollection(c.id, { name: editName }), setEditing(null), setEditName(""), refresh())} className="text-xs text-solar-700 px-1">保存</button>
                    <button onClick={() => (setEditing(null), setEditName(""))} className="text-xs text-slate-400 px-1">取消</button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => setActive(c.id)}
                      className={`flex-1 text-left px-2 py-1.5 text-xs rounded ${active === c.id ? "bg-solar-100 text-solar-800 font-medium" : "hover:bg-slate-50 text-slate-700"}`}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="text-slate-400 ml-1">({c.paperIds.length})</span>
                    </button>
                    <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5">
                      <button onClick={() => (setEditing(c.id), setEditName(c.name))} className="text-slate-400 hover:text-slate-600 text-xs px-1" title="重命名">✎</button>
                      {c.id !== "favorites" && (
                        <button onClick={() => { if (confirm(`删除"${c.name}"？`)) { deleteCollection(c.id); refresh(); setActive(data.collections[0]?.id || null); } }} className="text-slate-400 hover:text-rose-600 text-xs px-1" title="删除">✕</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {editing === "_new" && (
            <div className="flex gap-1 mt-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="新收藏夹名称"
                className="flex-1 text-xs rounded border px-2 py-1"
                onKeyDown={(e) => e.key === "Enter" && (createCollection(newName), setNewName(""), setEditing(null), refresh())}
                autoFocus
              />
              <button onClick={() => (createCollection(newName), setNewName(""), setEditing(null), refresh())} className="text-xs text-solar-700 px-2 py-1 rounded hover:bg-solar-50">创建</button>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t text-[11px] text-slate-500 leading-relaxed">
          <div className="font-semibold text-slate-600 mb-1">💡 小提示</div>
          在论文卡片右上角点击 "☆ 收藏"，可将论文添加到任意收藏夹。支持按项目、按阅读状态分组管理。
        </div>
      </aside>

      <main className="space-y-4">
        <div className="rounded-xl border bg-white px-5 py-4">
          <h1 className="text-lg font-bold text-slate-800">
            {activeColl?.name || "请选择一个收藏夹"}
          </h1>
          {activeColl?.description && (
            <p className="text-xs text-slate-500 mt-1">{activeColl.description}</p>
          )}
          <div className="text-xs text-slate-500 mt-1">共 {activePapers.length} 篇论文</div>
        </div>

        {activePapers.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">
            这个收藏夹还是空的，去 <a href="/" className="text-solar-700 hover:underline">首页</a> 看看吧～
          </div>
        ) : (
          <div className="space-y-3">
            {activePapers.map((p) => (
              <div key={p.id} className="rounded-xl border bg-white p-4 hover:shadow-sm transition">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="mb-1">
                      <JournalBadge journal={p.journal} compact />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                      <a href={`/papers/by/${encodeURIComponent(p.id)}`} className="hover:text-solar-700">
                        {p.title}
                      </a>
                    </h3>
                    {p.journal && (
                      <div className="mt-1 text-xs text-slate-500">{p.journal}</div>
                    )}
                    {p.summary && (
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-2">{p.summary}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    {p.htmlUrl && (
                      <a href={p.htmlUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-solar-700 hover:underline whitespace-nowrap">原文 →</a>
                    )}
                    <button
                      onClick={() => { if (confirm("从该收藏夹移除？")) { removeFromCollection(active!, p.id); refresh(); } }}
                      className="text-xs text-slate-400 hover:text-rose-600"
                    >
                      移除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
