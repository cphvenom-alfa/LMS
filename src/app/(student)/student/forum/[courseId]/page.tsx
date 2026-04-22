"use client";
import { use, useState } from "react";
import { api } from "@/trpc/react";
import { MessageSquare, Plus, ChevronDown, ChevronUp, Pin, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForumPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = use(params);
  const utils = api.useUtils();

  const { data: posts = [] }     = api.forum.listPosts.useQuery({ courseId });
  const { data: profile }        = api.profile.me.useQuery();
  const [newTitle,   setNewTitle]   = useState("");
  const [newContent, setNewContent] = useState("");
  const [showForm,   setShowForm]   = useState(false);
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [replyContent, setReplyContent]   = useState<Record<string, string>>({});
  const [showReply,    setShowReply]       = useState<string | null>(null);

  const createPost = api.forum.createPost.useMutation({
    onSuccess: () => { void utils.forum.listPosts.invalidate(); setNewTitle(""); setNewContent(""); setShowForm(false); },
  });
  const createReply = api.forum.createPost.useMutation({
    onSuccess: () => { void utils.forum.listPosts.invalidate(); setShowReply(null); setReplyContent({}); },
  });
  const deletePost  = api.forum.deletePost.useMutation({ onSuccess: () => void utils.forum.listPosts.invalidate() });
  const markResolved = api.forum.markResolved.useMutation({ onSuccess: () => void utils.forum.listPosts.invalidate() });

  function togglePost(id: string) {
    setExpandedPosts(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Discussion Forum</h1>
          <p className="text-sm text-gray-400 mt-0.5">{posts.length} discussions</p>
        </div>
        <Button onClick={() => setShowForm(v => !v)}
          className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md">
          <Plus className="w-4 h-4 mr-2" /> New Discussion
        </Button>
      </div>

      <div className="px-8 py-6 space-y-4">
        {/* New post form */}
        {showForm && (
          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-indigo-900 text-sm">Start a New Discussion</h3>
            <input placeholder="Discussion title" value={newTitle} onChange={e => setNewTitle(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none transition" />
            <textarea rows={3} placeholder="Describe your question or topic..." value={newContent} onChange={e => setNewContent(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none transition resize-none" />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl border-indigo-200">Cancel</Button>
              <Button onClick={() => createPost.mutate({ courseId, title: newTitle, content: newContent })}
                disabled={!newTitle || !newContent || createPost.isPending}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
                {createPost.isPending ? "Posting..." : "Post Discussion"}
              </Button>
            </div>
          </div>
        )}

        {posts.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <MessageSquare className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-gray-400">No discussions yet. Start one!</p>
          </div>
        ) : (
          posts.map(post => (
            <div key={post.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${
              post.isResolved ? "border-green-100" : "border-gray-100"
            }`}>
              {/* Post header */}
              {/** biome-ignore lint/a11y/useKeyWithClickEvents: <explanation> */}
{/** biome-ignore lint/a11y/noStaticElementInteractions: <explanation> */}
<div className="flex items-start gap-3 p-5 cursor-pointer hover:bg-gray-50" onClick={() => togglePost(post.id)}>
                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-sm font-bold text-indigo-700 overflow-hidden shrink-0">
                  {(post.author as any)?.image
                    ? <img src={(post.author as any).image} alt="" className="w-full h-full object-cover" />
                    : (post.author as any)?.name?.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {post.isPinned && <Pin className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    {post.isResolved && <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />}
                    <p className="font-bold text-gray-900 text-sm">{post.title}</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {(post.author as any)?.name}
                    <span className="mx-1.5">·</span>
                    {new Date(post.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    <span className="mx-1.5">·</span>
                    {(post.replies as any[])?.length ?? 0} replies
                  </p>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">{post.content}</p>
                </div>
                {expandedPosts.has(post.id) ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
              </div>

              {/* Expanded: replies */}
              {expandedPosts.has(post.id) && (
                <div className="border-t border-gray-50">
                  {/* Actions */}
                  <div className="flex items-center gap-3 px-5 py-2 bg-gray-50 border-b border-gray-50">
                    {!post.isResolved && post.authorId === profile?.id && (
                      <button type="button" onClick={() => markResolved.mutate({ id: post.id })}
                        className="text-xs text-green-600 font-semibold hover:underline flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" /> Mark Resolved
                      </button>
                    )}
                    {post.authorId === profile?.id && (
                      <button type="button" onClick={() => deletePost.mutate({ id: post.id })}
                        className="text-xs text-red-500 font-semibold hover:underline ml-auto">
                        Delete
                      </button>
                    )}
                  </div>

                  {/* Replies */}
                  {(post.replies as any[])?.length > 0 && (
                    <div className="divide-y divide-gray-50">
                      {(post.replies as any[]).map((reply: any) => (
                        <div key={reply.id} className="flex items-start gap-3 px-5 py-4 ml-6">
                          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 overflow-hidden shrink-0">
                            {reply.author?.image
                              ? <img src={reply.author.image} alt="" className="w-full h-full object-cover" />
                              : reply.author?.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-gray-800">{reply.author?.name}</p>
                              {reply.author?.role === "teacher" && (
                                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">Teacher</span>
                              )}
                              <p className="text-[10px] text-gray-400 ml-auto">
                                {new Date(reply.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                              </p>
                            </div>
                            <p className="text-sm text-gray-600 mt-0.5">{reply.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reply form */}
                  {showReply === post.id ? (
                    <div className="px-5 py-4 ml-6 space-y-2">
                      <textarea rows={2} placeholder="Write a reply..." value={replyContent[post.id] ?? ""}
                        onChange={e => setReplyContent(p => ({ ...p, [post.id]: e.target.value }))}
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none" />
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setShowReply(null)} className="rounded-xl h-8 text-xs">Cancel</Button>
                        <Button onClick={() => createReply.mutate({ courseId, content: replyContent[post.id] ?? "", parentId: post.id })}
                          disabled={!replyContent[post.id] || createReply.isPending}
                          className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs font-bold">
                          {createReply.isPending ? "Posting..." : "Post Reply"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="px-5 py-3 ml-6">
                      <button type="button" onClick={() => setShowReply(post.id)}
                        className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> Reply
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

