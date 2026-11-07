import { ListSkeleton } from "@/components/Skeletons";
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Check, X, Eye } from 'lucide-react';

interface CommunitySubmission {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  status: string;
  created_at: string;
  user_id: string;
}

const BuildRequestsManager = () => {
  const [submissions, setSubmissions] = useState<CommunitySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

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
        description: "Failed to fetch build requests",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const updateSubmissionStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('community_submissions')
        .update({ status })
        .eq('id', id);

      if (error) throw error;

      setSubmissions(prev => 
        prev.map(sub => 
          sub.id === id ? { ...sub, status } : sub
        )
      );

      toast({
        title: "Status updated",
        description: `Submission ${status} successfully`,
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: "Failed to update submission status",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <ListSkeleton rows={5} />
        </CardContent>
      </Card>
    );
  }

  const pendingSubmissions = submissions.filter(sub => sub.status === 'pending');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Build Screenshot Requests</CardTitle>
          <CardDescription>
            Review and approve community build screenshot submissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingSubmissions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No pending requests at the moment
            </p>
          ) : (
            <div className="space-y-4">
              {pendingSubmissions.map((submission) => (
                <Card key={submission.id} className="p-4">
                  <div className="flex flex-col md:flex-row gap-4">
                    {submission.image_url && (
                      <img
                        src={submission.image_url}
                        alt={submission.title}
                        className="w-full md:w-48 h-32 object-cover rounded"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold">{submission.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            By: User {submission.user_id.slice(-8)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Submitted: {new Date(submission.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant="secondary">{submission.status}</Badge>
                      </div>
                      {submission.description && (
                        <p className="text-sm mt-2">{submission.description}</p>
                      )}
                      <div className="flex gap-2 mt-4">
                        <Button
                          size="sm"
                          onClick={() => updateSubmissionStatus(submission.id, 'approved')}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => updateSubmissionStatus(submission.id, 'rejected')}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                        {submission.image_url && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(submission.image_url!, '_blank')}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View Full
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All Submissions History */}
      <Card>
        <CardHeader>
          <CardTitle>All Submissions</CardTitle>
          <CardDescription>Complete history of all submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No submissions found
            </p>
          ) : (
            <div className="space-y-2">
              {submissions.map((submission) => (
                <div key={submission.id} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <span className="font-medium">{submission.title}</span>
                    <span className="text-sm text-muted-foreground ml-2">
                      by User {submission.user_id.slice(-8)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={
                        submission.status === 'approved' ? 'default' :
                        submission.status === 'rejected' ? 'destructive' : 'secondary'
                      }
                    >
                      {submission.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(submission.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BuildRequestsManager;