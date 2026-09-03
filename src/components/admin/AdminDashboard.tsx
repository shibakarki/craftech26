import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Building, Users, MessageCircle, Upload } from 'lucide-react';
import { BuildManager } from './BuildManager';
import { CommunityManager } from './CommunityManager';
import { CommentsManager } from './CommentsManager';
import BuildRequestsManager from './BuildRequestsManager';
import SchematicViewerManager from './SchematicViewerManager';
import AssetManager from './AssetManager';

const AdminDashboard = () => {
  const [stats] = useState({
    totalBuilds: 0,
    totalUsers: 0,
    totalComments: 0,
    pendingSubmissions: 0,
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Badge variant="secondary" className="bg-accent text-accent-foreground">
            Admin Dashboard
          </Badge>
        </div>
        <h1 className="text-4xl font-bold text-primary font-minecraft">
          ADMIN PANEL
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage builds, community submissions, and content
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="bg-card border-0 block-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Builds</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.totalBuilds}</div>
          </CardContent>
        </Card>

        <Card className="bg-card border-0 block-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.totalUsers}</div>
          </CardContent>
        </Card>

        <Card className="bg-card border-0 block-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Comments</CardTitle>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.totalComments}</div>
          </CardContent>
        </Card>

        <Card className="bg-card border-0 block-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Submissions</CardTitle>
            <Upload className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{stats.pendingSubmissions}</div>
          </CardContent>
        </Card>
      </div>

      {/* Management Tabs */}
      <Tabs defaultValue="builds" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 bg-muted/30">
          <TabsTrigger value="builds" className="font-medium">
            Build Management
          </TabsTrigger>
          <TabsTrigger value="requests" className="font-medium">
            Build Requests
          </TabsTrigger>
          <TabsTrigger value="community" className="font-medium">
            Community Submissions
          </TabsTrigger>
          <TabsTrigger value="comments" className="font-medium">
            Comments
          </TabsTrigger>
          <TabsTrigger value="schematics" className="font-medium">
            3D Schematics
          </TabsTrigger>
          <TabsTrigger value="assets" className="font-medium">
            Assets
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builds">
          <BuildManager />
        </TabsContent>

        <TabsContent value="requests">
          <BuildRequestsManager />
        </TabsContent>

        <TabsContent value="community">
          <CommunityManager />
        </TabsContent>

        <TabsContent value="comments">
          <CommentsManager />
        </TabsContent>

        <TabsContent value="schematics">
          <SchematicViewerManager />
        </TabsContent>

        <TabsContent value="assets">
          <AssetManager />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDashboard;