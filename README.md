# craftech26

App Overview & Objectives

App Name (working): CRAFT AND BUILD
Purpose: A personal portfolio for showcasing your Minecraft builds and tutorials, allowing users to download worlds and schematics, watch tutorial videos, and engage with community-submitted screenshots under your moderation.

Goals:

Central hub for all your Minecraft creations.

Provide secure, on-site downloads for world and schematic files.

Educate users with a Litematica guide.

Facilitate community interaction through comments and verified submissions.

Target Audience

YouTube viewers who follow your tutorials.

Minecraft builders & learners seeking schematics and builds.

Casual fans browsing for inspiration.

Mix of users requires a clear, engaging browsing experience with categories and filters.

Core Features & Functionality

Portfolio Uploads (Admin Only)

Upload world files, schematic files, and YouTube links.

Add title, thumbnail, and description.

Assign categories/tags.

Secure authentication for admin (you).

Community Showcase

Registered users submit screenshots or small builds.

Submissions are pending until approved by admin.

Comments

Registered users can comment on builds.

Admin moderation tools to handle spam or inappropriate content.

Litematica Guide Page

Static tutorial with text and images explaining how to use schematics.

Browsing & Organization

List view of builds with thumbnails, titles, short description, and video link.

Filters by categories/tags (Redstone, Farms, Decorations, etc.).

Optional future toggle for grid view.

Responsive Design

Desktop-first but mobile-friendly.

Minecraft-themed UI with pixelated fonts, block-style buttons, and subtle textures.

High-Level Technical Stack Recommendations

Backend & Database: Supabase (PostgreSQL + Storage + Auth)

Pros: Unified system for database, file storage, and authentication; free tier sufficient for initial use; scalable.

Frontend: Modern web stack (HTML, CSS, JavaScript)

Optional frameworks: React.js or Vue.js for interactive UI (especially for filtering and comments).

File Storage: Supabase Storage

Stores world files, schematics, thumbnails, and community screenshots.

Ensures secure, admin-only upload.

Conceptual Data Model

Users Table

id, username, email, password_hash, role (admin/user)

Builds Table

id, title, description, thumbnail_url, world_file_url, schematic_file_url, youtube_link, categories/tags, upload_date

Comments Table

id, user_id, build_id, comment_text, timestamp

Community Submissions Table

id, user_id, image_url, description, status (pending/approved), timestamp

User Interface Design Principles

Minecraft-themed styling (pixelated fonts, block icons, subtle textures).

Clean, readable layouts for list view and filters.

Clear call-to-action buttons for downloads, video links, and submission approvals.

Consistent mobile-friendly responsiveness without cluttering the theme.

Security Considerations

Admin-only access for uploads.

Registered users only for comments and submissions.

Moderation workflow for community content.

Supabase storage access rules to prevent unauthorized file downloads or uploads.

Optional: CAPTCHA on registration, rate-limiting, and two-factor authentication for admin.

Development Phases / Milestones

Phase 1: Core Portfolio

Set up Supabase backend and storage.

Implement admin upload interface.

Display builds in list view with categories/tags.

Secure admin-only upload.

Phase 2: User Interaction

User registration/login system.

Commenting on builds.

Community submission workflow (pending approval).

Phase 3: Litematica Guide & UI Polish

Add static guide page with text/images.

Apply Minecraft-themed UI styling and responsive design.

Phase 4: Testing & Launch

Test uploads, downloads, comment system, and security rules.

Optimize UX for desktop + mobile.

Potential Challenges & Solutions

High download traffic → Supabase Storage should handle moderate traffic; consider CDN if downloads scale.

Spam comments/submissions → Registration, moderation, CAPTCHA, and rate limits.

File size limits → Supabase has limits per file; ensure files are within allowed sizes or split large builds.

Future Expansion Possibilities

Multiple creators with roles and permissions.

Grid view toggle for browsing builds.

Search functionality by title or tag.

Interactive Litematica guides with videos or demos.

Analytics dashboard to track popular builds/downloads.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://craftech26.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6919cf9c-5887-4e4b-bb53-b83b8878d468).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
