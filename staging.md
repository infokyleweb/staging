# Staging Environment - Agents Platform

## Overview
This staging environment provides a safe testing space for the Agents legal documentation platform before production deployment.

## Environment Configuration

### Database
- Uses separate PostgreSQL database instance for staging
- Environment variable: `STAGING_DATABASE_URL`
- Isolated from production data

### Authentication
- Staging-specific user accounts and credentials
- Environment variables: `STAGING_ADMIN_HASH`, `STAGING_LAWYER_HASH`
- Separate session management

### File Storage
- Dedicated uploads directory: `uploads-staging/`
- Isolated document storage from production

### API Endpoints
- Staging-specific API prefix: `/api/staging/`
- Separate authentication middleware
- Independent notification system

## Staging Users
- Admin: staging-admin@agents.ca (password: staging123)
- Test Lawyer: test-lawyer@agents.ca (password: staging123)

## Deployment Commands
- Development: `npm run dev:staging`
- Build: `npm run build:staging`
- Start: `npm run start:staging`

## Testing Checklist
- [ ] Authentication system
- [ ] Admin panel functionality
- [ ] Case management operations
- [ ] Document upload/download
- [ ] Notification system
- [ ] Real-time updates
- [ ] Security configurations

## Data Management
- Staging data reset available via: `npm run reset:staging`
- Sample data seeding: `npm run seed:staging`
- Backup/restore utilities available

Created: July 20, 2025