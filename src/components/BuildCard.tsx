import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Play, MessageCircle } from 'lucide-react';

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
  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="overflow-hidden border-border hover:shadow-lg transition-shadow">
      {build.thumbnail_url && (
        <div className="aspect-video overflow-hidden">
          <img
            src={build.thumbnail_url}
            alt={build.title}
            className="w-full h-full object-cover"
          />
        </div>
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
          {build.youtube_link && (
            <Button
              size="sm"
              onClick={() => window.open(build.youtube_link, '_blank')}
              className="flex-1"
            >
              <Play className="h-4 w-4 mr-2" />
              Watch Tutorial
            </Button>
          )}
          
          {build.world_file_url && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleDownload(build.world_file_url!, `${build.title}_world.zip`)}
              className="flex-1"
            >
              <Download className="h-4 w-4 mr-2" />
              World
            </Button>
          )}
          
          {build.schematic_file_url && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleDownload(build.schematic_file_url!, `${build.title}_schematic.litematic`)}
              className="flex-1"
            >
              <Download className="h-4 w-4 mr-2" />
              Schematic
            </Button>
          )}
          
          {onOpenComments && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onOpenComments(build.id)}
              className="flex-1"
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Comments
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default BuildCard;