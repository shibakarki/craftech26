import { useState, useEffect } from 'react';
import { ListSkeleton } from '@/components/Skeletons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface CommentWithProfile {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  build_id: string;
  user_id: string;
  profiles?: {
    username: string;
  } | null;
  builds?: {
    title: string;
  } | null;
}

export const CommentsManager = () => {
  const [comments, setComments] = useState<CommentWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    try {
      const { data: commentsData, error } = await supabase
        .from('comments')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch related profiles and builds separately
      const commentsWithDetails = await Promise.all(
        (commentsData || []).map(async (comment) => {
          const [profileResult, buildResult] = await Promise.all([
            supabase.from('profiles').select('username').eq('user_id', comment.user_id).single(),
            supabase.from('builds').select('title').eq('id', comment.build_id).single()
          ]);

          return {
            ...comment,
            profiles: profileResult.data ? { username: profileResult.data.username } : null,
            builds: buildResult.data ? { title: buildResult.data.title } : null,
          };
        })
      );

      setComments(commentsWithDetails);
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast({
        title: "Error",
        description: "Failed to fetch comments",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Comment deleted successfully",
      });

      fetchComments();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete comment",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <ListSkeleton rows={5} avatar />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Comments Management</h3>
        <div className="text-sm text-muted-foreground">
          Total Comments: {comments.length}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {comments.map((comment) => (
          <Card key={comment.id} className="bg-card border-0 block-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">
                      {comment.profiles?.username || 'Unknown User'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      on "{comment.builds?.title || 'Unknown Build'}"
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(comment.created_at).toLocaleString()}
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(`/?build=${comment.build_id}`, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteComment(comment.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="bg-muted/30 rounded-lg p-3">
                <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
              </div>
              
              {comment.created_at !== comment.updated_at && (
                <div className="text-xs text-muted-foreground mt-2">
                  Edited: {new Date(comment.updated_at).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {comments.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            No comments found.
          </CardContent>
        </Card>
      )}
    </div>
  );
};