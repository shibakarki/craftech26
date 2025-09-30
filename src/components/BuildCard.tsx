import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Download, Play, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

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

interface BuildCardProps {
  build: Build;
  onOpenComments?: (buildId: string) => void;
}

const BuildCard = ({ build, onOpenComments }: BuildCardProps) => {
  const navigate = useNavigate();

  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Don't navigate if clicking on buttons or interactive elements
    if ((e.target as HTMLElement).closest('button, [role="button"], a')) {
      return;
    }
    navigate(`/build/${build.id}`);
  };

  return (
    <Card className="overflow-hidden border-border hover:shadow-lg transition-shadow cursor-pointer" onClick={handleCardClick}>
      {build.thumbnail_url && (
        <Dialog>
          <DialogTrigger asChild>
            <div className="aspect-video overflow-hidden cursor-pointer hover:opacity-90 transition-opacity">
              <img
                src={build.thumbnail_url}
                alt={build.title}
                className="w-full h-full object-cover"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </DialogTrigger>
          <DialogContent className="max-w-4xl">
            <img
              src={build.thumbnail_url}
              alt={build.title}
              className="w-full h-auto rounded-lg"
            />
          </DialogContent>
        </Dialog>
      )}
      
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{build.title}</CardTitle>
            <CardDescription className="mt-2">
              {build.description}
            </CardDescription>
          </div>
        </div>
        
        {(build.categories.length > 0 || build.tags.length > 0) && (
          <div className="flex flex-wrap gap-1 mt-3">
            {build.categories.map((category) => (
              <Badge key={category} variant="secondary">
                {category}
              </Badge>
            ))}
            {build.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {/* Show download buttons only if build has downloadable files */}
          {(build.youtube_link || build.world_file_url || build.schematic_file_url) && (
            <>
              {build.youtube_link && (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(build.youtube_link, '_blank');
                  }}
                  className="flex-1"
                >
                  <Play className="icon-hover h-4 w-4 mr-2" />
                  Watch Tutorial
                </Button>
              )}
              
              {build.world_file_url && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(build.world_file_url!, `${build.title}_world.zip`);
                  }}
                  className="flex-1"
                >
                  <Download className="icon-hover h-4 w-4 mr-2" />
                  World
                </Button>
              )}
              
              {build.schematic_file_url && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(build.schematic_file_url!, `${build.title}_schematic.litematic`);
                  }}
                  className="flex-1"
                >
                  <Download className="icon-hover h-4 w-4 mr-2" />
                  Schematic
                </Button>
              )}
            </>
          )}
          
          {/* Show showcase label for builds without downloads */}
          {!build.youtube_link && !build.world_file_url && !build.schematic_file_url && (
            <div className="w-full text-center py-2">
              <Badge variant="secondary" className="text-xs">
                🏗️ Community Showcase
              </Badge>
            </div>
          )}
          
          {onOpenComments && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onOpenComments(build.id);
              }}
              className="flex-1"
            >
              <MessageCircle className="icon-hover h-4 w-4 mr-2" />
              Comments
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default BuildCard;