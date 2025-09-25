import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Play, Heart } from "lucide-react";

const FeaturedBuilds = () => {
  const builds = [
    {
      id: 1,
      title: "Mega Redstone Farm Complex",
      description: "Fully automated farm system with multiple crop types and efficient item sorting.",
      image: "/placeholder.svg",
      category: "Redstone",
      likes: 1247,
      downloads: 892,
      youtubeLink: "#",
    },
    {
      id: 2,
      title: "Medieval Castle & Village",
      description: "Detailed medieval build with custom terrain and interior decorations.",
      image: "/placeholder.svg",
      category: "Architecture",
      likes: 2156,
      downloads: 1340,
      youtubeLink: "#",
    },
    {
      id: 3,
      title: "Modern City District",
      description: "Contemporary cityscape with skyscrapers, roads, and urban planning.",
      image: "/placeholder.svg",
      category: "Modern",
      likes: 983,
      downloads: 567,
      youtubeLink: "#",
    },
  ];

  const categories = ["All", "Redstone", "Architecture", "Modern", "Farms", "Decorations"];

  return (
    <section id="builds" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            FEATURED BUILDS
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore our most popular builds, complete with world downloads, schematics, and detailed video tutorials.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {categories.map((category) => (
            <Button
              key={category}
              variant={category === "All" ? "default" : "outline"}
              className="rounded-block hover-lift"
            >
              {category}
            </Button>
          ))}
        </div>

        {/* Builds Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {builds.map((build) => (
            <Card 
              key={build.id} 
              className="overflow-hidden hover-lift block-shadow border-0 bg-card-pattern"
            >
              {/* Build Image */}
              <div className="relative h-48 bg-muted">
                <img
                  src={build.image}
                  alt={build.title}
                  className="w-full h-full object-cover pixelated"
                />
                <div className="absolute top-3 left-3">
                  <Badge variant="secondary" className="rounded-block font-bold">
                    {build.category}
                  </Badge>
                </div>
                <div className="absolute top-3 right-3 flex gap-2">
                  <div className="flex items-center gap-1 bg-background/80 backdrop-blur-sm px-2 py-1 rounded-block text-sm">
                    <Heart className="h-3 w-3 text-destructive" />
                    <span className="font-medium">{build.likes}</span>
                  </div>
                </div>
              </div>

              <CardHeader>
                <CardTitle className="font-minecraft text-lg">{build.title}</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  {build.description}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Download className="h-4 w-4" />
                      {build.downloads} downloads
                    </span>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 bg-accent hover:bg-accent/90 rounded-block"
                    >
                      <Play className="mr-1 h-4 w-4" />
                      Watch
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="flex-1 rounded-block hover:bg-primary hover:text-primary-foreground"
                    >
                      <Download className="mr-1 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button 
            size="lg" 
            variant="outline" 
            className="border-primary text-primary hover:bg-primary hover:text-primary-foreground rounded-block font-bold px-8"
          >
            View All Builds
          </Button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedBuilds;