import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { User } from 'lucide-react';

interface Submission {
  id: string;
  title: string;
  description: string;
  image_url: string;
  user_id: string;
  created_at: string;
  profiles?: {
    username: string;
  };
}

const CommunityBuilds = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllSubmissions();
  }, []);

  const fetchAllSubmissions = async () => {
    try {
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('community_submissions')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (submissionsError) throw submissionsError;

      if (submissionsData && submissionsData.length > 0) {
        const userIds = submissionsData.map(s => s.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, username')
          .in('user_id', userIds);

        const profilesMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);
        
        const enrichedData = submissionsData.map(submission => ({
          ...submission,
          profiles: profilesMap.get(submission.user_id)
        }));

        setSubmissions(enrichedData);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold font-minecraft text-primary mb-4">
            COMMUNITY BUILD IDEAS
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse all the amazing builds shared by our community members
          </p>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Loading builds...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">No community builds yet. Be the first to share!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {submissions.map((submission) => (
              <Card key={submission.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-video relative overflow-hidden bg-muted">
                  <img
                    src={submission.image_url}
                    alt={submission.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <CardContent className="p-4">
                  <h3 className="font-bold text-lg mb-2 line-clamp-1">{submission.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {submission.description}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <User className="h-3 w-3" />
                    <span>by {submission.profiles?.username || 'Anonymous'}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-2">
                    {new Date(submission.created_at).toLocaleDateString()}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CommunityBuilds;
