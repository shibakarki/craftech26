import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Upload, Send, X } from 'lucide-react';
import UploadProgressBar from './UploadProgressBar';

interface CommunitySubmissionFormProps {
  onSubmissionSuccess?: () => void;
}

const CommunitySubmissionForm = ({ onSubmissionSuccess }: CommunitySubmissionFormProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const validImages = newFiles.filter(file => file.type.startsWith('image/'));
      
      if (validImages.length !== newFiles.length) {
        toast({
          title: "Invalid file type",
          description: "Please select only image files.",
          variant: "destructive"
        });
      }
      
      if (screenshots.length + validImages.length > 5) {
        toast({
          title: "Too many screenshots",
          description: "You can upload maximum 5 screenshots.",
          variant: "destructive"
        });
        return;
      }
      
      setScreenshots(prev => [...prev, ...validImages]);
    }
  };

  const removeScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  const uploadScreenshots = async (files: File[]): Promise<string[]> => {
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user!.id}/${Date.now()}_${i}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('community-images')
        .upload(fileName, file);

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('community-images')
        .getPublicUrl(data.path);

      urls.push(urlData.publicUrl);
      // Update progress: uploading screenshots is 70% of total
      setUploadProgress(((i + 1) / files.length) * 70);
    }
    return urls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || screenshots.length === 0) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadComplete(false);
    try {
      const screenshotUrls = await uploadScreenshots(screenshots);
      
      setUploadProgress(80);

      const { data: submissionData, error: submissionError } = await supabase
        .from('community_submissions')
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            description: description.trim() || null,
            image_url: screenshotUrls[0],
            status: 'pending'
          }
        ])
        .select()
        .single();

      if (submissionError) throw submissionError;

      setUploadProgress(90);

      const imageRecords = screenshotUrls.map((url, index) => ({
        submission_id: submissionData.id,
        image_url: url,
        display_order: index
      }));

      const { error: imagesError } = await supabase
        .from('community_submission_images')
        .insert(imageRecords);

      if (imagesError) throw imagesError;

      setUploadProgress(100);
      setUploadComplete(true);

      // Wait a moment to show completion
      await new Promise(r => setTimeout(r, 1500));

      setTitle('');
      setDescription('');
      setScreenshots([]);
      setUploadProgress(0);
      setUploadComplete(false);
      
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
        <CardTitle>Submit Your Build Screenshots</CardTitle>
        <CardDescription>
          Share screenshots of your Minecraft creation. Upload 1-5 screenshots for review.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Build Title *</Label>
            <Input id="title" placeholder="My Awesome Castle" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" placeholder="Tell us about your build..." value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[100px]" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="screenshots">Screenshots * (1-5 images)</Label>
            <Input id="screenshots" type="file" accept="image/*" multiple onChange={handleScreenshotChange} disabled={screenshots.length >= 5} />
            <p className="text-sm text-muted-foreground">{screenshots.length}/5 screenshots uploaded</p>
            {screenshots.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                {screenshots.map((screenshot, index) => (
                  <div key={index} className="relative">
                    <img src={URL.createObjectURL(screenshot)} alt={`Screenshot ${index + 1}`} className="w-full h-24 object-cover rounded border" />
                    <Button type="button" variant="destructive" size="sm" className="absolute top-1 right-1 h-6 w-6 p-0" onClick={() => removeScreenshot(index)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {uploading && (
            <UploadProgressBar progress={uploadProgress} isComplete={uploadComplete} label="Uploading screenshots..." />
          )}

          <Button type="submit" disabled={uploading || !title.trim() || screenshots.length === 0} className="w-full">
            <Send className="h-4 w-4 mr-2" />
            {uploading ? 'Submitting...' : 'Submit Screenshots'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default CommunitySubmissionForm;
