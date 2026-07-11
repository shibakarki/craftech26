import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface LikeButtonProps {
  submissionId: string;
  initialCount?: number;
  size?: 'sm' | 'default';
  className?: string;
}

const LikeButton = ({ submissionId, initialCount = 0, size = 'sm', className }: LikeButtonProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCount(initialCount);
  }, [initialCount]);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setLiked(false);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from('community_submission_likes')
        .select('id')
        .eq('submission_id', submissionId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!cancelled) setLiked(!!data);
    })();
    return () => { cancelled = true; };
  }, [user, submissionId]);

  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast({ title: 'Sign in required', description: 'Sign in to like community builds.' });
      return;
    }
    if (busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    try {
      if (next) {
        const { error } = await supabase
          .from('community_submission_likes')
          .insert({ submission_id: submissionId, user_id: user.id });
        if (error && error.code !== '23505') throw error;
      } else {
        const { error } = await supabase
          .from('community_submission_likes')
          .delete()
          .eq('submission_id', submissionId)
          .eq('user_id', user.id);
        if (error) throw error;
      }
    } catch (err) {
      console.error('Like toggle failed', err);
      setLiked(!next);
      setCount((c) => c + (next ? -1 : 1));
      toast({ title: 'Could not update like', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      onClick={toggle}
      className={cn('gap-1.5 rounded-full', liked && 'text-red-500 hover:text-red-500', className)}
      aria-pressed={liked}
      aria-label={liked ? 'Unlike build' : 'Like build'}
    >
      <Heart className={cn('h-4 w-4', liked && 'fill-current')} />
      <span className="tabular-nums">{count}</span>
    </Button>
  );
};

export default LikeButton;