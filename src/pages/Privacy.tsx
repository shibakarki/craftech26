import { Seo } from "@/components/Seo";
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

const Privacy = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <Seo title="Privacy Policy — Craft & Build" description="How Craft & Build collects, uses and protects your data." path="/privacy" />
      <main className="flex-1 container mx-auto px-4 py-8 pt-24 max-w-4xl">
        <div className="prose prose-lg max-w-none">
          <h1 className="text-4xl font-bold font-minecraft mb-8">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2024</p>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Introduction</h2>
            <p className="mb-4">
              Welcome to CRAFT & BUILD! We are committed to protecting your privacy and ensuring 
              you have a positive experience on our platform. This Privacy Policy explains how we 
              collect, use, and protect your information when you use our Minecraft builds sharing platform.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Information We Collect</h2>
            
            <h3 className="text-xl font-semibold mb-3">Account Information</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Email address for account creation and communication</li>
              <li>Username for your profile identification</li>
              <li>Profile information you choose to share</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Build Content</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>Minecraft world files and schematics you upload</li>
              <li>Screenshots and images of your builds</li>
              <li>Build descriptions, titles, and metadata</li>
              <li>Comments and interactions on builds</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3">Usage Data</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>How you interact with builds and features</li>
              <li>Download and view statistics</li>
              <li>Technical information for platform improvement</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">How We Use Your Information</h2>
            <ul className="list-disc pl-6 mb-4">
              <li>Provide and maintain our Minecraft builds sharing service</li>
              <li>Enable you to upload, share, and download builds</li>
              <li>Facilitate community interactions and comments</li>
              <li>Send important updates about your account or builds</li>
              <li>Improve our platform based on usage patterns</li>
              <li>Ensure platform security and prevent abuse</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Information Sharing</h2>
            <p className="mb-4">
              We do not sell your personal information. We only share information in these limited circumstances:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Public Builds:</strong> Builds you choose to make public are visible to all users</li>
              <li><strong>Community Features:</strong> Your username and public profile information appear with your builds</li>
              <li><strong>Legal Requirements:</strong> When required by law or to protect our platform</li>
              <li><strong>Service Providers:</strong> With trusted partners who help us operate the platform</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Data Security</h2>
            <p className="mb-4">
              We implement appropriate security measures to protect your information:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Encrypted data transmission and storage</li>
              <li>Regular security audits and updates</li>
              <li>Access controls and authentication</li>
              <li>Secure backup and recovery systems</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Your Rights</h2>
            <p className="mb-4">You have the right to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Access and download your personal data</li>
              <li>Correct or update your information</li>
              <li>Delete your account and associated data</li>
              <li>Control the visibility of your builds</li>
              <li>Opt out of non-essential communications</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Minecraft Content</h2>
            <p className="mb-4">
              Please note that:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>All uploads must comply with Minecraft's terms of service</li>
              <li>You retain ownership of your original builds and creations</li>
              <li>By sharing builds publicly, you grant others permission to download and use them</li>
              <li>We respect Minecraft's intellectual property and community guidelines</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Contact Us</h2>
            <p className="mb-4">
              If you have questions about this Privacy Policy or your data, please contact us at:
            </p>
            <p className="mb-2">Email: privacy@craftandbuild.com</p>
            <p className="mb-4">
              We will respond to your inquiry within 30 days.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Changes to This Policy</h2>
            <p className="mb-4">
              We may update this Privacy Policy from time to time. We will notify you of any 
              significant changes by email or through our platform. Your continued use of 
              CRAFT & BUILD after changes become effective constitutes acceptance of the new policy.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;