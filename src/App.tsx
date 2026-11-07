import { PageSkeleton } from "@/components/Skeletons";
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AdminModeProvider } from "@/contexts/AdminModeContext";
import Index from "./pages/Index";
import CustomCursor from "./components/CustomCursor";
import ScrollToTop from "./components/ScrollToTop";
import { PrivateRouteNoindex } from "./components/Seo";

// Route-level code splitting: keep landing page eager, defer the rest.
const Builds = lazy(() => import("./pages/Builds"));
const Auth = lazy(() => import("./pages/Auth"));
const Profile = lazy(() => import("./pages/Profile"));
const Admin = lazy(() => import("./pages/Admin"));
const BuildRequests = lazy(() => import("./pages/BuildRequests"));
const CommunityBuilds = lazy(() => import("./pages/CommunityBuilds"));
const LitematicaGuidePage = lazy(() => import("./pages/LitematicaGuidePage"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotFound = lazy(() => import("./pages/NotFound"));
const BuildDetails = lazy(() => import("./components/BuildDetails"));
const AdminMaterialListEditor = lazy(() => import("./pages/AdminMaterialListEditor"));
const SchematicViewer = lazy(() => import("./pages/SchematicViewer"));
const MobViewer = lazy(() => import("./pages/MobViewer"));
const ArmorViewer = lazy(() => import("./pages/ArmorViewer"));
const TrimViewer = lazy(() => import("./pages/TrimViewer"));
const AdminMaterialBuilder = lazy(() => import("./pages/AdminMaterialBuilder"));
const BlockRenderTest = lazy(() => import("./pages/BlockRenderTest"));
const McAssetsDemo = lazy(() => import("./pages/McAssetsDemo"));
const Assets = lazy(() => import("./pages/Assets"));
const AssetDetails = lazy(() => import("./pages/AssetDetails"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <AdminModeProvider>
        <TooltipProvider>
          <CustomCursor />
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<PageSkeleton />}>
            <PrivateRouteNoindex />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/build-requests" element={<BuildRequests />} />
              <Route path="/builds" element={<Builds />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/assets/:id" element={<AssetDetails />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/community-builds" element={<CommunityBuilds />} />
              <Route path="/litematica-guide" element={<LitematicaGuidePage />} />
              <Route path="/build/:id" element={<BuildDetails />} />
              <Route path="/admin/materials/:buildId" element={<AdminMaterialListEditor />} />
              <Route path="/mobs" element={<MobViewer />} />
              <Route path="/armor" element={<ArmorViewer />} />
              <Route path="/trims" element={<TrimViewer />} />
              <Route path="/admin/material-builder" element={<AdminMaterialBuilder />} />
              <Route path="/3d-view" element={<SchematicViewer />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="/block-test" element={<BlockRenderTest />} />
              <Route path="/mc-demo" element={<McAssetsDemo />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </AdminModeProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
