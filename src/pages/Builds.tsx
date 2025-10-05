import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Video, FileText, Search, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites } from '@/hooks/useFavorites';
import { toast } from '@/hooks/use-toast';

interface Build {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  world_file_url?: string;
  schematic_file_url?: string;
  youtube_link?: string;
  tags: string[];
  categories: string[];
  created_at: string;
}

const Builds = () => {
  const { user } = useAuth();
  const { favorites, toggleFavorite } = useFavorites();
  const [builds, setBuilds] = useState<Build[]>([]);
  const [filteredBuilds, setFilteredBuilds] = useState<Build[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  const allCategories = Array.from(
    new Set(builds.flatMap(build => build.categories || []))
  );

  useEffect(() => {
    fetchBuilds();
  }, []);

  const fetchBuilds = async () => {
    try {
      const { data, error } = await supabase
        .from('builds')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBuilds(data || []);
      setFilteredBuilds(data || []);
    } catch (error) {
      console.error('Error fetching builds:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = builds;
    
    if (searchTerm) {
      filtered = filtered.filter(build =>
        build.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        build.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        build.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(build =>
        build.categories?.includes(selectedCategory)
      );
    }
    
    setFilteredBuilds(filtered);
  }, [searchTerm, selectedCategory, builds]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-primary font-minecraft mb-4">
            MINECRAFT BUILDS
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Browse our collection of amazing Minecraft builds. Download schematics, world files, and watch video tutorials.
          </p>
        </div>

        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="text"
                placeholder="Search builds..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {allCategories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-muted-foreground">Loading builds...</div>
          </div>
        ) : filteredBuilds.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No builds found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBuilds.map((build) => (
              <Card key={build.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <Link to={`/build/${build.id}`}>
                  <div className="aspect-video relative overflow-hidden bg-muted">
                    <img
                      src={build.thumbnail_url || '/placeholder.svg'}
                      alt={build.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                </Link>
                <CardHeader>
                  <CardTitle className="font-minecraft text-lg">
                    <Link to={`/build/${build.id}`} className="hover:text-primary transition-colors">
                      {build.title}
                    </Link>
                  </CardTitle>
                  {build.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {build.description}
                    </p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap gap-2 flex-1">
                      {build.tags && build.tags.slice(0, 3).map((tag, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    {user && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          toggleFavorite(build.id);
                        }}
                        className="ml-2"
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            favorites.includes(build.id)
                              ? 'fill-red-500 text-red-500'
                              : 'text-muted-foreground'
                          }`}
                        />
                      </Button>
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    {build.schematic_file_url && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        asChild
                      >
                        <a href={build.schematic_file_url} download target="_blank" rel="noopener noreferrer">
                          <FileText className="h-4 w-4 mr-2" />
                          Download Schematic
                        </a>
                      </Button>
                    )}
                    
                    {build.world_file_url && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        asChild
                      >
                        <a href={build.world_file_url} download target="_blank" rel="noopener noreferrer">
                          <Download className="h-4 w-4 mr-2" />
                          Download World
                        </a>
                      </Button>
                    )}
                    
                    {build.youtube_link && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        asChild
                      >
                        <a href={build.youtube_link} target="_blank" rel="noopener noreferrer">
                          <Video className="h-4 w-4 mr-2" />
                          Watch Tutorial
                        </a>
                      </Button>
                    )}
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

export default Builds;
