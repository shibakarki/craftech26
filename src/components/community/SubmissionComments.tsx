import { useEffect, useState } from 'react';
import { ListSkeleton } from '@/components/Skeletons';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { useToast } from '@/hooks/use-toast';

interface CommentRow {
  id: string;
  content: string;
  created_at: string;
  user_id: string | null;
  username: string | null;
}

interface SubmissionCommentsProps {
  submissionId: string;
  onCountChange?: (count: number) => void;
}

const SubmissionComments = ({ submissionId, onCountChange }: SubmissionCommentsProps) => {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);

  const fetchComments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('community_submission_comments_with_usernames')
      .select('id, content, created_at, user_id, username')
      .eq('submission_id', submissionId)
      .order('created_at', { ascending: false });
    if (error) console.error(error);
    const rows = (data || []) as CommentRow[];
    setComments(rows);
    onCountChange?.(rows.length);
    setLoading(false);
  };

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submissionId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !text.trim()) return;
    setPosting(true);
    try {
      const { error } = await supabase
        .from('community_submission_comments')
        .insert({ submission_id: submissionId, user_id: user.id, content: text.trim() });
      if (error) throw error;
      setText('');
      await fetchComments();
    } catch (err) {
      console.error(err);
      toast({ title: 'Could not post comment', variant: 'destructive' });
    } finally {
      setPosting(false);
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase
      .from('community_submission_comments')
      .delete()
      .eq('id', id);
    if (error) {
      toast({ title: 'Could not delete', variant: 'destructive' });
      return;
    }
    await fetchComments();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4" />
        <h3 className="text-sm font-semibold">Comments ({comments.length})</h3>
      </div>

      {user ? (
        <form onSubmit={submit} className="space-y-2">
          <Textarea
            placeholder="Share your thoughts on this build..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-[70px]"
            maxLength={2000}
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={posting || !text.trim()}>
              <Send className="mr-1.5 h-3.5 w-3.5" />
              {posting ? 'Posting…' : 'Post comment'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          <a href="/auth" className="underline">Sign in</a> to join the conversation.
        </p>
      )}

      <div className="space-y-3">
        {loading ? (
          <ListSkeleton rows={3} avatar />
        ) : comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No comments yet. Be the first!</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="flex gap-3 rounded-lg border bg-card/50 p-3">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback>{(c.username || 'A').charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">@{c.username || 'Anonymous'}</span>
                  <span>· {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.content}</p>
              </div>
              {(user?.id === c.user_id || isAdmin) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => remove(c.id)}
                  aria-label="Delete comment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SubmissionComments;