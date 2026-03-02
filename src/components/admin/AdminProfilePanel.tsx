import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import {
  Shield, Check, X, Edit, Eye, EyeOff, FileText, Clock,
  Image as ImageIcon, Upload, Trash2, Bell, MessageCircle,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdminActivity } from '@/hooks/useAdminActivity';
import { useFileUpload } from '@/hooks/useFileUpload';
import { toast } from '@/hooks/use-toast';
import ConfirmationDialog from './ConfirmationDialog';
import type { Tables } from '@/integrations/supabase/types';

type Build = Tables<'builds'>;
type CommunitySubmission = Tables<'community_submissions'>;

const AdminProfilePanel = () => {
  const { user } = useAuth();
  const { activities, loading: activitiesLoading, logActivity, fetchActivities } = useAdminActivity();
  const { uploadFile, uploading } = useFileUpload();

  const [submissions, setSubmissions] = useState<CommunitySubmission[]>([]);
  const [builds, setBuilds] = useState<(Build & { is_public?: boolean })[]>([]);
  const [recentComments, setRecentComments] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Edit submission dialog
  const [editingSubmission, setEditingSubmission] = useState<CommunitySubmission | null>(null);
  const [submissionForm, setSubmissionForm] = useState({
    title: '',
    description: '',
  });

  // Edit build dialog
  const [editingBuild, setEditingBuild] = useState<(Build & { is_public?: boolean }) | null>(null);
  const [buildForm, setBuildForm] = useState({
    title: '',
    description: '',
    categories: '',
    tags: '',
    youtube_link: '',
  });

  // File replacement dialog
  const [fileReplaceBuild, setFileReplaceBuild] = useState<Build | null>(null);
  const [fileReplaceType, setFileReplaceType] = useState<'schematic' | 'world' | null>(null);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);

  // Confirmation dialog
  const [confirmation, setConfirmation] = useState<{
    open: boolean;
    title: string;
    description: string;
    variant?: 'default' | 'destructive';
    onConfirm: () => void;
  }>({ open: false, title: '', description: '', onConfirm: () => {} });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoadingData(true);
    await Promise.all([fetchSubmissions(), fetchBuilds(), fetchRecentComments()]);
    setLoadingData(false);
  };

  const fetchSubmissions = async () => {
    const { data } = await supabase
      .from('community_submissions')
      .select('*')
      .order('created_at', { ascending: false });
    setSubmissions(data || []);
  };

  const fetchBuilds = async () => {
    const { data } = await supabase
      .from('builds')
      .select('*')
      .order('created_at', { ascending: false });
    setBuilds(data || []);
  };

  const fetchRecentComments = async () => {
    const { data } = await supabase
      .from('comments_with_usernames')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    setRecentComments(data || []);
  };

  // Notification counts
  const pendingSubmissions = submissions.filter(s => s.status === 'pending');
  const recentCommentsCount = recentComments.length;
  const totalNotifications = pendingSubmissions.length + recentCommentsCount;

  // === Submission Actions ===
  const handleApproveSubmission = (sub: CommunitySubmission) => {
    setConfirmation({
      open: true,
      title: 'Approve Submission',
      description: `Are you sure you want to approve "${sub.title}"? It will become visible to all viewers.`,
      onConfirm: async () => {
        const { error } = await supabase
          .from('community_submissions')
          .update({ status: 'approved', updated_at: new Date().toISOString() })
          .eq('id', sub.id);
        if (error) {
          toast({ title: 'Error', description: error.message, variant: 'destructive' });
          return;
        }
        await logActivity('approve_submission', 'community_submission', sub.id, { title: sub.title });
        toast({ title: 'Approved', description: `"${sub.title}" is now visible to viewers.` });
        fetchSubmissions();
        fetchActivities();
      },
    });
  };

  const handleRejectSubmission = (sub: CommunitySubmission) => {
    setConfirmation({
      open: true,
      title: 'Reject Submission',
      description: `Are you sure you want to reject "${sub.title}"? It will remain in the database but not be visible.`,
      variant: 'destructive',
      onConfirm: async () => {
        const { error } = await supabase
          .from('community_submissions')
          .update({ status: 'rejected', updated_at: new Date().toISOString() })
          .eq('id', sub.id);
        if (error) {
          toast({ title: 'Error', description: error.message, variant: 'destructive' });
          return;
        }
        await logActivity('reject_submission', 'community_submission', sub.id, { title: sub.title });
        toast({ title: 'Rejected', description: `"${sub.title}" has been rejected.` });
        fetchSubmissions();
        fetchActivities();
      },
    });
  };

  const openEditSubmission = (sub: CommunitySubmission) => {
    setEditingSubmission(sub);
    setSubmissionForm({
      title: sub.title,
      description: sub.description || '',
    });
  };

  const handleSaveSubmission = () => {
    if (!editingSubmission) return;
    setConfirmation({
      open: true,
      title: 'Save Changes',
      description: `Are you sure you want to update the details of "${editingSubmission.title}"?`,
      onConfirm: async () => {
        const { error } = await supabase
          .from('community_submissions')
          .update({
            title: submissionForm.title,
            description: submissionForm.description || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingSubmission.id);
        if (error) {
          toast({ title: 'Error', description: error.message, variant: 'destructive' });
          return;
        }
        await logActivity('edit_submission', 'community_submission', editingSubmission.id, {
          title: submissionForm.title,
          changes: { title: submissionForm.title, description: submissionForm.description },
        });
        toast({ title: 'Updated', description: 'Submission details updated.' });
        setEditingSubmission(null);
        fetchSubmissions();
        fetchActivities();
      },
    });
  };

  // === Build Actions ===
  const handleToggleBuildVisibility = (build: Build & { is_public?: boolean }) => {
    const newVisibility = !build.is_public;
    setConfirmation({
      open: true,
      title: newVisibility ? 'Make Build Public' : 'Hide Build',
      description: newVisibility
        ? `Are you sure you want to make "${build.title}" visible to the public?`
        : `Are you sure you want to hide "${build.title}" from public view?`,
      variant: newVisibility ? 'default' : 'destructive',
      onConfirm: async () => {
        const { error } = await (supabase as any)
          .from('builds')
          .update({ is_public: newVisibility })
          .eq('id', build.id);
        if (error) {
          toast({ title: 'Error', description: error.message, variant: 'destructive' });
          return;
        }
        await logActivity(
          newVisibility ? 'make_public' : 'make_private',
          'build', build.id,
          { title: build.title }
        );
        toast({ title: 'Updated', description: `"${build.title}" is now ${newVisibility ? 'public' : 'hidden'}.` });
        fetchBuilds();
        fetchActivities();
      },
    });
  };

  const openEditBuild = (build: Build) => {
    setEditingBuild(build as Build & { is_public?: boolean });
    setBuildForm({
      title: build.title,
      description: build.description || '',
      categories: build.categories?.join(', ') || '',
      tags: build.tags?.join(', ') || '',
      youtube_link: build.youtube_link || '',
    });
  };

  const handleSaveBuild = () => {
    if (!editingBuild) return;
    setConfirmation({
      open: true,
      title: 'Save Build Changes',
      description: `Are you sure you want to update "${editingBuild.title}"?`,
      onConfirm: async () => {
        const updateData = {
          title: buildForm.title,
          description: buildForm.description || null,
          categories: buildForm.categories ? buildForm.categories.split(',').map(c => c.trim()) : [],
          tags: buildForm.tags ? buildForm.tags.split(',').map(t => t.trim()) : [],
          youtube_link: buildForm.youtube_link || null,
        };
        const { error } = await supabase
          .from('builds')
          .update(updateData)
          .eq('id', editingBuild.id);
        if (error) {
          toast({ title: 'Error', description: error.message, variant: 'destructive' });
          return;
        }
        await logActivity('edit_build', 'build', editingBuild.id, {
          title: buildForm.title,
          changes: updateData,
        });
        toast({ title: 'Updated', description: 'Build details updated.' });
        setEditingBuild(null);
        fetchBuilds();
        fetchActivities();
      },
    });
  };

  // === File Replacement ===
  const openFileReplace = (build: Build, type: 'schematic' | 'world') => {
    setFileReplaceBuild(build);
    setFileReplaceType(type);
    setReplacementFile(null);
  };

  const handleReplaceFile = () => {
    if (!fileReplaceBuild || !fileReplaceType || !replacementFile) return;
    setConfirmation({
      open: true,
      title: `Replace ${fileReplaceType === 'schematic' ? 'Schematic' : 'World'} File`,
      description: `Are you sure you want to replace the ${fileReplaceType} file for "${fileReplaceBuild.title}"? This action cannot be undone.`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          const bucket = fileReplaceType === 'schematic' ? 'schematic-files' : 'world-files';
          const fileName = `${Date.now()}-${replacementFile.name}`;
          const url = await uploadFile({ bucket, path: fileName, file: replacementFile });

          const updateCol = fileReplaceType === 'schematic' ? 'schematic_file_url' : 'world_file_url';
          const { error } = await supabase
            .from('builds')
            .update({ [updateCol]: url })
            .eq('id', fileReplaceBuild.id);

          if (error) throw error;

          await logActivity('replace_file', 'build', fileReplaceBuild.id, {
            title: fileReplaceBuild.title,
            file_type: fileReplaceType,
            new_file: replacementFile.name,
          });
          toast({ title: 'File Replaced', description: `${fileReplaceType} file updated.` });
          setFileReplaceBuild(null);
          setFileReplaceType(null);
          fetchBuilds();
          fetchActivities();
        } catch (err: any) {
          toast({ title: 'Error', description: err.message, variant: 'destructive' });
        }
      },
    });
  };

  // === Activity formatting ===
  const formatAction = (action: string) => {
    const map: Record<string, { label: string; color: string }> = {
      approve_submission: { label: 'Approved Submission', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
      reject_submission: { label: 'Rejected Submission', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' },
      edit_submission: { label: 'Edited Submission', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
      edit_build: { label: 'Edited Build', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
      make_public: { label: 'Made Public', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
      make_private: { label: 'Made Private', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' },
      replace_file: { label: 'Replaced File', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' },
    };
    return map[action] || { label: action, color: 'bg-muted text-muted-foreground' };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0">Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0">Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-0">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Admin Header with Notifications */}
      <Card className="block-shadow border-0">
        <CardContent className="p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold font-minecraft text-primary">Admin Profile</h2>
                <p className="text-muted-foreground text-sm">Moderation & Management Panel</p>
              </div>
            </div>
            {totalNotifications > 0 && (
              <div className="flex items-center gap-3">
                {pendingSubmissions.length > 0 && (
                  <div className="flex items-center gap-2 bg-accent/10 border border-accent/30 rounded-lg px-3 py-2">
                    <Upload className="h-4 w-4 text-accent" />
                    <span className="text-sm font-medium">{pendingSubmissions.length} pending</span>
                  </div>
                )}
                {recentCommentsCount > 0 && (
                  <div className="flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-lg px-3 py-2">
                    <MessageCircle className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">{recentCommentsCount} recent comments</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="notifications" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-muted/30">
          <TabsTrigger value="notifications" className="relative">
            <Bell className="h-4 w-4 mr-1" />
            Notifications
            {totalNotifications > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 text-xs font-bold rounded-full bg-destructive text-destructive-foreground">
                {totalNotifications}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="submissions">
            Submissions ({pendingSubmissions.length} pending)
          </TabsTrigger>
          <TabsTrigger value="builds">
            Builds ({builds.length})
          </TabsTrigger>
          <TabsTrigger value="activity">
            Activity Log
          </TabsTrigger>
        </TabsList>

        {/* === Notifications Tab === */}
        <TabsContent value="notifications" className="space-y-6">
          {loadingData ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">Loading...</CardContent></Card>
          ) : totalNotifications === 0 ? (
            <Card><CardContent className="p-8 text-center">
              <div className="text-5xl mb-4">✅</div>
              <h3 className="text-xl font-semibold mb-2">All caught up!</h3>
              <p className="text-muted-foreground">No pending items require your attention.</p>
            </CardContent></Card>
          ) : (
            <>
              {/* Pending Submissions */}
              {pendingSubmissions.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Upload className="h-5 w-5 text-accent" />
                    Pending Submissions ({pendingSubmissions.length})
                  </h3>
                  <div className="space-y-3">
                    {pendingSubmissions.map((sub) => (
                      <Card key={sub.id} className="border-0 block-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium">{sub.title}</h4>
                              <p className="text-xs text-muted-foreground">
                                {new Date(sub.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleApproveSubmission(sub)} className="bg-green-600 hover:bg-green-700 text-white">
                                <Check className="h-4 w-4 mr-1" /> Approve
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => handleRejectSubmission(sub)}>
                                <X className="h-4 w-4 mr-1" /> Reject
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Comments */}
              {recentComments.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    Recent Comments ({recentComments.length})
                  </h3>
                  <Card className="border-0 block-shadow">
                    <CardContent className="p-4 space-y-3">
                      {recentComments.slice(0, 10).map((comment) => (
                        <div key={comment.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                          <MessageCircle className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{comment.username || 'Anonymous'}</span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(comment.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              )}
            </>
          )}
        </TabsContent>

        {/* === Community Submissions Tab === */}
        <TabsContent value="submissions" className="space-y-4">
          {loadingData ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">Loading...</CardContent></Card>
          ) : submissions.length === 0 ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">No submissions found.</CardContent></Card>
          ) : (
            submissions.map((sub) => (
              <Card key={sub.id} className="border-0 block-shadow">
                <CardContent className="p-5">
                  <div className="flex flex-col md:flex-row gap-4">
                    {sub.image_url && (
                      <img src={sub.image_url} alt={sub.title} className="w-full md:w-48 h-32 object-cover rounded-lg" />
                    )}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{sub.title}</h3>
                        {getStatusBadge(sub.status)}
                      </div>
                      {sub.description && (
                        <p className="text-sm text-muted-foreground">{sub.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Submitted: {new Date(sub.created_at).toLocaleDateString()} · User: {sub.user_id.slice(0, 8)}...
                      </p>
                      <div className="flex gap-2 pt-2">
                        {sub.status === 'pending' && (
                          <>
                            <Button size="sm" onClick={() => handleApproveSubmission(sub)} className="bg-green-600 hover:bg-green-700">
                              <Check className="h-4 w-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRejectSubmission(sub)}>
                              <X className="h-4 w-4 mr-1" /> Reject
                            </Button>
                          </>
                        )}
                        {sub.status === 'approved' && (
                          <Button size="sm" variant="outline" onClick={() => handleRejectSubmission(sub)}>
                            <EyeOff className="h-4 w-4 mr-1" /> Hide
                          </Button>
                        )}
                        {sub.status === 'rejected' && (
                          <Button size="sm" variant="outline" onClick={() => handleApproveSubmission(sub)}>
                            <Eye className="h-4 w-4 mr-1" /> Approve
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openEditSubmission(sub)}>
                          <Edit className="h-4 w-4 mr-1" /> Edit
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* === Builds Tab === */}
        <TabsContent value="builds" className="space-y-4">
          {loadingData ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">Loading...</CardContent></Card>
          ) : builds.length === 0 ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">No builds found.</CardContent></Card>
          ) : (
            builds.map((build) => (
              <Card key={build.id} className="border-0 block-shadow">
                <CardContent className="p-5">
                  <div className="flex flex-col md:flex-row gap-4">
                    {build.thumbnail_url && (
                      <img src={build.thumbnail_url} alt={build.title} className="w-full md:w-48 h-32 object-cover rounded-lg" />
                    )}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{build.title}</h3>
                        <Badge className={(build as any).is_public !== false
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0'
                        }>
                          {(build as any).is_public !== false ? 'Public' : 'Hidden'}
                        </Badge>
                      </div>
                      {build.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{build.description}</p>
                      )}
                      {build.categories && build.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {build.categories.map((cat, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{cat}</Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2 pt-2 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => handleToggleBuildVisibility(build)}>
                          {(build as any).is_public !== false ? (
                            <><EyeOff className="h-4 w-4 mr-1" /> Hide</>
                          ) : (
                            <><Eye className="h-4 w-4 mr-1" /> Make Public</>
                          )}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEditBuild(build)}>
                          <Edit className="h-4 w-4 mr-1" /> Edit Details
                        </Button>
                        {build.schematic_file_url && (
                          <Button size="sm" variant="outline" onClick={() => openFileReplace(build, 'schematic')}>
                            <FileText className="h-4 w-4 mr-1" /> Replace Schematic
                          </Button>
                        )}
                        {build.world_file_url && (
                          <Button size="sm" variant="outline" onClick={() => openFileReplace(build, 'world')}>
                            <Upload className="h-4 w-4 mr-1" /> Replace World
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* === Activity Log Tab === */}
        <TabsContent value="activity" className="space-y-4">
          {activitiesLoading ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">Loading activity...</CardContent></Card>
          ) : activities.length === 0 ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">No admin activity recorded yet.</CardContent></Card>
          ) : (
            <Card className="border-0 block-shadow">
              <CardContent className="p-4 space-y-3">
                {activities.map((activity) => {
                  const { label, color } = formatAction(activity.action_type);
                  return (
                    <div key={activity.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                      <Clock className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={`${color} border-0 text-xs`}>{label}</Badge>
                          {activity.details?.title && (
                            <span className="text-sm font-medium truncate">{activity.details.title}</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(activity.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* === Edit Submission Dialog === */}
      <Dialog open={!!editingSubmission} onOpenChange={(open) => !open && setEditingSubmission(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Submission</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input
                value={submissionForm.title}
                onChange={(e) => setSubmissionForm({ ...submissionForm, title: e.target.value })}
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={submissionForm.description}
                onChange={(e) => setSubmissionForm({ ...submissionForm, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingSubmission(null)}>Cancel</Button>
              <Button onClick={handleSaveSubmission}>Save Changes</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* === Edit Build Dialog === */}
      <Dialog open={!!editingBuild} onOpenChange={(open) => !open && setEditingBuild(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Build Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input value={buildForm.title} onChange={(e) => setBuildForm({ ...buildForm, title: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={buildForm.description} onChange={(e) => setBuildForm({ ...buildForm, description: e.target.value })} rows={3} />
            </div>
            <div>
              <Label>Categories (comma-separated)</Label>
              <Input value={buildForm.categories} onChange={(e) => setBuildForm({ ...buildForm, categories: e.target.value })} />
            </div>
            <div>
              <Label>Tags (comma-separated)</Label>
              <Input value={buildForm.tags} onChange={(e) => setBuildForm({ ...buildForm, tags: e.target.value })} />
            </div>
            <div>
              <Label>YouTube Link</Label>
              <Input value={buildForm.youtube_link} onChange={(e) => setBuildForm({ ...buildForm, youtube_link: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingBuild(null)}>Cancel</Button>
              <Button onClick={handleSaveBuild}>Save Changes</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* === File Replacement Dialog === */}
      <Dialog open={!!fileReplaceBuild && !!fileReplaceType} onOpenChange={(open) => { if (!open) { setFileReplaceBuild(null); setFileReplaceType(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Replace {fileReplaceType === 'schematic' ? 'Schematic' : 'World'} File</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Upload a new {fileReplaceType} file for "{fileReplaceBuild?.title}". This will replace the existing file.
            </p>
            <Input
              type="file"
              accept={fileReplaceType === 'schematic' ? '.litematic,.schem,.schematic' : '.zip,.rar,.7z'}
              onChange={(e) => setReplacementFile(e.target.files?.[0] || null)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setFileReplaceBuild(null); setFileReplaceType(null); }}>Cancel</Button>
              <Button onClick={handleReplaceFile} disabled={!replacementFile || uploading}>
                {uploading ? 'Uploading...' : 'Replace File'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* === Confirmation Dialog === */}
      <ConfirmationDialog
        open={confirmation.open}
        onOpenChange={(open) => setConfirmation({ ...confirmation, open })}
        title={confirmation.title}
        description={confirmation.description}
        variant={confirmation.variant}
        onConfirm={() => {
          confirmation.onConfirm();
          setConfirmation({ ...confirmation, open: false });
        }}
      />
    </div>
  );
};

export default AdminProfilePanel;
