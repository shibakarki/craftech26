import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import BuildCard from './BuildCard';
import CommentsSection from './CommentsSection';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Build {
  id: string;
  title: string;
  description: string;
  thumbnail_url?: string;
  world_file_url?: string;
  schematic_file_url?: string;
  youtube_link?: string;
  categories: string[];
  tags: string[];
  created_at: string;
}

const FeaturedBuilds = () => {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBuildId, setSelectedBuildId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { toast } = useToast();

  const categories = ["All", "Redstone", "Architecture", "Modern", "Farms", "Decorations"];

  useEffect(() => {
    fetchBuilds();
  }, []);

  const fetchBuilds = async () => {
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(6);

      if (error) throw error;
      setBuilds(data || []);
    } catch (error) {
      console.error('Error fetching builds:', error);
      toast({
        title: "Error loading builds",
        description: "Failed to load featured builds. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenComments = (buildId: string) => {
    setSelectedBuildId(buildId);
  };

  const handleCloseComments = () => {
    setSelectedBuildId(null);
  };

  const filteredBuilds = selectedCategory === 'All' 
    ? builds 
    : builds.filter(build => build.categories.includes(selectedCategory));

  return (
    <section id="builds" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            FEATURED BUILDS
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore our most popular builds, complete with world downloads, schematics, and detailed video tutorials.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {categories.map((category) => (
            <Button
              key={category}
              variant={category === selectedCategory ? "default" : "outline"}
              className="rounded-block hover-lift"
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </Button>
          ))}
        </div>

        {/* Builds Grid */}
        {loading ? (
          <div className="text-center text-muted-foreground">
            Loading featured builds...
          </div>
        ) : filteredBuilds.length === 0 ? (
          <div className="text-center text-muted-foreground">
            {selectedCategory === 'All' 
              ? "No builds available yet. Check back soon!" 
              : `No builds found in the "${selectedCategory}" category.`
            }
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredBuilds.map((build) => (
              <BuildCard 
                key={build.id} 
                build={build} 
                onOpenComments={handleOpenComments}
              />
            ))}
          </div>
        )}

        <div className="text-center mt-12">
          <Button 
            size="lg" 
            variant="outline" 
            className="border-primary text-primary hover:bg-primary hover:text-primary-foreground rounded-block font-bold px-8"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            View All Builds
          </Button>
        </div>
      </div>

      {/* Comments Dialog */}
      <Dialog open={!!selectedBuildId} onOpenChange={handleCloseComments}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Build Comments</DialogTitle>
          </DialogHeader>
          {selectedBuildId && (
            <CommentsSection buildId={selectedBuildId} />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default FeaturedBuilds;