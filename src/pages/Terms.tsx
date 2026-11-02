import { Seo } from "@/components/Seo";
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

const Terms = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <Seo title="Terms of Service — Craft & Build" description="The rules for using Craft & Build, its downloads and community features." path="/terms" />
      <main className="flex-1 container mx-auto px-4 py-8 pt-24 max-w-4xl">
        <div className="prose prose-lg max-w-none">
          <h1 className="text-4xl font-bold font-minecraft mb-8">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2024</p>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Welcome to CRAFT & BUILD</h2>
            <p className="mb-4">
              These Terms of Service ("Terms") govern your use of CRAFT & BUILD, a platform dedicated 
              to sharing Minecraft builds, schematics, and tutorials. By accessing or using our 
              platform, you agree to be bound by these Terms.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Acceptance of Terms</h2>
            <p className="mb-4">
              By creating an account or using our services, you confirm that you:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Are at least 13 years old (or have parental consent)</li>
              <li>Have the legal capacity to enter into these Terms</li>
              <li>Will comply with all applicable laws and regulations</li>
              <li>Agree to follow our community guidelines</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Platform Services</h2>
            <p className="mb-4">
              CRAFT & BUILD provides the following services:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Minecraft build sharing and download platform</li>
              <li>Schematic and world file hosting</li>
              <li>Community interaction features (comments, favorites)</li>
              <li>Build tutorials and guides</li>
              <li>User profiles and build showcases</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">User Accounts and Responsibilities</h2>
            
            <h3 className="text-xl font-semibold mb-3">Account Security</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>You are responsible for maintaining the security of your account</li>
              <li>Keep your login credentials confidential</li>
              <li>Notify us immediately of any unauthorized access</li>
              <li>You are liable for all activities under your account</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">User Conduct</h3>
            <p className="mb-4">You agree not to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Upload content that violates Minecraft's terms of service</li>
              <li>Share builds containing inappropriate or offensive material</li>
              <li>Infringe on others' intellectual property rights</li>
              <li>Attempt to hack, disrupt, or damage our platform</li>
              <li>Create multiple accounts to circumvent restrictions</li>
              <li>Spam or harass other users</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Content Guidelines</h2>
            
            <h3 className="text-xl font-semibold mb-3">Build Submissions</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Only upload builds you have created or have permission to share</li>
              <li>Provide accurate descriptions and appropriate categorization</li>
              <li>Ensure schematics and world files are functional and virus-free</li>
              <li>Include proper credit for collaborative builds</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Content Moderation</h3>
            <p className="mb-4">
              We reserve the right to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Review and moderate all uploaded content</li>
              <li>Remove builds that violate these Terms</li>
              <li>Suspend or terminate accounts for repeated violations</li>
              <li>Edit build descriptions for clarity or compliance</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Intellectual Property</h2>
            
            <h3 className="text-xl font-semibold mb-3">Your Content</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>You retain ownership of your original build creations</li>
              <li>By uploading public builds, you grant others permission to download and use them</li>
              <li>You are responsible for respecting others' intellectual property</li>
              <li>We do not claim ownership of your builds</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Platform Content</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Our platform design, features, and branding are our intellectual property</li>
              <li>You may not copy or reproduce our platform without permission</li>
              <li>User-generated tutorials and guides remain owned by their creators</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Admin and Moderation Rights</h2>
            <p className="mb-4">
              Platform administrators have the right to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Approve or reject build submissions for featured showcases</li>
              <li>Manage user permissions and access levels</li>
              <li>Remove content that violates community standards</li>
              <li>Make final decisions on disputes and violations</li>
              <li>Update platform features and policies as needed</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Privacy and Data</h2>
            <p className="mb-4">
              Your privacy is important to us. Please review our Privacy Policy to understand 
              how we collect, use, and protect your information. By using our platform, you 
              consent to our data practices as described in the Privacy Policy.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Disclaimers and Limitations</h2>
            
            <h3 className="text-xl font-semibold mb-3">Service Availability</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>We strive for 99% uptime but cannot guarantee uninterrupted service</li>
              <li>Maintenance and updates may temporarily affect availability</li>
              <li>We are not responsible for issues caused by third-party services</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Content Disclaimer</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>User-generated content is not endorsed or verified by us</li>
              <li>Download and use builds at your own risk</li>
              <li>We are not responsible for corrupted or malicious files</li>
              <li>Always backup your Minecraft worlds before importing new content</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Termination</h2>
            <p className="mb-4">
              We may terminate or suspend your account if you:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Violate these Terms of Service</li>
              <li>Engage in harmful or illegal activities</li>
              <li>Repeatedly upload inappropriate content</li>
              <li>Abuse other users or our platform</li>
            </ul>
            <p className="mb-4">
              You may also delete your account at any time through your profile settings.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Changes to Terms</h2>
            <p className="mb-4">
              We may update these Terms from time to time to reflect changes in our services 
              or legal requirements. We will notify users of significant changes via email or 
              platform announcement. Continued use of our platform after changes take effect 
              constitutes acceptance of the new Terms.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Contact Information</h2>
            <p className="mb-4">
              If you have questions about these Terms of Service, please contact us:
            </p>
            <p className="mb-2">Email: support@craftandbuild.com</p>
            <p className="mb-2">Admin: Shiba Karki (shibakk888@gmail.com)</p>
            <p className="mb-4">
              We will respond to your inquiry within 48 hours.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Governing Law</h2>
            <p className="mb-4">
              These Terms are governed by applicable laws. Any disputes will be resolved through 
              appropriate legal channels. We encourage users to contact us first to resolve any 
              issues amicably.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;