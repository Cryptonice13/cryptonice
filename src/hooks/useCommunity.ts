import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

export interface CommunityPost {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  content: string;
  image_url: string | null;
  post_type: string;
  asset_symbol: string | null;
  signal: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  liked_by_me?: boolean;
}

export interface CommunityComment {
  id: string;
  user_id: string;
  post_id: string;
  user_name: string;
  content: string;
  created_at: string;
}

const MAX_POST_LENGTH = 1000;
const MAX_COMMENT_LENGTH = 500;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function useCommunity() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: postsData, error: postsError } = await supabase
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (postsError) {
      console.error('Error fetching posts:', postsError);
      setError('We could not load the feed. Please try again.');
      setLoading(false);
      return;
    }

    if (!user || !postsData) {
      setPosts((postsData as CommunityPost[]) || []);
      setLoading(false);
      return;
    }

    const { data: likes, error: likesError } = await supabase
      .from('community_likes')
      .select('post_id')
      .eq('user_id', user.id);

    if (likesError) {
      console.error('Error fetching likes:', likesError);
    }

    const likedPostIds = new Set(likes?.map(l => l.post_id) || []);

    setPosts(
      (postsData as CommunityPost[]).map(p => ({
        ...p,
        liked_by_me: likedPostIds.has(p.id),
      }))
    );
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const createPost = async (
    content: string,
    imageFile?: File | null,
    postType: string = 'general',
    assetSymbol?: string,
    signal?: string
  ): Promise<boolean> => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to post.', variant: 'destructive' });
      return false;
    }

    const trimmed = content.trim();
    if (!trimmed) return false;
    if (trimmed.length > MAX_POST_LENGTH) {
      toast({ title: 'Post is too long', description: `Keep posts under ${MAX_POST_LENGTH} characters.`, variant: 'destructive' });
      return false;
    }

    let imageUrl: string | null = null;

    if (imageFile) {
      if (!imageFile.type.startsWith('image/')) {
        toast({ title: 'Images only', description: 'Attach a PNG, JPG, or similar image.', variant: 'destructive' });
        return false;
      }
      if (imageFile.size > MAX_IMAGE_BYTES) {
        toast({ title: 'Image is too large', description: 'Use an image smaller than 5 MB.', variant: 'destructive' });
        return false;
      }

      const filePath = `${user.id}/${Date.now()}_${imageFile.name}`;
      const { error: uploadError } = await supabase.storage
        .from('community-images')
        .upload(filePath, imageFile);

      if (uploadError) {
        toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' });
        return false;
      }

      const { data: urlData } = supabase.storage
        .from('community-images')
        .getPublicUrl(filePath);
      imageUrl = urlData.publicUrl;
    }

    const userName = user.user_metadata?.name || user.email?.split('@')[0] || 'Anonymous';

    const { error: insertError } = await supabase.from('community_posts').insert({
      user_id: user.id,
      user_name: userName,
      user_avatar: user.user_metadata?.avatar_url || null,
      content: trimmed,
      image_url: imageUrl,
      post_type: postType,
      asset_symbol: assetSymbol || null,
      signal: signal || null,
    });

    if (insertError) {
      toast({ title: 'Post failed', description: insertError.message, variant: 'destructive' });
      return false;
    }

    toast({ title: 'Post created' });
    await fetchPosts();
    return true;
  };

  const toggleLike = async (postId: string): Promise<void> => {
    if (!user) return;

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const liked = !!post.liked_by_me;
    setPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? {
              ...p,
              liked_by_me: !liked,
              likes_count: Math.max(0, p.likes_count + (liked ? -1 : 1)),
            }
          : p
      )
    );

    const { error: likeError } = liked
      ? await supabase.from('community_likes').delete().eq('user_id', user.id).eq('post_id', postId)
      : await supabase.from('community_likes').insert({ user_id: user.id, post_id: postId });

    if (likeError) {
      setPosts(prev =>
        prev.map(p =>
          p.id === postId
            ? {
                ...p,
                liked_by_me: liked,
                likes_count: Math.max(0, p.likes_count + (liked ? 1 : -1)),
              }
            : p
        )
      );
      toast({ title: 'Could not update like', description: likeError.message, variant: 'destructive' });
    }
  };

  const fetchComments = async (postId: string): Promise<CommunityComment[]> => {
    const { data, error: commentsError } = await supabase
      .from('community_comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (commentsError) {
      console.error('Error fetching comments:', commentsError);
      throw new Error('We could not load comments.');
    }
    return (data as CommunityComment[]) || [];
  };

  const addComment = async (postId: string, content: string): Promise<boolean> => {
    if (!user) return false;
    const trimmed = content.trim();
    if (!trimmed) return false;
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      toast({ title: 'Comment is too long', description: `Keep comments under ${MAX_COMMENT_LENGTH} characters.`, variant: 'destructive' });
      return false;
    }

    const userName = user.user_metadata?.name || user.email?.split('@')[0] || 'Anonymous';

    const { error: commentError } = await supabase.from('community_comments').insert({
      user_id: user.id,
      post_id: postId,
      user_name: userName,
      content: trimmed,
    });

    if (commentError) {
      toast({ title: 'Comment failed', description: commentError.message, variant: 'destructive' });
      return false;
    }

    setPosts(prev =>
      prev.map(p =>
        p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p
      )
    );
    return true;
  };

  const deleteComment = async (commentId: string, postId: string): Promise<boolean> => {
    if (!user) return false;
    const { error: deleteError } = await supabase
      .from('community_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);

    if (deleteError) {
      toast({ title: 'Could not delete comment', description: deleteError.message, variant: 'destructive' });
      return false;
    }

    setPosts(prev =>
      prev.map(p =>
        p.id === postId ? { ...p, comments_count: Math.max(0, p.comments_count - 1) } : p
      )
    );
    return true;
  };

  const deletePost = async (postId: string): Promise<boolean> => {
    if (!user) return false;
    const { error: deleteError } = await supabase
      .from('community_posts')
      .delete()
      .eq('id', postId)
      .eq('user_id', user.id);

    if (deleteError) {
      toast({ title: 'Delete failed', description: deleteError.message, variant: 'destructive' });
      return false;
    }

    setPosts(prev => prev.filter(p => p.id !== postId));
    toast({ title: 'Post deleted' });
    return true;
  };

  const editPost = async (postId: string, newContent: string): Promise<boolean> => {
    if (!user) return false;
    const trimmed = newContent.trim();
    if (!trimmed) {
      toast({ title: 'Post cannot be empty', variant: 'destructive' });
      return false;
    }
    const { error: editError } = await supabase
      .from('community_posts')
      .update({ content: trimmed })
      .eq('id', postId)
      .eq('user_id', user.id);

    if (editError) {
      toast({ title: 'Edit failed', description: editError.message, variant: 'destructive' });
      return false;
    }

    setPosts(prev =>
      prev.map(p => (p.id === postId ? { ...p, content: trimmed } : p))
    );
    toast({ title: 'Post updated' });
    return true;
  };

  const reportContent = async (
    targetType: 'post' | 'comment' | 'user',
    targetId: string,
    reason: string,
  ): Promise<boolean> => {
    if (!user) return false;
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      toast({ title: 'Add a short reason', variant: 'destructive' });
      return false;
    }

    const { error: reportError } = await (supabase as any).from('community_reports').insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId,
      reason: trimmed,
    });

    if (reportError) {
      const missingTable = String(reportError.message || '').toLowerCase().includes('community_reports')
        || reportError.code === '42P01'
        || reportError.code === 'PGRST205';
      toast({
        title: 'Could not send report',
        description: missingTable
          ? 'Reporting is not available until the community reports table is added.'
          : reportError.message,
        variant: 'destructive',
      });
      return false;
    }

    toast({ title: 'Report sent', description: 'Thanks. We will review this content.' });
    return true;
  };

  return {
    posts,
    loading,
    error,
    createPost,
    toggleLike,
    fetchComments,
    addComment,
    deleteComment,
    deletePost,
    editPost,
    reportContent,
    refetch: fetchPosts,
    maxPostLength: MAX_POST_LENGTH,
    maxCommentLength: MAX_COMMENT_LENGTH,
  };
}
