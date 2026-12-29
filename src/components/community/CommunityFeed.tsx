import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Heart, MessageCircle, Send, Image as ImageIcon, ChevronDown, ChevronUp,
  TrendingUp, TrendingDown, Minus, MoreVertical, Pencil, Trash2, Share2, Flag,
} from 'lucide-react';
import { useCommunity, type CommunityComment } from '@/hooks/useCommunity';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

export function CommunityFeed({
  onOpenProfile,
  highlightPostId,
}: {
  onOpenProfile: (userId: string) => void;
  highlightPostId?: string | null;
}) {
  const {
    posts, loading, error, createPost, toggleLike, fetchComments, addComment,
    deleteComment, deletePost, editPost, reportContent, refetch, maxPostLength, maxCommentLength,
  } = useCommunity();
  const { user } = useAuth();
  const { toast } = useToast();
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [postType, setPostType] = useState<'general' | 'strategy'>('general');
  const [assetSymbol, setAssetSymbol] = useState('');
  const [signal, setSignal] = useState('');
  const [posting, setPosting] = useState(false);
  const [filter, setFilter] = useState<'all' | 'strategy' | 'general'>('all');
  const [expandedComments, setExpandedComments] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, CommunityComment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});
  const [commentLoading, setCommentLoading] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<{ id: string; content: string } | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [reporting, setReporting] = useState<{ type: 'post' | 'comment'; id: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visiblePosts = useMemo(
    () => posts.filter(p => filter === 'all' || p.post_type === filter),
    [posts, filter],
  );

  useEffect(() => {
    if (!highlightPostId || loading) return;
    document.getElementById(`post-${highlightPostId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightPostId, loading, posts]);

  const handlePost = async () => {
    if (!content.trim()) return;
    setPosting(true);
    const ok = await createPost(content, imageFile, postType, assetSymbol || undefined, signal || undefined);
    if (ok) {
      setContent('');
      setImageFile(null);
      setAssetSymbol('');
      setSignal('');
      setPostType('general');
    }
    setPosting(false);
  };

  const handleExpandComments = async (postId: string) => {
    if (expandedComments === postId) {
      setExpandedComments(null);
      return;
    }
    setExpandedComments(postId);
    setCommentLoading(postId);
    setCommentErrors(prev => ({ ...prev, [postId]: '' }));
    try {
      const data = await fetchComments(postId);
      setComments(prev => ({ ...prev, [postId]: data }));
    } catch {
      setCommentErrors(prev => ({ ...prev, [postId]: 'We could not load comments.' }));
    } finally {
      setCommentLoading(null);
    }
  };

  const handleAddComment = async (postId: string) => {
    const text = commentDrafts[postId] || '';
    if (!text.trim()) return;
    const ok = await addComment(postId, text);
    if (!ok) return;
    setCommentDrafts(prev => ({ ...prev, [postId]: '' }));
    try {
      const data = await fetchComments(postId);
      setComments(prev => ({ ...prev, [postId]: data }));
    } catch {
      setCommentErrors(prev => ({ ...prev, [postId]: 'Comment saved, but the thread could not refresh.' }));
    }
  };

  const sharePost = async (postId: string) => {
    const url = `${window.location.origin}/community?tab=feed&post=${postId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copied', description: 'Anyone signed in can open this post.' });
    } catch {
      toast({ title: 'Could not copy link', variant: 'destructive' });
    }
  };

  const signalIcon = (s: string | null) => {
    if (s === 'BUY') return <TrendingUp className="w-3 h-3" />;
    if (s === 'SELL') return <TrendingDown className="w-3 h-3" />;
    return <Minus className="w-3 h-3" />;
  };

  const signalColor = (s: string | null) => {
    if (s === 'BUY') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    if (s === 'SELL') return 'bg-red-500/20 text-red-400 border-red-500/30';
    return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
  };

  return (
    <div className="space-y-4">
      <Card className="border-border/50">
        <CardContent className="p-4 space-y-3">
          <Textarea
            placeholder="Share a strategy, market view, or question..."
            value={content}
            onChange={e => setContent(e.target.value.slice(0, maxPostLength))}
            className="min-h-[80px] resize-none"
          />
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>Visible to signed-in members</span>
            <span>{content.length}/{maxPostLength}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPostType(postType === 'general' ? 'strategy' : 'general')}
              className="text-xs"
            >
              {postType === 'strategy' ? 'Strategy' : 'General'}
            </Button>
            {postType === 'strategy' && (
              <>
                <Input
                  placeholder="Asset (e.g. BTC)"
                  value={assetSymbol}
                  onChange={e => setAssetSymbol(e.target.value.toUpperCase())}
                  className="w-28 h-8 text-xs"
                />
                <select
                  value={signal}
                  onChange={e => setSignal(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  aria-label="Signal"
                >
                  <option value="">Signal</option>
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                  <option value="HOLD">HOLD</option>
                </select>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              className="hidden"
              onChange={e => setImageFile(e.target.files?.[0] || null)}
            />
            <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} aria-label="Attach image">
              <ImageIcon className="w-4 h-4" />
            </Button>
            {imageFile && (
              <span className="text-xs text-muted-foreground truncate max-w-[120px]">{imageFile.name}</span>
            )}
            <div className="ml-auto">
              <Button size="sm" onClick={handlePost} disabled={posting || !content.trim()}>
                <Send className="w-3.5 h-3.5 mr-1" />
                Post
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-1.5">
        {(['all', 'strategy', 'general'] as const).map(value => (
          <Button
            key={value}
            size="sm"
            variant={filter === value ? 'default' : 'outline'}
            className="h-7 text-xs capitalize"
            onClick={() => setFilter(value)}
          >
            {value === 'all' ? 'All posts' : value}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading posts">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : error ? (
        <div className="text-center py-8 space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={refetch}>Try again</Button>
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="text-center py-8 space-y-2">
          <p className="text-sm font-medium">No posts yet</p>
          <p className="text-sm text-muted-foreground">
            {filter === 'all'
              ? 'Share a strategy or market view to start the feed.'
              : 'No posts match this filter.'}
          </p>
        </div>
      ) : (
        visiblePosts.map(post => (
          <Card
            key={post.id}
            id={`post-${post.id}`}
            className={cn('border-border/50', highlightPostId === post.id && 'ring-1 ring-primary/60')}
          >
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => onOpenProfile(post.user_id)}
                  className="flex items-center gap-2 flex-1 min-w-0 hover:opacity-80 transition-opacity text-left"
                >
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarFallback className="text-xs bg-primary/20 text-primary">
                      {post.user_name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate hover:underline">{post.user_name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  {post.post_type === 'strategy' && post.signal && (
                    <Badge variant="outline" className={cn('text-[10px] gap-1', signalColor(post.signal))}>
                      {signalIcon(post.signal)}
                      {post.signal}
                      {post.asset_symbol && ` · ${post.asset_symbol}`}
                    </Badge>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                        aria-label="Post options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="z-50 bg-popover">
                      <DropdownMenuItem onClick={() => sharePost(post.id)}>
                        <Share2 className="w-3.5 h-3.5 mr-2" />
                        Copy link
                      </DropdownMenuItem>
                      {user?.id === post.user_id ? (
                        <>
                          <DropdownMenuItem onClick={() => setEditingPost({ id: post.id, content: post.content })}>
                            <Pencil className="w-3.5 h-3.5 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setDeletingPostId(post.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <DropdownMenuItem onClick={() => setReporting({ type: 'post', id: post.id })}>
                          <Flag className="w-3.5 h-3.5 mr-2" />
                          Report
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <p className="text-sm whitespace-pre-wrap break-words">{post.content}</p>

              {post.image_url && (
                <img
                  src={post.image_url}
                  alt="Post attachment"
                  className="w-full max-h-80 object-cover rounded-lg"
                  loading="lazy"
                />
              )}

              <div className="flex items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => toggleLike(post.id)}
                  className={cn(
                    'flex items-center gap-1 text-xs transition-colors',
                    post.liked_by_me ? 'text-red-400' : 'text-muted-foreground hover:text-red-400'
                  )}
                  aria-label={post.liked_by_me ? 'Unlike post' : 'Like post'}
                >
                  <Heart className={cn('w-4 h-4', post.liked_by_me && 'fill-current')} />
                  {post.likes_count}
                </button>
                <button
                  type="button"
                  onClick={() => handleExpandComments(post.id)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Show comments"
                >
                  <MessageCircle className="w-4 h-4" />
                  {post.comments_count}
                  {expandedComments === post.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              </div>

              {expandedComments === post.id && (
                <div className="border-t border-border/50 pt-3 space-y-2">
                  {commentLoading === post.id ? (
                    <p className="text-xs text-muted-foreground">Loading comments...</p>
                  ) : commentErrors[post.id] ? (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-destructive">{commentErrors[post.id]}</p>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleExpandComments(post.id)}>
                        Retry
                      </Button>
                    </div>
                  ) : (comments[post.id] || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No comments yet.</p>
                  ) : (
                    (comments[post.id] || []).map(c => (
                      <div key={c.id} className="flex gap-2">
                        <Avatar className="w-6 h-6">
                          <AvatarFallback className="text-[8px] bg-muted">
                            {c.user_name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs">
                            <span className="font-medium">{c.user_name}</span>{' '}
                            <span className="text-muted-foreground">
                              · {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                            </span>
                          </p>
                          <p className="text-xs mt-0.5 break-words">{c.content}</p>
                        </div>
                        {user?.id === c.user_id ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-1 text-muted-foreground"
                            aria-label="Delete comment"
                            onClick={async () => {
                              const ok = await deleteComment(c.id, post.id);
                              if (ok) {
                                setComments(prev => ({
                                  ...prev,
                                  [post.id]: (prev[post.id] || []).filter(item => item.id !== c.id),
                                }));
                              }
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-1 text-muted-foreground"
                            aria-label="Report comment"
                            onClick={() => setReporting({ type: 'comment', id: c.id })}
                          >
                            <Flag className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                  <div className="flex gap-2 pt-1">
                    <Input
                      placeholder="Write a comment..."
                      value={commentDrafts[post.id] || ''}
                      onChange={e => setCommentDrafts(prev => ({ ...prev, [post.id]: e.target.value.slice(0, maxCommentLength) }))}
                      onKeyDown={e => e.key === 'Enter' && handleAddComment(post.id)}
                      className="h-8 text-xs"
                    />
                    <Button size="sm" variant="ghost" onClick={() => handleAddComment(post.id)} aria-label="Send comment">
                      <Send className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}

      <Dialog open={!!editingPost} onOpenChange={open => !open && setEditingPost(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Post</DialogTitle>
          </DialogHeader>
          <Textarea
            value={editingPost?.content || ''}
            onChange={e => setEditingPost(prev => prev ? { ...prev, content: e.target.value.slice(0, maxPostLength) } : null)}
            className="min-h-[100px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingPost(null)}>Cancel</Button>
            <Button onClick={async () => {
              if (editingPost) {
                const ok = await editPost(editingPost.id, editingPost.content);
                if (ok) setEditingPost(null);
              }
            }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingPostId} onOpenChange={open => !open && setDeletingPostId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>This removes the post, its likes, and its comments.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (deletingPostId) await deletePost(deletingPostId);
              setDeletingPostId(null);
            }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!reporting} onOpenChange={open => { if (!open) { setReporting(null); setReportReason(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report content</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Tell us what is wrong with this post or comment."
            value={reportReason}
            onChange={e => setReportReason(e.target.value.slice(0, 500))}
            className="min-h-[90px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReporting(null)}>Cancel</Button>
            <Button onClick={async () => {
              if (!reporting) return;
              const ok = await reportContent(reporting.type, reporting.id, reportReason);
              if (ok) {
                setReporting(null);
                setReportReason('');
              }
            }}>Send report</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
