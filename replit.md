# Dejoiy Mail — Workspace

## Overview

pnpm workspace monorepo using TypeScript. Enterprise email platform "Dejoiy Mail" with two frontend apps and a shared API backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS v4 + shadcn/ui

## Artifacts

- **Workspace Mailbox** (`artifacts/workspace-mailbox/`) — Gmail/Superhuman-style mail client. Preview: `/`
- **Super Admin Dashboard** (`artifacts/admin-dashboard/`) — Admin control center. Preview: `/admin/`
- **API Server** (`artifacts/api-server/`) — Shared Express 5 backend. Preview: `/api`

## Features

### Workspace Mailbox (Dejoiy Mail)
- Inbox, Starred, Sent, Drafts, Archive, Spam, Trash folders
- Compose and send messages to any user
- Reply to messages inline (thread view)
- Star/unstar messages
- Search across all messages
- Label-based organization (`/label/:labelId`)
- Dark theme default (premium design)

### Super Admin Dashboard (Dejoiy Admin)
- **Overview**: KPI cards (users, messages today, spam, storage, domains), email volume chart, recent activity feed
- **Users**: List with role/status management, suspension, storage quota display
- **Mailboxes**: Per-user mailbox management with storage usage
- **Domains**: Verified sender domain list with DNS records
- **Templates**: System-wide email template management (5 templates seeded)
- **Analytics**: Sent/received/spam metrics with 30-day trend chart
- **Logs**: Access logs and delivery logs with success/failed status badges
- **Security**: 2FA policy, session timeout, password rules, recent security events

## Database Schema

Tables: `users`, `messages`, `folders`, `labels`, `domains`, `templates`, `login_logs`, `email_logs`

Key columns added:
- `users.storageUsedMb`, `users.storageQuotaMb`
- `messages.preview`, `messages.hasAttachment`, `messages.threadId`, `messages.labelId`, `messages.isSpam`, `messages.isArchived`

## Important Notes

- `CURRENT_USER_ID = 1` is hardcoded as Alice Johnson (super_admin) in all backend routes
- Dark mode is default via `:root` CSS variables; `.light` class overrides — do NOT use `@apply dark` in TailwindCSS v4
- Import hooks from `@workspace/api-client-react`, never relative paths
- Use `req.log` in route handlers, never `console.log`
- Express 5 pattern: `async (req, res): Promise<void>`
- Run codegen: `pnpm --filter @workspace/api-client-react run generate` after editing OpenAPI spec
- Run DB push: `pnpm --filter @workspace/db run db:push`

## Seeded Data

- 5 users (Alice admin, Bob, Carol, David, Emma)
- 2 verified domains: dejoiy.com, workspace.dejoiy.com
- 5 email templates (Welcome, Password Reset, HR, System Maintenance, Q4 Marketing)
- 4 labels for user 1 (Work, Personal, Finance, Travel)
- 8 login logs, 10 email delivery logs
- 10+ messages across inbox/sent/starred
