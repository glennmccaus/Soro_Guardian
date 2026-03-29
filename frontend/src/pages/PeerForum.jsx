import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { MessageSquare, Plus, ChevronLeft, Heart, Clock, Pin, Shield, AlertTriangle } from "lucide-react";

const CATEGORIES = [
  { key: "all",               label: "All Topics",         icon: "💬", color: "rgb(212,175,55)" },
  { key: "general_wellness",  label: "General Wellness",   icon: "🌿", color: "rgb(34,197,94)" },
  { key: "device_comfort",    label: "Device Comfort",     icon: "⌚", color: "rgb(14,165,233)" },
  { key: "medication_tips",   label: "Medication Tips",    icon: "💊", color: "rgb(167,139,250)" },
  { key: "exercise_lifestyle",label: "Exercise & Lifestyle",icon:"🏃", color: "rgb(251,191,36)" },
  { key: "emotional_support", label: "Emotional Support",  icon: "🤝", color: "rgb(244,114,182)" },
  { key: "nutrition",         label: "Nutrition",          icon: "🥗", color: "rgb(52,211,153)" },
  { key: "sleep",             label: "Sleep",              icon: "😴", color: "rgb(99,102,241)" },
  { key: "appointments",      label: "Appointments",       icon: "📅", color: "rgb(251,146,60)" },
];

const getCat = (key) => CATEGORIES.find(c => c.key === key) || CATEGORIES[0];

function NewPostModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ title: "", content: "", category: "general_wellness", author_display_name: "", is_anonymous: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!form.title.trim() || !form.content.trim()) { setError("Please fill in title and content."); return; }
    if (!form.is_anonymous && !form.author_display_name.trim()) { setError("Please enter a display name, or post anonymously."); return; }
    setSaving(true);
    await base44.entities.ForumPost.create({
      ...form,
      author_display_name: form.is_anonymous ? "Anonymous" : form.author_display_name,
      status: "pending_review",
      reply_count: 0,
      helpful_count: 0,
    });
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl p-6 space-y-4" style={{ background: "rgb(15,23,42)", border: "1.5px solid rgba(212,175,55,0.3)" }} onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold" style={{ color: "rgb(212,175,55)" }}>✏️ New Post</h2>

        <div className="p-3 rounded-xl text-sm text-orange-300 flex gap-2" style={{ background: "rgba(251,146,60,0.1)", border: "1px solid rgba(251,146,60,0.3)" }}>
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>All posts are reviewed before appearing publicly. Please do not share personal medical data, diagnoses, or identifiable health information.</span>
        </div>

        <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          placeholder="Post title…"
          className="w-full px-4 py-3 rounded-xl text-white text-sm"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", outline: "none" }} />

        <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
          className="w-full px-4 py-3 rounded-xl text-white text-sm"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
          {CATEGORIES.filter(c => c.key !== "all").map(c => (
            <option key={c.key} value={c.key} style={{ background: "rgb(15,23,42)" }}>{c.icon} {c.label}</option>
          ))}
        </select>

        <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
          placeholder="Share your experience or tip…"
          rows={5}
          className="w-full px-4 py-3 rounded-xl text-white text-sm resize-none"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", outline: "none" }} />

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_anonymous} onChange={e => setForm(f => ({ ...f, is_anonymous: e.target.checked }))} className="rounded" />
            <span className="text-sm text-gray-400">Post anonymously</span>
          </label>
          {!form.is_anonymous && (
            <input value={form.author_display_name} onChange={e => setForm(f => ({ ...f, author_display_name: e.target.value }))}
              placeholder="Your display name"
              className="flex-1 px-3 py-2 rounded-xl text-white text-sm"
              style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", outline: "none" }} />
          )}
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3">
          <Button onClick={onClose} variant="outline" className="flex-1" style={{ border: "1px solid rgba(255,255,255,0.15)", color: "white" }}>Cancel</Button>
          <Button onClick={submit} disabled={saving} className="flex-1" style={{ background: "rgb(212,175,55)", color: "rgb(10,14,39)", fontWeight: 700 }}>
            {saving ? "Submitting…" : "Submit for Review"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ReplyBox({ postId, onReplied }) {
  const [content, setContent] = useState("");
  const [name, setName] = useState("");
  const [anon, setAnon] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!content.trim()) return;
    setSaving(true);
    await base44.entities.ForumReply.create({
      post_id: postId,
      content,
      author_display_name: anon ? "Anonymous" : (name || "Anonymous"),
      is_anonymous: anon,
      status: "pending_review",
      helpful_count: 0,
    });
    setContent("");
    setSaving(false);
    onReplied();
  };

  return (
    <div className="mt-4 space-y-2">
      <textarea value={content} onChange={e => setContent(e.target.value)}
        placeholder="Share a supportive reply… (reviewed before posting)"
        rows={3}
        className="w-full px-4 py-3 rounded-xl text-white text-sm resize-none"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", outline: "none" }} />
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={anon} onChange={e => setAnon(e.target.checked)} />
          <span className="text-xs text-gray-400">Anonymous</span>
        </label>
        {!anon && <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
          className="flex-1 px-3 py-1.5 rounded-lg text-white text-xs"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", outline: "none" }} />}
        <Button onClick={submit} disabled={saving || !content.trim()} size="sm"
          style={{ background: "rgba(212,175,55,0.2)", color: "rgb(212,175,55)", border: "1px solid rgba(212,175,55,0.4)" }}>
          {saving ? "…" : "Reply"}
        </Button>
      </div>
    </div>
  );
}

function PostDetail({ post, onBack }) {
  const [replies, setReplies] = useState([]);
  const cat = getCat(post.category);

  const loadReplies = async () => {
    const r = await base44.entities.ForumReply.filter({ post_id: post.id, status: "approved" });
    setReplies(r);
  };

  useEffect(() => { loadReplies(); }, [post.id]);

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
        <ChevronLeft className="w-4 h-4" /> Back to forum
      </button>

      <div className="rounded-2xl p-5 space-y-3" style={{ background: "rgba(255,255,255,0.04)", border: `1.5px solid ${cat.color}30` }}>
        {post.pinned && <div className="flex items-center gap-1 text-xs" style={{ color: "rgb(212,175,55)" }}><Pin className="w-3 h-3" /> Pinned</div>}
        <div className="flex items-center gap-2">
          <span>{cat.icon}</span>
          <Badge style={{ background: `${cat.color}20`, color: cat.color, border: `1px solid ${cat.color}40`, fontSize: "10px" }}>{cat.label}</Badge>
        </div>
        <h2 className="text-xl font-bold text-white">{post.title}</h2>
        <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{post.content}</p>
        <div className="flex items-center gap-4 text-xs text-gray-500 pt-1">
          <span>👤 {post.author_display_name || "Anonymous"}</span>
          <span><Clock className="w-3 h-3 inline mr-1" />{post.created_date ? format(new Date(post.created_date), "dd MMM yyyy") : ""}</span>
          <span><Heart className="w-3 h-3 inline mr-1" />{post.helpful_count || 0} found helpful</span>
        </div>
      </div>

      {/* Replies */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{replies.length} Replies</h3>
        {replies.length === 0 && <p className="text-sm text-gray-600 text-center py-6">No replies yet. Be the first to offer support.</p>}
        {replies.map(r => (
          <div key={r.id} className="rounded-xl p-4 space-y-1" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p className="text-sm text-gray-300 leading-relaxed">{r.content}</p>
            <div className="flex gap-3 text-xs text-gray-600">
              <span>👤 {r.author_display_name || "Anonymous"}</span>
              <span>{r.created_date ? format(new Date(r.created_date), "dd MMM") : ""}</span>
            </div>
          </div>
        ))}
      </div>

      <ReplyBox postId={post.id} onReplied={loadReplies} />

      <p className="text-xs text-gray-600 text-center">Replies are reviewed before appearing. This forum is peer support only — not medical advice.</p>
    </div>
  );
}

export default function PeerForum() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [showNew, setShowNew] = useState(false);
  const [selected, setSelected] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setIsAdmin(localStorage.getItem("soro-role") === "admin");
    loadPosts();
  }, []);

  const loadPosts = async () => {
    setLoading(true);
    const all = isAdmin
      ? await base44.entities.ForumPost.list("-created_date", 100)
      : await base44.entities.ForumPost.filter({ status: "approved" }, "-created_date", 100);
    setPosts(all);
    setLoading(false);
  };

  const moderate = async (postId, status) => {
    await base44.entities.ForumPost.update(postId, { status });
    loadPosts();
  };

  const filtered = category === "all" ? posts : posts.filter(p => p.category === category);
  const pinned = filtered.filter(p => p.pinned);
  const regular = filtered.filter(p => !p.pinned);

  if (selected) return (
    <div className="p-4 max-w-2xl mx-auto">
      <PostDetail post={selected} onBack={() => setSelected(null)} />
    </div>
  );

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-5" style={{ color: "white" }}>
      {showNew && <NewPostModal onClose={() => setShowNew(false)} onSaved={loadPosts} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "rgb(212,175,55)" }}>🤝 Peer Support Forum</h1>
          <p className="text-xs text-gray-500">Connect · Share · Support — moderated community</p>
        </div>
        <Button onClick={() => setShowNew(true)} style={{ background: "rgb(212,175,55)", color: "rgb(10,14,39)", fontWeight: 700 }}>
          <Plus className="w-4 h-4 mr-1" /> New Post
        </Button>
      </div>

      {/* Safety notice */}
      <div className="rounded-xl p-3 flex gap-2 text-xs text-gray-400" style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
        <Shield className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
        <span>This is a peer support space, not medical advice. All posts are reviewed before appearing. Never share personal health data or medication dosages.</span>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {CATEGORIES.map(c => (
          <button key={c.key} onClick={() => setCategory(c.key)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
            style={{
              background: category === c.key ? `${c.color}20` : "rgba(255,255,255,0.04)",
              border: `1px solid ${category === c.key ? c.color : "rgba(255,255,255,0.08)"}`,
              color: category === c.key ? c.color : "rgba(255,255,255,0.5)"
            }}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      {/* Posts */}
      {loading && <div className="text-center py-12 text-gray-500">Loading posts…</div>}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-12 space-y-2">
          <p className="text-gray-500">No posts in this category yet.</p>
          <p className="text-sm text-gray-600">Be the first to share your experience!</p>
        </div>
      )}

      {[...pinned, ...regular].map(post => {
        const cat = getCat(post.category);
        const isPending = post.status === "pending_review";
        return (
          <div key={post.id}
            onClick={() => !isPending && setSelected(post)}
            className={`rounded-2xl p-4 space-y-2 transition-all ${!isPending ? "cursor-pointer hover:brightness-110" : "opacity-60"}`}
            style={{ background: "rgba(255,255,255,0.04)", border: `1.5px solid ${isPending ? "rgba(251,146,60,0.3)" : `${cat.color}25`}` }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {post.pinned && <Pin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "rgb(212,175,55)" }} />}
                <span className="text-sm">{cat.icon}</span>
                <Badge style={{ background: `${cat.color}15`, color: cat.color, border: `1px solid ${cat.color}30`, fontSize: "10px" }}>{cat.label}</Badge>
                {isPending && <Badge style={{ background: "rgba(251,146,60,0.15)", color: "rgb(251,146,60)", border: "1px solid rgba(251,146,60,0.3)", fontSize: "10px" }}>Pending Review</Badge>}
              </div>
              <span className="text-xs text-gray-600 flex-shrink-0">{post.created_date ? format(new Date(post.created_date), "dd MMM") : ""}</span>
            </div>
            <h3 className="font-semibold text-white text-sm leading-snug">{post.title}</h3>
            <p className="text-xs text-gray-400 line-clamp-2">{post.content}</p>
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <span>👤 {post.author_display_name || "Anonymous"}</span>
              <span><MessageSquare className="w-3 h-3 inline mr-0.5" />{post.reply_count || 0}</span>
              <span><Heart className="w-3 h-3 inline mr-0.5" />{post.helpful_count || 0}</span>
            </div>

            {/* Admin moderation controls */}
            {isAdmin && (
              <div className="flex gap-2 pt-1" onClick={e => e.stopPropagation()}>
                {post.status !== "approved" && (
                  <button onClick={() => moderate(post.id, "approved")}
                    className="text-xs px-3 py-1 rounded-lg transition-colors"
                    style={{ background: "rgba(34,197,94,0.15)", color: "rgb(34,197,94)", border: "1px solid rgba(34,197,94,0.3)" }}>
                    ✓ Approve
                  </button>
                )}
                {post.status !== "removed" && (
                  <button onClick={() => moderate(post.id, "removed")}
                    className="text-xs px-3 py-1 rounded-lg transition-colors"
                    style={{ background: "rgba(239,68,68,0.15)", color: "rgb(239,68,68)", border: "1px solid rgba(239,68,68,0.3)" }}>
                    ✕ Remove
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}