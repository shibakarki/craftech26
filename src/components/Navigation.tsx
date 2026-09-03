import { Button } from "@/components/ui/button";
import { Menu, X, Shield, Eye, ChevronDown, Box, LayoutGrid, Users, BookOpen, Blocks } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import AuthButton from "./AuthButton";
import ThemeToggle from "./ThemeToggle";
import { useAdminMode } from "@/contexts/AdminModeContext";
import logo from "@/assets/logo.png";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isAdmin, isModeration, toggleMode } = useAdminMode();

  const navGroups = [
    {
      label: "Explore",
      items: [
        { name: "Builds", href: "/builds", icon: LayoutGrid, desc: "Browse all builds" },
        { name: "Assets", href: "/assets", icon: Blocks, desc: "Trees, roofs & components" },
        { name: "Community", href: "/community-builds", icon: Users, desc: "Showcase from creators" },
      ],
    },
    {
      label: "Tools",
      items: [
        { name: "3D Viewer", href: "/3d-view", icon: Box, desc: "Preview schematics in 3D" },
        { name: "Litematica Guide", href: "/litematica-guide", icon: BookOpen, desc: "Mods & shaders hub" },
      ],
    },
  ];

  return (
    <nav className="fixed top-3 left-0 right-0 z-50">
      <div className="container mx-auto px-4">
        <div className="glass glass-sheen relative rounded-full px-3 md:px-5 flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 md:gap-3 group cursor-logo">
              <img 
                src={logo} 
                alt="Craft & Build" 
                className="h-12 w-12 md:h-10 md:w-10 rounded-full transition-all duration-300 group-hover:drop-shadow-[0_0_12px_rgba(59,130,246,0.8)] group-hover:brightness-110" 
              />
              <span className="text-lg md:text-xl font-bold font-minecraft text-primary group-hover:text-primary/80 transition-colors">
                CRAFT & BUILD
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-2">
            {navGroups.map((group) => (
              <div key={group.label} className="relative group">
                <button className="flex items-center gap-1 px-3 py-2 rounded-md text-foreground hover:text-primary hover:bg-accent/50 transition-colors font-medium text-sm">
                  {group.label}
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
                </button>
                <div className="absolute left-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                  <div className="w-64 bg-popover border border-border rounded-xl shadow-lg p-2">
                    {group.items.map((item) => (
                      <Link
                        key={item.name}
                        to={item.href}
                        className="flex items-start gap-3 p-3 rounded-lg hover:bg-accent/60 transition-colors"
                      >
                        <div className="shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                          <item.icon className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium text-sm text-foreground">{item.name}</div>
                          <div className="text-xs text-muted-foreground">{item.desc}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <div className="ml-4 flex items-center gap-3">
            {isAdmin && (
              <Button
                variant={isModeration ? "default" : "outline"}
                size="sm"
                onClick={toggleMode}
                className={isModeration ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground" : ""}
              >
                {isModeration ? (
                  <><Shield className="h-4 w-4 mr-1.5" /> Moderation</>
                ) : (
                  <><Eye className="h-4 w-4 mr-1.5" /> View Mode</>
                )}
              </Button>
            )}
            <ThemeToggle />
            <AuthButton />
            </div>
          </div>

          {/* Mobile Menu Button and Theme Toggle */}
          <div className="md:hidden flex items-center gap-2">
            {isAdmin && (
              <Button
                variant={isModeration ? "default" : "outline"}
                size="icon"
                onClick={toggleMode}
                className={`h-8 w-8 ${isModeration ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground" : ""}`}
              >
                {isModeration ? <Shield className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            )}
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden mt-2 p-4 rounded-[1.5rem] glass-strong glass-sheen animate-fade-in-up">
            <div className="flex flex-col space-y-3">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground pt-2">
                    {group.label}
                  </div>
                  {group.items.map((item) => (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 p-2 rounded-lg text-foreground hover:bg-accent/60 transition-colors font-medium"
                    >
                      <item.icon className="h-4 w-4 text-primary" />
                      {item.name}
                    </Link>
                  ))}
                </div>
              ))}
              <AuthButton />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
