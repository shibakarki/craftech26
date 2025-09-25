import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Upload, MessageCircle, Shield } from "lucide-react";

const CommunityShowcase = () => {
  const submissions = [
    {
      id: 1,
      title: "My Take on the Castle",
      author: "BuilderPro42",
      description: "Recreated your medieval castle with my own twist - added a moat and drawbridge!",
      image: "/placeholder.svg",
      status: "approved",
      likes: 89,
    },
    {
      id: 2,
      title: "Redstone Farm Modification",
      author: "RedstoneWiz",
      description: "Improved the efficiency of your farm design by 30% with these modifications.",
      image: "/placeholder.svg",
      status: "approved",
      likes: 156,
    },
    {
      id: 3,
      title: "Miniature Version",
      author: "TinyBuilder",
      description: "Created a compact version of your city district perfect for survival worlds.",
      image: "/placeholder.svg",
      status: "approved",
      likes: 203,
    },
  ];

  return (
    <section id="community" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold font-minecraft text-primary mb-4">
            COMMUNITY SHOWCASE
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            See how our community members have reimagined and improved upon the featured builds. 
            Share your own creations and get featured!
          </p>
        </div>

        {/* Community Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          <div className="text-center">
            <div className="bg-accent/10 rounded-block p-4 mb-3 inline-block">
              <Users className="h-8 w-8 text-accent mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">2.4K+</h3>
            <p className="text-muted-foreground">Community Members</p>
          </div>
          <div className="text-center">
            <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
              <Upload className="h-8 w-8 text-primary mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">847</h3>
            <p className="text-muted-foreground">Submissions</p>
          </div>
          <div className="text-center">
            <div className="bg-accent/10 rounded-block p-4 mb-3 inline-block">
              <MessageCircle className="h-8 w-8 text-accent mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">5.1K</h3>
            <p className="text-muted-foreground">Comments</p>
          </div>
          <div className="text-center">
            <div className="bg-primary/10 rounded-block p-4 mb-3 inline-block">
              <Shield className="h-8 w-8 text-primary mx-auto" />
            </div>
            <h3 className="text-2xl font-bold text-primary">100%</h3>
            <p className="text-muted-foreground">Moderated</p>
          </div>
        </div>

        {/* Featured Community Submissions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {submissions.map((submission) => (
            <Card 
              key={submission.id} 
              className="overflow-hidden hover-lift block-shadow border-0 bg-card-pattern"
            >
              {/* Submission Image */}
              <div className="relative h-40 bg-muted">
                <img
                  src={submission.image}
                  alt={submission.title}
                  className="w-full h-full object-cover pixelated"
                />
                <div className="absolute top-3 right-3">
                  <Badge variant="default" className="rounded-block bg-primary text-primary-foreground">
                    Featured
                  </Badge>
                </div>
              </div>

              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-minecraft">{submission.title}</CardTitle>
                <CardDescription className="text-sm">
                  by <span className="font-medium text-primary">{submission.author}</span>
                </CardDescription>
              </CardHeader>

              <CardContent>
                <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                  {submission.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-primary">
                    {submission.likes} likes
                  </span>
                  <Button size="sm" variant="outline" className="rounded-block">
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <div className="bg-primary/5 rounded-lg p-8 inline-block">
            <h3 className="text-2xl font-bold text-primary mb-4">Share Your Creation</h3>
            <p className="text-muted-foreground mb-6 max-w-md">
              Built something amazing inspired by our tutorials? 
              Share it with the community and get featured!
            </p>
            <Button 
              size="lg" 
              className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-block font-bold px-8"
            >
              <Upload className="mr-2 h-5 w-5" />
              Submit Your Build
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CommunityShowcase;