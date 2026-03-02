import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageCircle, Heart, Clock, ChevronDown, Reply, X, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { toast } from '@/hooks/use-toast';

type Comment = {
  id: string;
  build_id: string;
  content: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  username: string | null;
  like_count: number;
  is_liked: boolean;
  replies?: Comment[];
};

interface CommentSystemProps {
  buildId: string;
}

const INITIAL_COMMENTS_SHOWN = 3;

const CommentSystem = ({ buildId }: CommentSystemProps) => {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [likingCommentId, setLikingCommentId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<{ id: string; username: string } | null>(null);
  const [replyContent, setReplyContent] = useState('');

  useEffect(() => {
    loadComments();
  }, [buildId, user]);

  const loadComments = async () => {
    try {
      // Get comments with usernames
      const { data: commentsData, error: commentsError } = await supabase
        .from('comments_with_usernames')
        .select('*')
        .eq('build_id', buildId)
        .order('created_at', { ascending: false });

      if (commentsError) throw commentsError;

      const commentIds = commentsData?.map(c => c.id) || [];
      
      let likeCounts: Record<string, number> = {};
      let userLikes: Set<string> = new Set();

      if (commentIds.length > 0) {
        const { data: likesData } = await supabase
          .from('comment_likes')
          .select('comment_id, user_id')
          .in('comment_id', commentIds);

        if (likesData) {
          likesData.forEach(like => {
            likeCounts[like.comment_id] = (likeCounts[like.comment_id] || 0) + 1;
            if (user && like.user_id === user.id) {
              userLikes.add(like.comment_id);
            }
          });
        }
      }

      // Process comments with likes and organize into tree structure
      const commentsWithLikes = commentsData?.map(comment => ({
        ...comment,
        like_count: likeCounts[comment.id] || 0,
        is_liked: userLikes.has(comment.id),
        replies: [] as Comment[]
      })) || [];

      // Organize into parent/child structure
      const commentMap = new Map<string, Comment>();
      const rootComments: Comment[] = [];

      commentsWithLikes.forEach(comment => {
        commentMap.set(comment.id, comment);
      });

      commentsWithLikes.forEach(comment => {
        if (comment.parent_id && commentMap.has(comment.parent_id)) {
          const parent = commentMap.get(comment.parent_id)!;
          parent.replies = parent.replies || [];
          parent.replies.push(comment);
        } else if (!comment.parent_id) {
          rootComments.push(comment);
        }
      });

      // Sort replies by created_at ascending (oldest first)
      rootComments.forEach(comment => {
        if (comment.replies) {
          comment.replies.sort((a, b) => 
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        }
      });

      setComments(rootComments);
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (parentId?: string) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to post comments",
        variant: "destructive",
      });
      return;
    }

    const content = parentId ? replyContent : newComment;
    if (!content.trim()) return;

    try {
      setSubmitting(true);
      const { error } = await supabase
        .from('comments')
        .insert([{
          content: content.trim(),
          user_id: user.id,
          build_id: buildId,
          parent_id: parentId || null
        }]);

      if (error) throw error;

      if (parentId) {
        setReplyContent('');
        setReplyingTo(null);
      } else {
        setNewComment('');
      }
      
      await loadComments();
      toast({
        title: parentId ? "Reply posted" : "Comment posted",
        description: "Your comment has been added successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to post comment",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (commentId: string, isLiked: boolean) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to like comments",
        variant: "destructive",
      });
      return;
    }

    setLikingCommentId(commentId);

    try {
      if (isLiked) {
        await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', user.id);
      } else {
        await supabase
          .from('comment_likes')
          .insert({ comment_id: commentId, user_id: user.id });
      }

      // Optimistically update UI for both root comments and replies
      setComments(prev => prev.map(c => {
        if (c.id === commentId) {
          return { 
            ...c, 
            is_liked: !isLiked, 
            like_count: isLiked ? c.like_count - 1 : c.like_count + 1 
          };
        }
        if (c.replies) {
          return {
            ...c,
            replies: c.replies.map(r => 
              r.id === commentId 
                ? { ...r, is_liked: !isLiked, like_count: isLiked ? r.like_count - 1 : r.like_count + 1 }
                : r
            )
          };
        }
        return c;
      }));
    } catch (error) {
      console.error('Error toggling like:', error);
    } finally {
      setLikingCommentId(null);
    }
  };

  const handleAdminDeleteComment = async (commentId: string) => {
    if (!isAdmin) return;
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Comment deleted', description: 'The comment has been removed.' });
    await loadComments();
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 24 * 7) return `${Math.floor(diffInHours / 24)}d ago`;
    return date.toLocaleDateString();
  };

  const displayedComments = showAllComments 
    ? comments 
    : comments.slice(0, INITIAL_COMMENTS_SHOWN);

  const hasMoreComments = comments.length > INITIAL_COMMENTS_SHOWN;

  const renderComment = (comment: Comment, isReply = false) => (
    <div key={comment.id} className={`space-y-1.5 ${isReply ? 'ml-6 sm:ml-8 pl-3 sm:pl-4 border-l-2 border-border/50' : ''}`}>
      {/* Username */}
      <span className="text-xs font-medium text-primary">
        @{comment.username || 'Anonymous'}
      </span>
      
      {/* Comment Content */}
      <p className="text-sm leading-relaxed">
        {comment.content}
      </p>
      
      {/* Meta & Actions Row */}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {formatTimeAgo(comment.created_at)}
        </span>
        
        <button
          onClick={() => handleToggleLike(comment.id, comment.is_liked)}
          disabled={likingCommentId === comment.id}
          className={`flex items-center gap-1 hover:text-red-500 transition-colors ${
            comment.is_liked ? 'text-red-500' : ''
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${comment.is_liked ? 'fill-red-500' : ''}`} />
          {comment.like_count > 0 && <span>{comment.like_count}</span>}
        </button>

        {!isReply && user && (
          <button
            onClick={() => setReplyingTo({ id: comment.id, username: comment.username || 'Anonymous' })}
            className="flex items-center gap-1 hover:text-primary transition-colors"
          >
            <Reply className="w-3.5 h-3.5" />
            Reply
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => handleAdminDeleteComment(comment.id)}
            className="flex items-center gap-1 hover:text-destructive transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        )}
      </div>

      {/* Reply Form */}
      {replyingTo?.id === comment.id && (
        <div className="mt-2 space-y-2 bg-muted/30 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Replying to @{replyingTo.username}
            </span>
            <button onClick={() => setReplyingTo(null)}>
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
          <Textarea
            placeholder="Write your reply..."
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            rows={2}
            className="text-sm resize-none"
          />
          <div className="flex justify-end gap-2">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setReplyingTo(null)}
            >
              Cancel
            </Button>
            <Button 
              size="sm"
              onClick={() => handleSubmitComment(comment.id)}
              disabled={!replyContent.trim() || submitting}
            >
              {submitting ? 'Posting...' : 'Reply'}
            </Button>
          </div>
        </div>
      )}

      {/* Nested Replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-3 space-y-3">
          {comment.replies.map(reply => renderComment(reply, true))}
        </div>
      )}
    </div>
  );

  return (
    <Card>
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          {comments.length} Comments
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 sm:space-y-5">
        {/* Comment Form - Prioritized at top */}
        <div className="space-y-2 sm:space-y-3">
          <Textarea
            placeholder={user ? "Add a comment..." : "Sign in to post comments"}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={!user}
            rows={2}
            className="text-sm resize-none"
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              {newComment.length}/500
            </span>
            <Button 
              onClick={() => handleSubmitComment()}
              disabled={!user || !newComment.trim() || submitting || newComment.length > 500}
              size="sm"
            >
              {submitting ? 'Posting...' : 'Comment'}
            </Button>
          </div>
        </div>

        {/* Comments List */}
        {loading ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            Loading comments...
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <MessageCircle className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No comments yet. Be the first!</p>
          </div>
        ) : (
          <div className="space-y-4 sm:space-y-5">
            {displayedComments.map(comment => renderComment(comment))}

            {/* Read More Comments Button */}
            {hasMoreComments && !showAllComments && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllComments(true)}
                className="w-full text-xs"
              >
                <ChevronDown className="w-4 h-4 mr-1" />
                Read {comments.length - INITIAL_COMMENTS_SHOWN} more comments
              </Button>
            )}

            {showAllComments && hasMoreComments && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllComments(false)}
                className="w-full text-xs"
              >
                Show less
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CommentSystem;