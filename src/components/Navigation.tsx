import { Button } from "@/components/ui/button";
import { Menu, X, Settings } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import AuthButton from "./AuthButton";
import { useAdmin } from "@/hooks/index";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isAdmin } = useAdmin();

  const navItems = [
    { name: "Builds", href: "/builds", isRoute: true },
    { name: "Tutorials", href: "https://www.youtube.com/@crafTech26", external: true },
    { name: "Community", href: "/community-builds", isRoute: true },
    { name: "Litematica Guide", href: "#guide", action: () => document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth' }) },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="text-xl font-bold font-minecraft text-primary hover:text-primary/80 transition-colors">
              CRAFT & BUILD
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => {
              if (item.isRoute) {
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className="text-foreground hover:text-primary transition-colors font-medium"
                  >
                    {item.name}
                  </Link>
                );
              }
              if (item.external) {
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground hover:text-primary transition-colors font-medium"
                  >
                    {item.name}
                  </a>
                );
              }
              return (
                <button
                  key={item.name}
                  onClick={item.action}
                  className="text-foreground hover:text-primary transition-colors font-medium cursor-pointer bg-transparent border-none"
                >
                  {item.name}
                </button>
              );
            })}
            {isAdmin && (
              <Link to="/admin" className="text-foreground hover:text-primary transition-colors font-medium flex items-center gap-1">
                <Settings className="h-4 w-4" />
                Admin
              </Link>
            )}
            <AuthButton />
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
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
              {navItems.map((item) => {
                if (item.isRoute) {
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className="text-foreground hover:text-primary transition-colors font-medium py-2"
                    >
                      {item.name}
                    </Link>
                  );
                }
                if (item.external) {
                  return (
                    <a
                      key={item.name}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsMenuOpen(false)}
                      className="text-foreground hover:text-primary transition-colors font-medium py-2"
                    >
                      {item.name}
                    </a>
                  );
                }
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      item.action?.();
                      setIsMenuOpen(false);
                    }}
                    className="text-foreground hover:text-primary transition-colors font-medium py-2 text-left cursor-pointer bg-transparent border-none"
                  >
                    {item.name}
                  </button>
                );
              })}
              {isAdmin && (
                <Link 
                  to="/admin" 
                  className="text-foreground hover:text-primary transition-colors font-medium py-2 flex items-center gap-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Settings className="h-4 w-4" />
                  Admin
                </Link>
              )}
              <AuthButton />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;