import { useState, useEffect } from 'react';
import { ListSkeleton } from '@/components/Skeletons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, X, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { useAuth } from '@/hooks/useAuth';
import { requiresIndependentApproval } from '@/lib/communityModeration';

type CommunitySubmission = Tables<'community_submissions'>;

export const CommunityManager = () => {
  const [submissions, setSubmissions] = useState<CommunitySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('community_submissions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSubmissions(data || []);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      toast({
        title: "Error",
        description: "Failed to fetch community submissions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateSubmissionStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('community_submissions')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Submission ${status} successfully`,
      });

      fetchSubmissions();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || `Failed to ${status} submission`,
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <ListSkeleton rows={5} />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Community Submissions</h3>
        <div className="flex gap-2 text-sm text-muted-foreground">
          <span>Total: {submissions.length}</span>
          <span>Pending: {submissions.filter(s => s.status === 'pending').length}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {submissions.map((submission) => (
          <Card key={submission.id} className="bg-card border-0 block-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <CardTitle className="text-lg">{submission.title}</CardTitle>
                    <Badge className={getStatusColor(submission.status)}>
                      {submission.status}
                    </Badge>
                  </div>
                  {submission.description && (
                    <p className="text-sm text-muted-foreground">
                      {submission.description}
                    </p>
                  )}
                </div>
                
                {submission.status === 'pending' && (
                  <div className="ml-4 flex flex-col items-end gap-2">
                    {requiresIndependentApproval(submission.user_id, user?.id) && (
                      <p className="max-w-48 text-right text-xs text-muted-foreground">
                        Another admin must approve your submission.
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label="Approve submission"
                        title={requiresIndependentApproval(submission.user_id, user?.id) ? 'Another admin must approve your submission' : 'Approve submission'}
                        disabled={requiresIndependentApproval(submission.user_id, user?.id)}
                        onClick={() => updateSubmissionStatus(submission.id, 'approved')}
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label="Reject submission"
                        title="Reject submission"
                        onClick={() => updateSubmissionStatus(submission.id, 'rejected')}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-3">
                {submission.image_url && (
                  <div className="relative">
                    <img
                      src={submission.image_url}
                      alt={submission.title}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      className="absolute top-2 right-2"
                      onClick={() => window.open(submission.image_url!, '_blank')}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                  <div>
                    <span className="font-medium">Submitted:</span>{' '}
                    {new Date(submission.created_at).toLocaleDateString()}
                  </div>
                  <div>
                    <span className="font-medium">User ID:</span>{' '}
                    {submission.user_id.slice(0, 8)}...
                  </div>
                </div>

                {submission.status !== 'pending' && (
                  <div className="text-xs text-muted-foreground">
                    Updated: {new Date(submission.updated_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {submissions.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            No community submissions found.
          </CardContent>
        </Card>
      )}
    </div>
  );
};