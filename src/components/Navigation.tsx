import { Button } from "@/components/ui/button";
import { Menu, X, ChevronDown, Box, LayoutGrid, Users, BookOpen, Blocks, PawPrint, ClipboardList, Shield, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { isActiveRoute } from "@/lib/siteRoutes";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import AuthButton from "./AuthButton";
import ThemeToggle from "./ThemeToggle";
import { useAdmin } from "@/hooks/useAdmin";
import { useIslandNav } from "@/hooks/useIslandNav";
import logo from "@/assets/logo.png";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  useEffect(() => { setIsMenuOpen(false); setOpenGroup(null); }, [pathname]);
  useEffect(() => {
    if (!isMenuOpen) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setIsMenuOpen(false); document.getElementById("mobile-menu-trigger")?.focus(); } };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [isMenuOpen]);
  const { isAdmin } = useAdmin();
  const { hidden, navRef } = useIslandNav(isMenuOpen || openGroup !== null);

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
        { name: "Mob Viewer", href: "/mobs", icon: PawPrint, desc: "Explore mobs in 3D" },
        { name: "Armor & Enchants", href: "/armor", icon: Shield, desc: "Stats and best enchantments" },
        { name: "Armor Trims", href: "/trims", icon: Sparkles, desc: "Preview trims in 3D" },
        ...(isAdmin ? [{ name: "Material Builder", href: "/admin/material-builder", icon: ClipboardList, desc: "Admin · material lists" }] : []),
        { name: "Litematica Guide", href: "/litematica-guide", icon: BookOpen, desc: "Mods & shaders hub" },
      ],
    },
  ];

  return (
    <>
    <a href="#page-content" className="skip-link" onClick={event => { event.preventDefault(); const target = document.querySelector<HTMLElement>("main") ?? document.querySelector<HTMLElement>("h1"); if (target) { target.id = "page-content"; target.tabIndex = -1; target.focus(); target.scrollIntoView({ behavior: "instant" }); } }}>Skip to content</a>
    <nav
      ref={navRef}
      aria-label="Main navigation"
      className={`fixed top-3 left-0 right-0 z-50 transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${hidden ? "-translate-y-[115px] opacity-0 pointer-events-none" : "translate-y-0 opacity-100"}`}
    >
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
              <DropdownMenu key={group.label} open={openGroup === group.label} onOpenChange={open => setOpenGroup(open ? group.label : null)}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="rounded-full gap-1" data-active={group.items.some(item => isActiveRoute(pathname, item.href))}>
                    {group.label}<ChevronDown className="h-3.5 w-3.5 transition-transform duration-200" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={12} className="w-64 p-2 rounded-lg">
                  {group.items.map(item => (
                    <DropdownMenuItem key={item.href} asChild className="p-3 rounded-md">
                      <Link to={item.href} aria-current={isActiveRoute(pathname, item.href) ? "page" : undefined}>
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span className="min-w-0"><span className="block font-medium">{item.name}</span><span className="block text-xs text-muted-foreground">{item.desc}</span></span>
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ))}
            <div className="ml-4 flex items-center gap-3">
            <ThemeToggle />
            <AuthButton />
            </div>
          </div>

          {/* Mobile Menu Button and Theme Toggle */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              id="mobile-menu-trigger"
              aria-controls="mobile-navigation"
              className="p-2 min-h-11 min-w-11"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div id="mobile-navigation" className="md:hidden max-h-[calc(100dvh-6rem)] overflow-y-auto mt-2 p-4 rounded-[1.5rem] border border-border bg-popover text-popover-foreground elevated-shadow animate-fade-in-up">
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
                      aria-current={isActiveRoute(pathname, item.href) ? "page" : undefined}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 p-3 min-h-11 rounded-lg text-foreground hover:bg-accent/60 transition-colors font-medium"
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
    </>
  );
};

export default Navigation;
