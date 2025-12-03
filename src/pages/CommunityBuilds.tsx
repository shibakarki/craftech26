import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { User } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import ImageViewer from '@/components/SubmissionImageViewer';
import { AdBanner, AdInFeed } from '@/components/ads';

interface SubmissionImage {
  id: string;
  image_url: string;
  display_order: number;
}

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
  images?: SubmissionImage[];
}

const CommunityBuilds = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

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
        const submissionIds = submissionsData.map(s => s.id);
        const userIds = submissionsData.map(s => s.user_id);
        
        // Fetch profiles
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, username')
          .in('user_id', userIds);

        // Fetch all images for these submissions
        const { data: imagesData } = await supabase
          .from('community_submission_images')
          .select('id, submission_id, image_url, display_order')
          .in('submission_id', submissionIds)
          .order('display_order', { ascending: true });

        const profilesMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);
        const imagesMap = new Map<string, SubmissionImage[]>();
        
        imagesData?.forEach(img => {
          if (!imagesMap.has(img.submission_id)) {
            imagesMap.set(img.submission_id, []);
          }
          imagesMap.get(img.submission_id)?.push({
            id: img.id,
            image_url: img.image_url,
            display_order: img.display_order
          });
        });
        
        const enrichedData = submissionsData.map(submission => ({
          ...submission,
          profiles: profilesMap.get(submission.user_id),
          images: imagesMap.get(submission.id) || []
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

        {/* Top Banner Ad */}
        <div className="mb-8 rounded-lg overflow-hidden bg-muted/30 p-2">
          <AdBanner adSlot="YOUR_BANNER_SLOT" className="rounded-lg" />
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
            {submissions.map((submission, index) => {
              const displayImage = submission.images && submission.images.length > 0 
                ? submission.images[0].image_url 
                : submission.image_url;
              const imageCount = submission.images?.length || 1;
              
              return (
                <>
                  <Card key={submission.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div 
                      className="aspect-video relative overflow-hidden bg-muted cursor-pointer group"
                      onClick={() => setSelectedImageIndex(index)}
                    >
                      <img
                        src={displayImage}
                        alt={submission.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                        <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity font-semibold">
                          Click to expand
                        </span>
                      </div>
                      {imageCount > 1 && (
                        <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-semibold">
                          {imageCount} images
                        </div>
                      )}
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
                  {/* Insert in-feed ad after every 8 submissions */}
                  {(index + 1) % 8 === 0 && index !== submissions.length - 1 && (
                    <div key={`ad-${index}`} className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 bg-muted/20 rounded-lg p-3">
                      <AdInFeed adSlot="YOUR_INFEED_SLOT" className="rounded-lg" />
                    </div>
                  )}
                </>
              );
            })}
          </div>
        )}
      </main>

      <Dialog open={selectedImageIndex !== null} onOpenChange={() => setSelectedImageIndex(null)}>
        <DialogContent className="max-w-[90vw] max-h-[90vh] p-0 border-0 [&>button]:text-white [&>button]:hover:text-white [&>button]:hover:bg-white/20">
          <ImageViewer 
            submission={selectedImageIndex !== null ? submissions[selectedImageIndex] : null}
            onClose={() => setSelectedImageIndex(null)}
          />
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default CommunityBuilds;
