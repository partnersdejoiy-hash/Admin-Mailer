# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- **Workspace Mailbox** (`artifacts/workspace-mailbox/`) — Internal messaging/mail app for workspace users. Preview: `/`
- **Super Admin Dashboard** (`artifacts/admin-dashboard/`) — Admin control center for managing users and messages. Preview: `/admin/`
- **API Server** (`artifacts/api-server/`) — Shared Express 5 backend. Preview: `/api`

## Features

### Workspace Mailbox
- Inbox, Sent, Drafts, Starred, Trash folders
- Compose and send messages to any user
- Reply to messages inline
- Star/unstar messages
- Move messages between folders
- Real-time unread count badges
- Full search

### Super Admin Dashboard
- System-wide stats overview
- User management (list, search, filter by role/status)
- Suspend/activate users, change roles
- Browse all messages across all users
- Recent activity log/timeline

## Database Tables

- `users` — workspace users with roles (user, admin, super_admin) and status
- `messages` — messages with folder categorization (inbox, sent, drafts, trash, starred)
- `folders` — custom user-defined folders
- `activity` — audit log of system events

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
