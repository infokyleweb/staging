# Agents - Police Officer Database System

## Overview

Agents is a comprehensive database management system designed for legal professionals to track and manage information about police officers involved in legal cases. The application provides tools for searching officers, viewing their case histories, managing documents, and adding professional comments for legal proceedings.

## System Architecture

The application follows a full-stack architecture with clear separation between frontend and backend:

- **Frontend**: React-based SPA using TypeScript, Vite for bundling, and shadcn/ui components
- **Backend**: Express.js REST API with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **File Storage**: Local file system for document uploads
- **State Management**: TanStack Query for server state management

## Key Components

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom legal-themed color palette
- **State Management**: TanStack Query for API state, React hooks for local state
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **File Uploads**: Multer middleware for PDF document handling
- **API Design**: RESTful endpoints with proper HTTP status codes
- **Error Handling**: Centralized error middleware

### Database Schema
The system manages four main entities:
- **Officers**: Core officer information (name, matricule, department, rank)
- **Cases**: Legal cases associated with officers
- **Comments**: Professional annotations from legal practitioners
- **Documents**: PDF documents linked to cases

### Authentication & Authorization
Currently uses session-based approach with placeholder user information. The system is designed to be extended with proper authentication mechanisms.

## Data Flow

1. **Search Flow**: Users input search criteria → Frontend validates and sends API request → Backend queries database with filters → Results returned and displayed
2. **Officer Profile Flow**: User selects officer → Detailed API call fetches officer data with related cases and comments → Modal displays comprehensive profile
3. **Document Management**: PDF uploads processed through Multer → Stored locally with metadata in database → Accessible through document viewer
4. **Comment System**: Legal professionals add annotated comments → Validated and stored with severity levels → Displayed in officer profiles

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database driver optimized for serverless
- **drizzle-orm**: Type-safe ORM for database operations
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **multer**: File upload handling middleware

### Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Static type checking
- **tsx**: TypeScript execution for development

## Deployment Strategy

The application is configured for deployment on Replit with autoscaling capabilities:

- **Development**: Hot reloading with Vite dev server and tsx for backend
- **Build Process**: Vite builds frontend to `dist/public`, esbuild bundles backend to `dist/index.js`
- **Production**: Serves static files from Express with built backend
- **Database**: PostgreSQL module enabled in Replit environment
- **Port Configuration**: Backend runs on port 5000, mapped to external port 80

The system uses environment variables for database connectivity and supports both development and production configurations.

## User Preferences

Preferred communication style: Simple, everyday language.
Landing page style: Keep it simple and professional, not promotional - this is an internal tool for criminal lawyers.

## Changelog

Changelog:
- June 24, 2025. Initial setup
- June 24, 2025. Added Statistics and Help pages with full navigation system
- June 24, 2025. Implemented complete lawyer onboarding system with Barreau du Québec validation
- June 24, 2025. Simplified login page to combine connexion and inscription in single interface
- June 24, 2025. Removed landing page - login page is now the first page, improved text visibility
- June 24, 2025. Fixed authentication issues, improved navigation bar layout and responsiveness
- June 24, 2025. Added profile management page with clickable profile icon in header
- June 24, 2025. Created officer addition functionality with validation and proper form interface
- June 24, 2025. Added case-specific commenting system and fixed search/filter functionality
- June 24, 2025. Implemented case editing functionality with validation and proper update flow
- June 24, 2025. Replaced placeholder timeline with functional chronological view of all activities
- June 24, 2025. Rebranded application to "Agents" - simple and direct naming
- June 24, 2025. Added TQE certification tracking with expiry dates for breathalyzer evidence validation
- June 24, 2025. Implemented officer profile editing with complete audit trail system
- June 24, 2025. Created recent activities dashboard showing latest updates across all officers for quick overview
- June 24, 2025. Added comprehensive admin panel for lawyer registration management with approval/rejection workflow
- June 24, 2025. Recreated complete lawyer registration database with sample data and verification requests
- June 24, 2025. Added violation tracking system to cases - lawyers can now select from predefined violations (Charter rights, procedural violations, etc.)
- June 24, 2025. Implemented comment suggestions system - lawyers now have 15 predefined comment templates for common legal observations
- June 24, 2025. Enhanced statistics page with lawyer-focused features: favorites system, most commented officers, recent activities dashboard, and personalized tracking capabilities
- June 24, 2025. Completely redesigned statistics page as personalized lawyer dashboard with favorites system, severity-based officer tracking, real-time activity feeds, and intuitive star-based favorite management optimized for criminal law practice
- June 24, 2025. Connected "Agents à suivre" system to database with full functionality: lawyers can add officers to tracking list, view officer profiles by clicking names, and manage professional notes for each followed officer
- June 24, 2025. Added "Ping" functionality to officers directory: lawyers can now directly add any officer to their tracking list from the main officers table with green "Ping" buttons, streamlining the workflow for adding agents to follow
- June 24, 2025. Implemented interactive officer profile preview with quick action buttons: lawyers can now click "Aperçu" to see an instant popup with officer details, stats, and quick actions (follow, view profile, comment, documents) without leaving the current page
- June 24, 2025. Added lawyer assignment functionality to cases: lawyers can now see and assign which lawyer/law firm is in charge of each case, with fields for assigned lawyer name and law firm displayed prominently in case views and edit forms
- June 24, 2025. Added green bookmark icons to officer profiles in directory: lawyers can now quickly add officers to their tracking list by clicking the green bookmark icon on each officer card, with automatic navigation to statistics page
- June 24, 2025. Implemented dynamic bookmark system: green bookmarks now show active state when officers are being followed, with toggle functionality to add/remove from "Agents à suivre" list in real-time synchronization with statistics page
- June 24, 2025. Completed functional bookmark toggle system: clicking bookmark turns green when officer is added to tracking list, automatically updates statistics page "Agents à suivre" section, with instant visual feedback and proper API endpoints
- June 24, 2025. Streamlined lawyer dashboard: removed "most commented" and "most active" officer sections, replaced recent activities with organized tabs (All, Comments, Cases, Officers) for better categorization and navigation
- June 24, 2025. Added lawyer and law firm assignment tracking to case management: each case now displays assigned lawyer and law firm information with dedicated fields in add/edit case forms and prominent display in case views
- June 24, 2025. Enhanced case profile UI design: improved visual hierarchy with colored sections for legal representation (blue) and violations (red), better spacing, card-based layout with shadows, and organized action buttons for professional appearance
- June 24, 2025. Expanded lawyer data collection and admin management: added comprehensive registration fields (phone, law firm, specialization, years of experience), populated admin with 8 sample lawyers, enhanced Barreau du Québec verification with realistic API simulation including status checks and admission dates
- June 28, 2025. Completed comprehensive admin account management system: fixed authentication issues, implemented full CRUD operations for lawyer accounts (activate/suspend, edit profiles, delete accounts, reset passwords), enhanced verification request workflow with approval/rejection functionality, and established complete admin control over lawyer registration and account lifecycle with real-time database operations
- June 28, 2025. Added lawyer search functionality to admin interface: implemented real-time search filtering by name, email, barreau number, and law firm with instant results display and search result count, streamlining admin workflow for managing large numbers of lawyer accounts
- June 28, 2025. Redesigned admin interface for better usability: replaced lengthy alert sections with compact summary, simplified statistics cards to colored boxes, and condensed lawyer list to single-line entries with inline badges and actions, making the page more user-friendly and less overwhelming
- June 29, 2025. Fixed authentication system for all admin dashboard accounts: synchronized MemStorage and PostgreSQL password systems, added all missing lawyer accounts to MemStorage with default passwords, ensured complete account visibility in admin dashboard with 15 total lawyer accounts now accessible and manageable
- June 29, 2025. Implemented comprehensive real-time notification system: added notification bell in header with automatic count updates, created notifications for followed officers (comments, case updates, profile changes), designed concise notification format focusing on essential information only (e.g., "Marie-Claude Dubois - Profil modifié" with "Division: Poste 13 → Poste 14"), integrated visual severity indicators for critical comments (⚠️) and important comments (⚡)
- June 29, 2025. Created smart beta feedback system: implemented non-intrusive feedback widget with contextual timing (appears after 30 seconds, respects user frequency preferences), designed progressive feedback flow (quick rating for satisfied users, detailed forms for issues), added comprehensive feedback analytics dashboard for admins with rating distribution, bug tracking, feature requests, and exportable data insights, integrated across all main pages (database, admin, statistics) with page-specific context tracking
- June 29, 2025. Added help page comment system: users can now leave comments and suggestions directly on the help page via a dedicated comment box, all comments are automatically saved and displayed in a new "Commentaires d'aide" section in the admin panel with timestamps, user agent info, and delete functionality for admin management
- June 29, 2025. Enhanced help page contact form: added complete contact information collection (first name, last name, email, phone) with validation, improved admin display with clickable contact links, and optimized mobile-responsive design for the comments section in admin panel
- June 29, 2025. Implemented comprehensive step-by-step tutorial system: replaced basic tutorials with interactive guided tours featuring overlay tooltips, navigation controls (previous/next/skip), highlighted elements with smooth scrolling, and page-specific content for Database (search functionality) and Statistics (dashboard features) with professional UI design and proper positioning
- June 29, 2025. Fixed critical security vulnerabilities: restricted admin API access to admin@agents.ca only (removed unauthorized access for all other users), implemented password exclusion in all API responses to prevent exposure of hashed passwords, secured all admin routes with proper requireAdminAuth middleware, ensuring complete separation between admin and regular user access levels
- July 15, 2025. Migrated authentication system to use PostgreSQL database instead of MemStorage: updated login and authentication middleware to query database directly, added 8 lawyer accounts with properly hashed passwords (bcrypt with 12 salt rounds), ensured all accounts are stored in database with secure password hashing, verified admin access restrictions work correctly with database authentication
- July 15, 2025. Completed comprehensive password management system: implemented secure password change functionality for users with current password verification, added admin password reset capability for user account management, created PasswordInput component with show/hide toggle (eye icon) for enhanced user experience, integrated password features in profile page and login forms, added logout popup with comment collection system for user feedback, tested complete authentication flow with proper bcrypt hashing and database persistence
- July 15, 2025. Enhanced logout popup with beta context messaging: added prominent beta badge with TestTube icon, improved placeholder text emphasizing bug reporting and feature suggestions, added explanatory text about helping develop better legal platform, fixed logout functionality to properly clear authentication cookies and tokens, ensured complete session termination on logout
- July 20, 2025. Implemented comprehensive staging environment: created isolated staging storage with test data, added staging-specific API endpoints (/api/staging/*), built staging banner and control components for environment identification, implemented reset functionality for testing cycles, added environment variable configuration for staging credentials, integrated staging routes into main application with proper authentication and security isolation
- July 21, 2025. Built intelligent duplicate officer detection system: implemented matricule-based prevention with similarity scoring algorithm, created smart duplicate dialog showing exact and similar matches, added findSimilarOfficers and mergeOfficers methods to storage interface, integrated real-time duplicate checking in add officer workflow, designed professional user interface for handling duplicate scenarios with options to view existing profiles or proceed with creation, ensuring data integrity while providing lawyers full transparency about potential duplicates