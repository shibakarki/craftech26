import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CommunitySubmissionForm from './CommunitySubmissionForm';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Users, Upload, MessageCircle, Shield, Eye } from "lucide-react";
import { formatDistanceToNow } from 'date-fns';

interface CommunitySubmission {
  id: string;
  title: string;
  description: string;
  image_url: string;
  status: string;
  created_at: string;
  profiles: {
    username: string;
  };
}

const CommunityShowcase = () => {
  const [submissions, setSubmissions] = useState<CommunitySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    members: 0,
    submissions: 0,
    comments: 0
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchSubmissions();
    fetchStats();
  }, []);

  const fetchSubmissions = async () => {
    try {
      // Get approved submissions with user profiles
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('community_submissions')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(6);

      if (submissionsError) throw submissionsError;

      // Get profiles for each submission
      const userIds = submissionsData?.map(sub => sub.user_id) || [];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, username')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // Combine submissions with profiles
      const submissionsWithProfiles = submissionsData?.map(submission => ({
        ...submission,
        profiles: profilesData?.find(profile => profile.user_id === submission.user_id) || { username: 'Anonymous' }
      })) || [];

      setSubmissions(submissionsWithProfiles);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      toast({
        title: "Error loading community builds",
        description: "Failed to load community submissions. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Get member count
      const { count: memberCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get submission count
      const { count: submissionCount } = await supabase
        .from('community_submissions')
        .select('*', { count: 'exact', head: true });

      // Get comment count
      const { count: commentCount } = await supabase
        .from('comments')
        .select('*', { count: 'exact', head: true });

      setStats({
        members: memberCount || 0,
        submissions: submissionCount || 0,
        comments: commentCount || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleSubmissionSuccess = () => {
    fetchSubmissions();
    fetchStats();
    toast({
      title: "Submission received!",
      description: "Thanks for sharing your build! We'll review it soon."
    });
  };

  return (
    <section id="community" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            COMMUNITY SHOWCASE
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            See how our community members have reimagined and improved upon the featured builds. 
            Share your own creations and get featured!
          </p>
        </div>

        {/* Community Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          <div className="text-center">
            <div className="bg-accent/10 rounded-block p-4 mb-3 inline-block">
              <Users className="h-8 w-8 text-accent mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">{stats.members.toLocaleString()}</h3>
            <p className="text-muted-foreground">Community Members</p>
          </div>
          <div className="text-center">
            <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
              <Upload className="h-8 w-8 text-primary mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">{stats.submissions.toLocaleString()}</h3>
            <p className="text-muted-foreground">Submissions</p>
          </div>
          <div className="text-center">
            <div className="bg-accent/10 rounded-block p-4 mb-3 inline-block">
              <MessageCircle className="h-8 w-8 text-accent mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">{stats.comments.toLocaleString()}</h3>
            <p className="text-muted-foreground">Comments</p>
          </div>
          <div className="text-center">
            <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
              <Shield className="h-8 w-8 text-primary mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">100%</h3>
            <p className="text-muted-foreground">Moderated</p>
          </div>
        </div>

        <Tabs defaultValue="showcase" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="showcase">
              <Eye className="h-4 w-4 mr-2" />
              Community Showcase
            </TabsTrigger>
            <TabsTrigger value="submit">
              <Upload className="h-4 w-4 mr-2" />
              Submit Your Build
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="showcase" className="mt-8">
            {loading ? (
              <div className="text-center text-muted-foreground">
                Loading community builds...
              </div>
            ) : submissions.length === 0 ? (
              <div className="text-center text-muted-foreground">
                <div className="bg-primary/5 rounded-lg p-8 inline-block">
                  <h3 className="text-xl font-bold text-primary mb-4">No submissions yet!</h3>
                  <p className="text-muted-foreground mb-6 max-w-md">
                    Be the first to share your amazing build with the community.
                  </p>
                  <Button 
                    size="lg" 
                    className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold px-8"
                    onClick={() => (document.querySelector('[value="submit"]') as HTMLElement)?.click()}
                  >
                    <Upload className="mr-2 h-5 w-5" />
                    Submit Your Build
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {submissions.map((submission) => (
                  <Card 
                    key={submission.id} 
                    className="overflow-hidden hover-lift block-shadow border-0 bg-card-pattern"
                  >
                    {/* Submission Image */}
                    <div className="relative h-40 bg-muted">
                      <img
                        src={submission.image_url}
                        alt={submission.title}
                        className="w-full h-full object-cover pixelated"
                      />
                      <div className="absolute top-3 right-3">
                        <Badge variant="default" className="rounded-block bg-primary text-primary-foreground">
                          Featured
                        </Badge>
                      </div>
                    </div>

                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg font-minecraft">{submission.title}</CardTitle>
                      <CardDescription className="text-sm">
                        by <span className="font-medium text-primary">{submission.profiles.username}</span>
                      </CardDescription>
                    </CardHeader>

                    <CardContent>
                      {submission.description && (
                        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                          {submission.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(submission.created_at), { addSuffix: true })}
                        </span>
                        <Button size="sm" variant="outline" className="rounded-block">
                          View Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="submit" className="mt-8">
            <div className="max-w-2xl mx-auto">
              <CommunitySubmissionForm onSubmissionSuccess={handleSubmissionSuccess} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

export default CommunityShowcase;