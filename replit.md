# Agents - Police Officer Database System

## Overview
Agents is a comprehensive database management system designed for legal professionals to track and manage information about police officers involved in legal cases. It provides tools for searching officers, viewing their case histories, managing documents, and adding professional comments for legal proceedings. The system aims to streamline the workflow for criminal lawyers by providing a centralized platform for managing critical case-related information about police officers.

## User Preferences
Preferred communication style: Simple, everyday language.
Landing page style: Keep it simple and professional, not promotional - this is an internal tool for criminal lawyers.

## System Architecture
The application features a full-stack architecture with distinct frontend and backend components.

### Frontend
- **Framework**: React 18 with TypeScript.
- **Routing**: Wouter for lightweight client-side routing.
- **UI Library**: shadcn/ui components built on Radix UI primitives, styled with Tailwind CSS using a custom legal-themed color palette.
- **State Management**: TanStack Query for server state and React hooks for local state.
- **Form Handling**: React Hook Form with Zod validation.
- **UI/UX Decisions**: Simple and professional design suitable for legal professionals. Features include a streamlined login page combining connection and inscription, a profile management page, and an interactive officer profile preview with quick action buttons. The statistics page is designed as a personalized lawyer dashboard with favorites, severity-based tracking, and real-time activity feeds. Case profiles feature an enhanced UI with colored sections for legal representation and violations, a card-based layout, and organized action buttons.

### Backend
- **Framework**: Express.js with TypeScript.
- **Database ORM**: Drizzle ORM with PostgreSQL dialect for type-safe operations.
- **File Uploads**: Multer middleware for handling PDF document uploads, stored locally.
- **API Design**: RESTful endpoints with centralized error handling.

### Database Schema
The system manages `Officers`, `Cases`, `Comments`, and `Documents`.
- **Officers**: Core information (name, matricule, department, rank, TQE certification).
- **Cases**: Legal cases associated with officers, including assigned lawyer/firm and violation tracking.
- **Comments**: Professional annotations with severity levels.
- **Documents**: PDF documents linked to cases.

### Core Features
- **Officer Management**: Add, edit, and view officer profiles, including a comprehensive audit trail. Features TQE certification tracking and duplicate officer detection.
- **Case Management**: Create, edit, and manage cases, including lawyer assignment and tracking of specific violations.
- **Comment System**: Add professional comments with predefined templates and visual severity indicators.
- **Document Management**: Upload and access PDF documents linked to cases.
- **Search & Filtering**: Robust search functionality for officers and cases.
- **User Dashboard**: Personalized statistics page with officer tracking ("Agents à suivre"), favorites system, and categorized activity feeds.
- **Admin Panel**: Comprehensive management system for lawyer accounts (CRUD, approval/rejection workflow, search, authentication synchronization). Includes a feedback analytics dashboard and a help page comment system.
- **Notifications**: Real-time notification system for updates on followed officers, with a bell icon and unread count.
- **Tutorials**: Interactive step-by-step guided tours for key functionalities.
- **Authentication**: Session-based authentication now uses PostgreSQL for user storage with secure password hashing (bcrypt). Features secure password change and admin password reset capabilities.

## External Dependencies

### Core Technologies
- **PostgreSQL**: Primary database for all application data.
- **@neondatabase/serverless**: PostgreSQL database driver for serverless environments.
- **drizzle-orm**: Type-safe ORM for database interactions.
- **@tanstack/react-query**: For server state management and caching.
- **@radix-ui/***: Accessible UI primitives used by shadcn/ui.
- **tailwindcss**: Utility-first CSS framework for styling.
- **multer**: Middleware for handling multi-part form data, primarily for file uploads.
- **bcrypt**: Library for password hashing.

### Development Tools
- **Vite**: Fast build tool and development server for the frontend.
- **TypeScript**: For static type checking across the entire application.
- **tsx**: Used for executing TypeScript files in the backend development environment.