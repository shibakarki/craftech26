import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Shield, Check, X, Edit, Eye, EyeOff, FileText, Clock, Plus, Globe,
  Image as ImageIcon, Upload, Trash2, Bell, MessageCircle,
  ChevronDown, ChevronRight, ExternalLink, BarChart3, Download, RefreshCw,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAdminActivity } from '@/hooks/useAdminActivity';
import { useFileUpload } from '@/hooks/useFileUpload';
import { toast } from '@/hooks/use-toast';
import ConfirmationDialog from './ConfirmationDialog';
import BuildRequestsManager from './BuildRequestsManager';
import SchematicViewerManager from './SchematicViewerManager';
import AssetManager from './AssetManager';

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

  // Stats
  const [totalViews, setTotalViews] = useState(0);
  const [totalDownloads, setTotalDownloads] = useState(0);

  // YouTube sync
  const [syncing, setSyncing] = useState(false);

  // Submission detail viewer
  const [viewingSubmission, setViewingSubmission] = useState<CommunitySubmission | null>(null);
  const [submissionImages, setSubmissionImages] = useState<string[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);

  // Edit submission dialog
  const [editingSubmission, setEditingSubmission] = useState<CommunitySubmission | null>(null);
  const [submissionForm, setSubmissionForm] = useState({ title: '', description: '' });

  // Edit build dialog
  const [editingBuild, setEditingBuild] = useState<(Build & { is_public?: boolean }) | null>(null);
  const [buildForm, setBuildForm] = useState({ title: '', description: '', categories: '', tags: '', youtube_link: '' });

  // File replacement dialog
  const [fileReplaceBuild, setFileReplaceBuild] = useState<Build | null>(null);
  const [fileReplaceType, setFileReplaceType] = useState<'schematic' | 'world' | null>(null);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);

  // Comments grouped by build - expanded state
  const [expandedBuild, setExpandedBuild] = useState<string | null>(null);
  const [buildVisibilityFilter, setBuildVisibilityFilter] = useState<'all' | 'public' | 'hidden'>('all');

  const displayedBuilds = useMemo(() => {
    if (buildVisibilityFilter === 'public') return builds.filter(b => b.is_public);
    if (buildVisibilityFilter === 'hidden') return builds.filter(b => !b.is_public);
    return builds;
  }, [builds, buildVisibilityFilter]);

  // Build detail dialog for comments
  const [viewingBuild, setViewingBuild] = useState<Build | null>(null);

  // Confirmation dialog
  const [confirmation, setConfirmation] = useState<{
    open: boolean; title: string; description: string; variant?: 'default' | 'destructive'; onConfirm: () => void;
  }>({ open: false, title: '', description: '', onConfirm: () => {} });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoadingData(true);
    await Promise.all([fetchSubmissions(), fetchBuilds(), fetchRecentComments(), fetchStats()]);
    setLoadingData(false);
  };

  const fetchStats = async () => {
    try {
      const [viewsRes, downloadsRes] = await Promise.all([
        (supabase as any).from('build_views').select('id', { count: 'exact', head: true }),
        (supabase as any).from('build_downloads').select('id', { count: 'exact', head: true }),
      ]);
      setTotalViews(viewsRes.count || 0);
      setTotalDownloads(downloadsRes.count || 0);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const handleSyncYouTube = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-youtube', {
        body: { channel_id: 'UCl5FHXJQ0LQXtaLnRzPxfcw' },
      });
      if (error) throw error;
      if (data?.success) {
        toast({
          title: 'YouTube Sync Complete',
          description: `Synced ${data.synced} new video(s). ${data.already_exists} already existed.`,
        });
        if (data.synced > 0) fetchBuilds();
      } else {
        throw new Error(data?.error || 'Sync failed');
      }
    } catch (err: any) {
      toast({ title: 'Sync Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSyncing(false);
    }
  };

  const fetchSubmissions = async () => {
    const { data } = await supabase.from('community_submissions').select('*').order('created_at', { ascending: false });
    setSubmissions(data || []);
  };

  const fetchBuilds = async () => {
    const { data } = await supabase.from('builds').select('*').order('yt_published_at', { ascending: false, nullsFirst: false });
    const sorted = (data || []).sort((a, b) => {
      const dateA = a.yt_published_at || '';
      const dateB = b.yt_published_at || '';
      if (dateA && dateB) return new Date(dateB).getTime() - new Date(dateA).getTime();
      if (dateA && !dateB) return -1;
      if (!dateA && dateB) return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    setBuilds(sorted);
  };

  const fetchRecentComments = async () => {
    const { data } = await supabase.from('comments_with_usernames').select('*').order('created_at', { ascending: false }).limit(50);
    setRecentComments(data || []);
  };

  const fetchSubmissionImages = async (submissionId: string) => {
    setLoadingImages(true);
    const { data } = await supabase
      .from('community_submission_images')
      .select('image_url')
      .eq('submission_id', submissionId)
      .order('display_order', { ascending: true });
    setSubmissionImages(data?.map(d => d.image_url) || []);
    setLoadingImages(false);
  };

  const openViewSubmission = async (sub: CommunitySubmission) => {
    setViewingSubmission(sub);
    await fetchSubmissionImages(sub.id);
  };

  // Group comments by build
  const commentsByBuild = recentComments.reduce<Record<string, any[]>>((acc, comment) => {
    const bid = comment.build_id || 'unknown';
    if (!acc[bid]) acc[bid] = [];
    acc[bid].push(comment);
    return acc;
  }, {});

  const getBuildTitle = (buildId: string) => {
    const build = builds.find(b => b.id === buildId);
    return build?.title || `Build ${buildId.slice(0, 8)}...`;
  };

  const getBuild = (buildId: string) => builds.find(b => b.id === buildId);

  // Admin delete comment
  const handleDeleteComment = (commentId: string, content: string) => {
    setConfirmation({
      open: true,
      title: 'Delete Comment',
      description: `Are you sure you want to delete this comment? "${content.slice(0, 80)}..."`,
      variant: 'destructive',
      onConfirm: async () => {
        const { error } = await supabase.from('comments').delete().eq('id', commentId);
        if (error) {
          toast({ title: 'Error', description: error.message, variant: 'destructive' });
          return;
        }
        await logActivity('delete_comment', 'comment', commentId, { content: content.slice(0, 100) });
        toast({ title: 'Deleted', description: 'Comment has been removed.' });
        fetchRecentComments();
        fetchActivities();
      },
    });
  };

  // Notification counts
  const pendingSubmissions = submissions.filter(s => s.status === 'pending');
  const recentCommentsCount = recentComments.length;
  const totalNotifications = pendingSubmissions.length + recentCommentsCount;

  // === Submission Actions ===
  const handleApproveSubmission = (sub: CommunitySubmission) => {
    setConfirmation({
      open: true, title: 'Approve Submission',
      description: `Are you sure you want to approve "${sub.title}"? It will become visible to all viewers.`,
      onConfirm: async () => {
        const { error } = await supabase.from('community_submissions').update({ status: 'approved', updated_at: new Date().toISOString() }).eq('id', sub.id);
        if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
        await logActivity('approve_submission', 'community_submission', sub.id, { title: sub.title });
        toast({ title: 'Approved', description: `"${sub.title}" is now visible to viewers.` });
        fetchSubmissions(); fetchActivities();
      },
    });
  };

  const handleRejectSubmission = (sub: CommunitySubmission) => {
    setConfirmation({
      open: true, title: 'Reject Submission',
      description: `Are you sure you want to reject "${sub.title}"? It will remain in the database but not be visible.`,
      variant: 'destructive',
      onConfirm: async () => {
        const { error } = await supabase.from('community_submissions').update({ status: 'rejected', updated_at: new Date().toISOString() }).eq('id', sub.id);
        if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
        await logActivity('reject_submission', 'community_submission', sub.id, { title: sub.title });
        toast({ title: 'Rejected', description: `"${sub.title}" has been rejected.` });
        fetchSubmissions(); fetchActivities();
      },
    });
  };

  const openEditSubmission = (sub: CommunitySubmission) => {
    setEditingSubmission(sub);
    setSubmissionForm({ title: sub.title, description: sub.description || '' });
  };

  const handleSaveSubmission = () => {
    if (!editingSubmission) return;
    setConfirmation({
      open: true, title: 'Save Changes',
      description: `Are you sure you want to update the details of "${editingSubmission.title}"?`,
      onConfirm: async () => {
        const { error } = await supabase.from('community_submissions').update({ title: submissionForm.title, description: submissionForm.description || null, updated_at: new Date().toISOString() }).eq('id', editingSubmission.id);
        if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
        await logActivity('edit_submission', 'community_submission', editingSubmission.id, { title: submissionForm.title, changes: { title: submissionForm.title, description: submissionForm.description } });
        toast({ title: 'Updated', description: 'Submission details updated.' });
        setEditingSubmission(null); fetchSubmissions(); fetchActivities();
      },
    });
  };

  // === Build Actions ===
  const handleToggleBuildVisibility = (build: Build & { is_public?: boolean }) => {
    const newVisibility = !build.is_public;
    setConfirmation({
      open: true,
      title: newVisibility ? 'Make Build Public' : 'Hide Build',
      description: newVisibility ? `Make "${build.title}" visible to the public?` : `Hide "${build.title}" from public view?`,
      variant: newVisibility ? 'default' : 'destructive',
      onConfirm: async () => {
        const { error } = await (supabase as any).from('builds').update({ is_public: newVisibility }).eq('id', build.id);
        if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
        await logActivity(newVisibility ? 'make_public' : 'make_private', 'build', build.id, { title: build.title });
        toast({ title: 'Updated', description: `"${build.title}" is now ${newVisibility ? 'public' : 'hidden'}.` });
        fetchBuilds(); fetchActivities();
      },
    });
  };

  const openEditBuild = (build: Build) => {
    setEditingBuild(build as Build & { is_public?: boolean });
    setBuildForm({ title: build.title, description: build.description || '', categories: build.categories?.join(', ') || '', tags: build.tags?.join(', ') || '', youtube_link: build.youtube_link || '' });
  };

  const handleSaveBuild = () => {
    if (!editingBuild) return;
    setConfirmation({
      open: true, title: 'Save Build Changes', description: `Are you sure you want to update "${editingBuild.title}"?`,
      onConfirm: async () => {
        const updateData = { title: buildForm.title, description: buildForm.description || null, categories: buildForm.categories ? buildForm.categories.split(',').map(c => c.trim()) : [], tags: buildForm.tags ? buildForm.tags.split(',').map(t => t.trim()) : [], youtube_link: buildForm.youtube_link || null };
        const { error } = await supabase.from('builds').update(updateData).eq('id', editingBuild.id);
        if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
        await logActivity('edit_build', 'build', editingBuild.id, { title: buildForm.title, changes: updateData });
        toast({ title: 'Updated', description: 'Build details updated.' });
        setEditingBuild(null); fetchBuilds(); fetchActivities();
      },
    });
  };

  const openFileReplace = (build: Build, type: 'schematic' | 'world') => {
    setFileReplaceBuild(build); setFileReplaceType(type); setReplacementFile(null);
  };

  const handleReplaceFile = () => {
    if (!fileReplaceBuild || !fileReplaceType || !replacementFile) return;
    setConfirmation({
      open: true, title: `Replace ${fileReplaceType === 'schematic' ? 'Schematic' : 'World'} File`,
      description: `Replace the ${fileReplaceType} file for "${fileReplaceBuild.title}"? This cannot be undone.`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          const bucket = fileReplaceType === 'schematic' ? 'schematic-files' : 'world-files';
          const url = await uploadFile({ bucket, path: `${Date.now()}-${replacementFile.name}`, file: replacementFile });
          const updateCol = fileReplaceType === 'schematic' ? 'schematic_file_url' : 'world_file_url';
          const patch = updateCol === 'schematic_file_url' ? { schematic_file_url: url } : { world_file_url: url };
          const { error } = await supabase.from('builds').update(patch).eq('id', fileReplaceBuild.id);
          if (error) throw error;
          await logActivity('replace_file', 'build', fileReplaceBuild.id, { title: fileReplaceBuild.title, file_type: fileReplaceType, new_file: replacementFile.name });
          toast({ title: 'File Replaced', description: `${fileReplaceType} file updated.` });
          setFileReplaceBuild(null); setFileReplaceType(null); fetchBuilds(); fetchActivities();
        } catch (err: any) { toast({ title: 'Error', description: err.message, variant: 'destructive' }); }
      },
    });
  };

  const formatAction = (action: string) => {
    const map: Record<string, { label: string; color: string }> = {
      approve_submission: { label: 'Approved Submission', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
      reject_submission: { label: 'Rejected Submission', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' },
      edit_submission: { label: 'Edited Submission', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
      edit_build: { label: 'Edited Build', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
      make_public: { label: 'Made Public', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
      make_private: { label: 'Made Private', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' },
      replace_file: { label: 'Replaced File', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' },
      delete_comment: { label: 'Deleted Comment', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' },
    };
    return map[action] || { label: action, color: 'bg-muted text-muted-foreground' };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0">Approved</Badge>;
      case 'rejected': return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0">Rejected</Badge>;
      default: return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-0">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Admin Header */}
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

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-0 block-shadow">
          <CardContent className="p-4 text-center">
            <BarChart3 className="h-5 w-5 text-primary mx-auto mb-1" />
            <div className="text-2xl font-bold text-primary">{totalViews}</div>
            <p className="text-xs text-muted-foreground">Total Views</p>
          </CardContent>
        </Card>
        <Card className="border-0 block-shadow">
          <CardContent className="p-4 text-center">
            <Download className="h-5 w-5 text-primary mx-auto mb-1" />
            <div className="text-2xl font-bold text-primary">{totalDownloads}</div>
            <p className="text-xs text-muted-foreground">Total Downloads</p>
          </CardContent>
        </Card>
        <Card className="border-0 block-shadow">
          <CardContent className="p-4 text-center">
            <Upload className="h-5 w-5 text-accent mx-auto mb-1" />
            <div className="text-2xl font-bold text-accent">{submissions.length}</div>
            <p className="text-xs text-muted-foreground">Total Submissions</p>
          </CardContent>
        </Card>
        <Card className="border-0 block-shadow cursor-pointer hover:bg-muted/30 transition-colors" onClick={handleSyncYouTube}>
          <CardContent className="p-4 text-center">
            <RefreshCw className={`h-5 w-5 text-primary mx-auto mb-1 ${syncing ? 'animate-spin' : ''}`} />
            <div className="text-sm font-bold text-primary">{syncing ? 'Syncing...' : 'Sync YT'}</div>
            <p className="text-xs text-muted-foreground">Import new videos</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="notifications" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 bg-muted/30 h-auto">
          <TabsTrigger value="notifications" className="relative">
            <Bell className="h-4 w-4 mr-1" /> Notifications
            {totalNotifications > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 text-xs font-bold rounded-full bg-destructive text-destructive-foreground">{totalNotifications}</span>
            )}
          </TabsTrigger>
          <TabsTrigger value="submissions">Submissions ({pendingSubmissions.length})</TabsTrigger>
          <TabsTrigger value="builds">Builds ({builds.length})</TabsTrigger>
          <TabsTrigger value="requests">Build Requests</TabsTrigger>
          <TabsTrigger value="schematics">3D Schematics</TabsTrigger>
          <TabsTrigger value="assets">Assets</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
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
              {/* Pending Submissions with View Details */}
              {pendingSubmissions.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Upload className="h-5 w-5 text-accent" /> Pending Submissions ({pendingSubmissions.length})
                  </h3>
                  <div className="space-y-3">
                    {pendingSubmissions.map((sub) => (
                      <Card key={sub.id} className="border-0 block-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium">{sub.title}</h4>
                              <p className="text-xs text-muted-foreground">{new Date(sub.created_at).toLocaleDateString()}</p>
                              {sub.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{sub.description}</p>}
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => openViewSubmission(sub)}>
                                <Eye className="h-4 w-4 mr-1" /> View
                              </Button>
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

              {/* Recent Comments grouped by build */}
              {Object.keys(commentsByBuild).length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" /> Recent Comments by Build
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(commentsByBuild).map(([buildId, comments]) => (
                      <Card key={buildId} className="border-0 block-shadow">
                        <Collapsible open={expandedBuild === buildId} onOpenChange={(open) => setExpandedBuild(open ? buildId : null)}>
                          <CollapsibleTrigger asChild>
                            <CardContent className="p-4 cursor-pointer hover:bg-muted/30 transition-colors">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  {expandedBuild === buildId ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                  <div>
                                    <h4 className="font-medium text-sm">{getBuildTitle(buildId)}</h4>
                                    <p className="text-xs text-muted-foreground">{comments.length} comment{comments.length > 1 ? 's' : ''}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="secondary" className="text-xs">{comments.length}</Badge>
                                  {getBuild(buildId) && (
                                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setViewingBuild(getBuild(buildId)!); }}>
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="px-4 pb-4 space-y-2 border-t border-border/50 pt-2">
                              {comments.map((comment: any) => (
                                <div key={comment.id} className="flex items-start gap-3 py-2 border-b border-border/30 last:border-0">
                                  <MessageCircle className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium">{comment.username || 'Anonymous'}</span>
                                      <span className="text-xs text-muted-foreground">{new Date(comment.created_at).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{comment.content}</p>
                                  </div>
                                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive shrink-0" onClick={() => handleDeleteComment(comment.id, comment.content)}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </Card>
                    ))}
                  </div>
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
                      {sub.description && <p className="text-sm text-muted-foreground">{sub.description}</p>}
                      <p className="text-xs text-muted-foreground">Submitted: {new Date(sub.created_at).toLocaleDateString()} · User: {sub.user_id.slice(0, 8)}...</p>
                      <div className="flex gap-2 pt-2 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => openViewSubmission(sub)}>
                          <Eye className="h-4 w-4 mr-1" /> View Details
                        </Button>
                        {sub.status === 'pending' && (
                          <>
                            <Button size="sm" onClick={() => handleApproveSubmission(sub)} className="bg-green-600 hover:bg-green-700"><Check className="h-4 w-4 mr-1" /> Approve</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRejectSubmission(sub)}><X className="h-4 w-4 mr-1" /> Reject</Button>
                          </>
                        )}
                        {sub.status === 'approved' && <Button size="sm" variant="outline" onClick={() => handleRejectSubmission(sub)}><EyeOff className="h-4 w-4 mr-1" /> Hide</Button>}
                        {sub.status === 'rejected' && <Button size="sm" variant="outline" onClick={() => handleApproveSubmission(sub)}><Eye className="h-4 w-4 mr-1" /> Approve</Button>}
                        <Button size="sm" variant="outline" onClick={() => openEditSubmission(sub)}><Edit className="h-4 w-4 mr-1" /> Edit</Button>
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
          {/* Visibility Filter */}
          <div className="flex items-center gap-3">
            <Select value={buildVisibilityFilter} onValueChange={(v) => setBuildVisibilityFilter(v as 'all' | 'public' | 'hidden')}>
              <SelectTrigger className="w-[200px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Builds ({builds.length})</SelectItem>
                <SelectItem value="public">Public ({builds.filter(b => b.is_public).length})</SelectItem>
                <SelectItem value="hidden">Hidden ({builds.filter(b => !b.is_public).length})</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {loadingData ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">Loading...</CardContent></Card>
          ) : displayedBuilds.length === 0 ? (
            <Card><CardContent className="p-6 text-center text-muted-foreground">No builds found.</CardContent></Card>
          ) : (
            displayedBuilds.map((build) => (
              <Card key={build.id} className="border-0 block-shadow">
                <CardContent className="p-5">
                  <div className="flex flex-col md:flex-row gap-4">
                    {build.thumbnail_url && <img src={build.thumbnail_url} alt={build.title} className="w-full md:w-48 h-32 object-cover rounded-lg" />}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{build.title}</h3>
                        <Badge className={build.is_public ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0'}>
                          {build.is_public ? 'Public' : 'Hidden'}
                        </Badge>
                      </div>
                      {build.description && <p className="text-sm text-muted-foreground line-clamp-2">{build.description}</p>}
                      {build.categories && build.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">{build.categories.map((cat, i) => <Badge key={i} variant="secondary" className="text-xs">{cat}</Badge>)}</div>
                      )}
                      <div className="flex gap-2 pt-2 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => handleToggleBuildVisibility(build)}>
                          {build.is_public ? <><EyeOff className="h-4 w-4 mr-1" /> Hide</> : <><Eye className="h-4 w-4 mr-1" /> Make Public</>}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEditBuild(build)}><Edit className="h-4 w-4 mr-1" /> Edit Details</Button>
                        {build.schematic_file_url ? (
                          <Button size="sm" variant="outline" className="border-primary/30 bg-primary/5" onClick={() => openFileReplace(build, 'schematic')}><FileText className="h-4 w-4 mr-1 text-primary" /> Replace Schematic</Button>
                        ) : (
                          <Button size="sm" variant="outline" className="border-dashed" onClick={() => openFileReplace(build, 'schematic')}><Plus className="h-4 w-4 mr-1" /> Add Schematic</Button>
                        )}
                        {build.world_file_url ? (
                          <Button size="sm" variant="outline" className="border-primary/30 bg-primary/5" onClick={() => openFileReplace(build, 'world')}><Globe className="h-4 w-4 mr-1 text-primary" /> Replace World</Button>
                        ) : (
                          <Button size="sm" variant="outline" className="border-dashed" onClick={() => openFileReplace(build, 'world')}><Plus className="h-4 w-4 mr-1" /> Add World</Button>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {build.yt_published_at
                          ? `YT: ${new Date(build.yt_published_at).toLocaleDateString()}`
                          : new Date(build.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* === Build Requests Tab === */}
        <TabsContent value="requests">
          <BuildRequestsManager />
        </TabsContent>

        {/* === 3D Schematics Tab === */}
        <TabsContent value="schematics">
          <SchematicViewerManager />
        </TabsContent>

        {/* === Assets Tab === */}
        <TabsContent value="assets">
          <AssetManager />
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
                          {activity.details?.title && <span className="text-sm font-medium truncate">{activity.details.title}</span>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{new Date(activity.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* === View Submission Detail Dialog === */}
      <Dialog open={!!viewingSubmission} onOpenChange={(open) => { if (!open) { setViewingSubmission(null); setSubmissionImages([]); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {viewingSubmission?.title}
              {viewingSubmission && getStatusBadge(viewingSubmission.status)}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {viewingSubmission?.description && (
              <p className="text-sm text-muted-foreground">{viewingSubmission.description}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Submitted: {viewingSubmission && new Date(viewingSubmission.created_at).toLocaleString()} · User: {viewingSubmission?.user_id.slice(0, 8)}...
            </p>
            <div>
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><ImageIcon className="h-4 w-4" /> Submitted Images</h4>
              {loadingImages ? (
                <p className="text-sm text-muted-foreground">Loading images...</p>
              ) : submissionImages.length === 0 ? (
                <p className="text-sm text-muted-foreground">No images found.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {submissionImages.map((url, i) => (
                    <img key={i} src={url} alt={`Submission image ${i + 1}`} className="w-full h-48 object-cover rounded-lg border cursor-pointer hover:opacity-90 transition-opacity" onClick={() => window.open(url, '_blank')} />
                  ))}
                </div>
              )}
            </div>
            {viewingSubmission && viewingSubmission.status === 'pending' && (
              <div className="flex gap-2 pt-2">
                <Button onClick={() => { setViewingSubmission(null); handleApproveSubmission(viewingSubmission); }} className="bg-green-600 hover:bg-green-700"><Check className="h-4 w-4 mr-1" /> Approve</Button>
                <Button variant="destructive" onClick={() => { setViewingSubmission(null); handleRejectSubmission(viewingSubmission); }}><X className="h-4 w-4 mr-1" /> Reject</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* === View Build Detail Dialog (from comments) === */}
      <Dialog open={!!viewingBuild} onOpenChange={(open) => !open && setViewingBuild(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewingBuild?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {viewingBuild?.thumbnail_url && <img src={viewingBuild.thumbnail_url} alt={viewingBuild.title} className="w-full h-48 object-cover rounded-lg" />}
            {viewingBuild?.description && <p className="text-sm text-muted-foreground">{viewingBuild.description}</p>}
            <div className="flex flex-wrap gap-1">
              {viewingBuild?.categories?.map((c, i) => <Badge key={i} variant="secondary" className="text-xs">{c}</Badge>)}
              {viewingBuild?.tags?.map((t, i) => <Badge key={i} variant="outline" className="text-xs">{t}</Badge>)}
            </div>
            <Badge className={(viewingBuild as any)?.is_public !== false ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-0' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-0'}>
              {(viewingBuild as any)?.is_public !== false ? 'Public' : 'Hidden'}
            </Badge>
          </div>
        </DialogContent>
      </Dialog>

      {/* === Edit Submission Dialog === */}
      <Dialog open={!!editingSubmission} onOpenChange={(open) => !open && setEditingSubmission(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit Submission</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Title</Label><Input value={submissionForm.title} onChange={(e) => setSubmissionForm({ ...submissionForm, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea value={submissionForm.description} onChange={(e) => setSubmissionForm({ ...submissionForm, description: e.target.value })} rows={3} /></div>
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
          <DialogHeader><DialogTitle>Edit Build Details</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Title</Label><Input value={buildForm.title} onChange={(e) => setBuildForm({ ...buildForm, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea value={buildForm.description} onChange={(e) => setBuildForm({ ...buildForm, description: e.target.value })} rows={3} /></div>
            <div><Label>Categories (comma-separated)</Label><Input value={buildForm.categories} onChange={(e) => setBuildForm({ ...buildForm, categories: e.target.value })} /></div>
            <div><Label>Tags (comma-separated)</Label><Input value={buildForm.tags} onChange={(e) => setBuildForm({ ...buildForm, tags: e.target.value })} /></div>
            <div><Label>YouTube Link</Label><Input value={buildForm.youtube_link} onChange={(e) => setBuildForm({ ...buildForm, youtube_link: e.target.value })} /></div>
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
          <DialogHeader><DialogTitle>Replace {fileReplaceType === 'schematic' ? 'Schematic' : 'World'} File</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Upload a new {fileReplaceType} file for "{fileReplaceBuild?.title}". This will replace the existing file.</p>
            <Input type="file" accept={fileReplaceType === 'schematic' ? '.litematic,.schem,.schematic' : '.zip,.rar,.7z'} onChange={(e) => setReplacementFile(e.target.files?.[0] || null)} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setFileReplaceBuild(null); setFileReplaceType(null); }}>Cancel</Button>
              <Button onClick={handleReplaceFile} disabled={!replacementFile || uploading}>{uploading ? 'Uploading...' : 'Replace File'}</Button>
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
        onConfirm={() => { confirmation.onConfirm(); setConfirmation({ ...confirmation, open: false }); }}
      />
    </div>
  );
};

export default AdminProfilePanel;
