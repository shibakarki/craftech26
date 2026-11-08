import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import CommunitySubmissionForm from './CommunitySubmissionForm';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Users, Upload, MessageCircle, Shield } from "lucide-react";

const CommunityShowcase = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    members: 0,
    submissions: 0,
    comments: 0
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Get member count
      const { data: memberCount } = await supabase.rpc('community_member_count');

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
    } finally {
      setLoading(false);
    }
  };

  const handleSubmissionSuccess = () => {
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
             SUBMIT YOUR BUILD
           </h2>
           <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
             Share your Minecraft creation screenshots with the community. 
             Upload 1-5 screenshots and get featured!
           </p>
         </div>

        {/* Community Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          <div className="text-center">
            <div className="bg-accent/10 rounded-block p-4 mb-3 inline-block">
              <Users className="h-8 w-8 text-accent mx-auto" />
            </div>
            {loading ? <Skeleton className="h-8 w-16 mx-auto" /> : <h3 className="text-2xl font-bold text-primary">{stats.members.toLocaleString()}</h3>}
            <p className="text-muted-foreground">Community Members</p>
          </div>
          <div className="text-center">
            <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
              <Upload className="h-8 w-8 text-primary mx-auto" />
            </div>
            {loading ? <Skeleton className="h-8 w-16 mx-auto" /> : <h3 className="text-2xl font-bold text-primary">{stats.submissions.toLocaleString()}</h3>}
            <p className="text-muted-foreground">Submissions</p>
          </div>
          <div className="text-center">
            <div className="bg-accent/10 rounded-block p-4 mb-3 inline-block">
              <MessageCircle className="h-8 w-8 text-accent mx-auto" />
            </div>
            {loading ? <Skeleton className="h-8 w-16 mx-auto" /> : <h3 className="text-2xl font-bold text-primary">{stats.comments.toLocaleString()}</h3>}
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

        {/* Submission Form */}
        <div className="max-w-2xl mx-auto">
          <CommunitySubmissionForm onSubmissionSuccess={handleSubmissionSuccess} />
        </div>
      </div>
    </section>
  );
};

export default CommunityShowcase;