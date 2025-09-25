import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Upload, Send } from 'lucide-react';

interface CommunitySubmissionFormProps {
  onSubmissionSuccess?: () => void;
}

const CommunitySubmissionForm = ({ onSubmissionSuccess }: CommunitySubmissionFormProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('image/')) {
        setImage(file);
      } else {
        toast({
          title: "Invalid file type",
          description: "Please select an image file.",
          variant: "destructive"
        });
      }
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user!.id}/${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('community-images')
        .upload(fileName, file);

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('community-images')
        .getPublicUrl(data.path);

      return urlData.publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !image) return;

    setUploading(true);
    try {
      // Upload image first
      const imageUrl = await uploadImage(image);
      if (!imageUrl) {
        throw new Error('Failed to upload image');
      }

      // Create submission
      const { error } = await supabase
        .from('community_submissions')
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            description: description.trim() || null,
            image_url: imageUrl,
            status: 'pending'
          }
        ]);

      if (error) throw error;

      setTitle('');
      setDescription('');
      setImage(null);
      
      toast({
        title: "Submission sent!",
        description: "Your build has been submitted for review. We'll review it soon!"
      });

      onSubmissionSuccess?.();
    } catch (error) {
      console.error('Error submitting:', error);
      toast({
        title: "Error submitting",
        description: "Failed to submit your build. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            <a href="/auth" className="text-accent hover:underline">
              Sign in
            </a>{' '}
            to submit your builds to the community showcase
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Your Build</CardTitle>
        <CardDescription>
          Share your Minecraft creation with the community. All submissions are reviewed before being published.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Build Title *</Label>
            <Input
              id="title"
              placeholder="My Awesome Castle"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Tell us about your build..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Screenshot *</Label>
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              required
            />
            {image && (
              <div className="mt-2">
                <img
                  src={URL.createObjectURL(image)}
                  alt="Preview"
                  className="max-w-full h-32 object-cover rounded border"
                />
              </div>
            )}
          </div>

          <Button type="submit" disabled={uploading || !title.trim() || !image} className="w-full">
            <Send className="h-4 w-4 mr-2" />
            {uploading ? 'Submitting...' : 'Submit Build'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default CommunitySubmissionForm;