import { Button } from "@/components/ui/button";
import { Menu, X, Shield, Eye } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import AuthButton from "./AuthButton";
import ThemeToggle from "./ThemeToggle";
import { useAdminMode } from "@/contexts/AdminModeContext";
import logo from "@/assets/logo.png";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isAdmin, isModeration, toggleMode } = useAdminMode();

  const navItems = [
    { name: "Builds", href: "/builds", isRoute: true },
    { name: "Community", href: "/community-builds", isRoute: true },
    { name: "Tools & Mods", href: "/litematica-guide", isRoute: true },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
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
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className="text-foreground hover:text-primary transition-colors font-medium"
              >
                {item.name}
              </Link>
            ))}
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
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-border animate-fade-in-up">
            <div className="flex flex-col space-y-3">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="text-foreground hover:text-primary transition-colors font-medium py-2"
                >
                  {item.name}
                </Link>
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
