import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AdminModeProvider } from "@/contexts/AdminModeContext";
import Index from "./pages/Index";
import Builds from "./pages/Builds";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import BuildRequests from "./pages/BuildRequests";
import CommunityBuilds from "./pages/CommunityBuilds";
import LitematicaGuidePage from "./pages/LitematicaGuidePage";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";
import CustomCursor from "./components/CustomCursor";
import BuildDetails from "./components/BuildDetails";
import AdminMaterialListEditor from "./pages/AdminMaterialListEditor";
import ScrollToTop from "./components/ScrollToTop";
import SchematicViewer from "./pages/SchematicViewer";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AdminModeProvider>
        <TooltipProvider>
          <CustomCursor />
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/build-requests" element={<BuildRequests />} />
              <Route path="/builds" element={<Builds />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/community-builds" element={<CommunityBuilds />} />
              <Route path="/litematica-guide" element={<LitematicaGuidePage />} />
              <Route path="/build/:id" element={<BuildDetails />} />
              <Route path="/admin/materials/:buildId" element={<AdminMaterialListEditor />} />
              <Route path="/3d-view" element={<SchematicViewer />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AdminModeProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
