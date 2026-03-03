import { Button } from "@/components/ui/button";
import { Play, Download, Users } from "lucide-react";
import heroImage from "@/assets/hero-castle.jpg";

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-hero-pattern opacity-95" />
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-30" 
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/20" />
      
      {/* Floating Particles */}
      <div className="absolute inset-0">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-accent rounded-sm animate-float opacity-30"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
            }}
          />
        ))}
      </div>

      <div className="container relative z-10 text-center text-primary-foreground px-4">
        <div className="animate-fade-in-up">
          <h1 className="text-4xl sm:text-5xl md:text-7xl 3xl:text-8xl 4k:text-9xl font-bold font-minecraft mb-6 tracking-wider">
            CRAFT & BUILD
          </h1>
          <p className="text-lg sm:text-xl md:text-2xl 3xl:text-3xl mb-8 max-w-3xl 3xl:max-w-4xl mx-auto font-medium opacity-90">
            Discover amazing Minecraft builds, download world files and schematics, 
            and learn with comprehensive tutorials from an experienced builder.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Button 
              size="lg" 
              className="bg-accent hover:bg-accent/90 text-accent-foreground font-bold px-8 py-4 rounded-block hover-lift"
              onClick={() => window.open('https://www.youtube.com/@crafTech26', '_blank')}
            >
              <Play className="mr-2 h-5 w-5" />
              Watch Tutorials
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="border-primary-foreground/60 bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary font-bold px-8 py-4 rounded-block hover-lift"
              onClick={() => document.getElementById('builds')?.scrollIntoView({ behavior: 'smooth' })}
            >
              <Download className="mr-2 h-5 w-5" />
              Browse Builds
            </Button>
          </div>

          <div className="flex flex-wrap justify-center gap-8 text-primary-foreground/80">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              <span className="font-medium">Community Driven</span>
            </div>
            <div className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              <span className="font-medium">Free Downloads</span>
            </div>
            <div className="flex items-center gap-2">
              <Play className="h-5 w-5" />
              <span className="font-medium">Video Tutorials</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};

export default Hero;