import { Button } from "@/components/ui/button";
import { Youtube, Twitter, MessageCircle, Github } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AdminBuildUpload from './AdminBuildUpload';
import { useAdmin } from '@/hooks/useAdmin';
import logo from "@/assets/logo.png";

const Footer = () => {
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();
  
  const footerLinks = [
    {
      title: "Builds",
      links: [
        { name: "Featured Builds", href: "/#builds" },
        { name: "Redstone Creations", href: "/builds?tag=redstone" },
        { name: "Architecture", href: "/builds?category=architecture" },
        { name: "Modern Builds", href: "/builds?tag=modern" },
      ],
    },
    {
      title: "Resources",
      links: [
        { name: "Litematica Guide", href: "/litematica-guide" },
        { name: "3D Schematic Viewer", href: "/3d-view" },
        { name: "Video Tutorials", href: "https://www.youtube.com/@crafTech26" },
        ...(isAdmin ? [
          { name: "Download Center", href: "/admin" },
          { name: "Build Requests", href: "/build-requests" },
        ] : []),
      ],
    },
    {
      title: "Community",
      links: [
        { name: "Showcase", href: "/community-builds" },
        { name: "Submit Build", href: "/#community" },
        { name: "Discord Server", href: "#discord" },
        { name: "Build Contest", href: "#contest", comingSoon: true },
      ],
    },
  ];

  const socialLinks = [
    { name: "YouTube", icon: Youtube, href: "https://www.youtube.com/@crafTech26", color: "bg-[hsl(var(--youtube))] hover:bg-[hsl(var(--youtube))]/90" },
    { name: "Discord", icon: MessageCircle, href: "#discord", color: "bg-[hsl(var(--discord))] hover:bg-[hsl(var(--discord))]/90" },
    { name: "Twitter", icon: Twitter, href: "#twitter", color: "bg-[hsl(var(--twitter))] hover:bg-[hsl(var(--twitter))]/90" },
    { name: "GitHub", icon: Github, href: "#github", color: "bg-[hsl(var(--github))] hover:bg-[hsl(var(--github))]/90" },
  ];

  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-12">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Brand Section */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4 group w-fit cursor-logo">
              <img 
                src={logo} 
                alt="Craft & Build" 
                className="h-10 w-10 transition-all duration-300 group-hover:drop-shadow-[0_0_12px_rgba(59,130,246,0.8)] group-hover:brightness-110" 
              />
              <h3 className="text-2xl font-bold font-minecraft group-hover:opacity-80 transition-opacity">CRAFT & BUILD</h3>
            </Link>
            <p className="text-primary-foreground/80 mb-6 leading-relaxed">
              Your ultimate destination for Minecraft builds, tutorials, and community creations. 
              Building amazing worlds, one block at a time.
            </p>
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <Button
                  key={social.name}
                  size="sm"
                  className={`${social.color} text-white border-0 rounded-block p-2`}
                  onClick={() => window.open(social.href, '_blank')}
                  aria-label={`Open ${social.name}`}
                >
                  <social.icon className="h-4 w-4" />
                </Button>
              ))}
            </div>
          </div>

          {/* Links Sections */}
          {footerLinks.map((section) => (
            <div key={section.title}>
              <h4 className="font-bold font-minecraft mb-4 text-lg">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.name}>
                    {link.href.startsWith('/') ? (
                      <Link
                        to={link.href}
                        className="text-primary-foreground/70 hover:text-primary-foreground transition-colors inline-flex items-center gap-2"
                      >
                        {link.name}
                        {'comingSoon' in link && link.comingSoon && (
                          <span className="text-xs bg-primary-foreground/20 px-1.5 py-0.5 rounded">Soon</span>
                        )}
                      </Link>
                    ) : (
                      <button
                        onClick={() => {
                          if (link.href.startsWith('#')) {
                            if (link.href === '#contest') {
                              // Coming soon - do nothing for now
                              return;
                            }
                            const element = document.getElementById(link.href.substring(1));
                            element?.scrollIntoView({ behavior: 'smooth' });
                          } else {
                            window.open(link.href, '_blank');
                          }
                        }}
                        className="text-primary-foreground/70 hover:text-primary-foreground transition-colors cursor-pointer bg-transparent border-none text-left inline-flex items-center gap-2"
                      >
                        {link.name}
                        {'comingSoon' in link && link.comingSoon && (
                          <span className="text-xs bg-primary-foreground/20 px-1.5 py-0.5 rounded">Soon</span>
                        )}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter Section */}
        <div className="border-t border-primary-foreground/20 pt-8 mb-8">
          <div className="max-w-md">
            <h4 className="font-bold font-minecraft mb-2">Stay Updated</h4>
            <p className="text-primary-foreground/70 text-sm mb-4">
              Get notified when new builds and tutorials are released.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-3 py-2 bg-primary-foreground/10 border border-primary-foreground/20 rounded-block text-primary-foreground placeholder:text-primary-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary-foreground/50"
              />
              <Button 
                className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold"
                onClick={() => {
                  // Add newsletter subscription logic here
                  console.log('Newsletter subscription clicked');
                }}
              >
                Subscribe
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-primary-foreground/20 pt-6 flex flex-col sm:flex-row justify-between items-center text-sm text-primary-foreground/70">
          <p>&copy; 2024 CRAFT & BUILD. All rights reserved.</p>
          <div className="flex items-center gap-6 mt-4 sm:mt-0">
            <AdminBuildUpload />
            <Link to="/privacy" className="hover:text-primary-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-primary-foreground transition-colors">
              Terms of Service
            </Link>
            <button 
              onClick={() => {
                const element = document.getElementById('contact');
                element?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-primary-foreground transition-colors bg-transparent border-none cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;