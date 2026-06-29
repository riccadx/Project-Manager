# DevSync - Project Context

> **Mission**: Add general task management (Kanban) and DB management functions to the existing project management system "DevSync" to improve development efficiency and operation transparency.

---

## 1. System Overview

### Core Concepts
- **DevSync**: A tool for visualizing project progress.
- **Task Management**: Enables management of administrative and operational tasks outside of development.
- **DB Management**: Provides an admin interface for developers to interact with the Turso DB directly from the browser.

### Tech Stack
| Item | Value |
|---|---|
| **Framework** | Next.js 16.1.6 (App Router, Turbopack) |
| **Language** | JavaScript (JSX) — *No TypeScript* |
| **Database** | Turso (libSQL) — Tokyo Region |
| **Styling** | Vanilla CSS (consolidated into globals.css) |
| **State** | React Context (Theme, User) |
| **Git** | simple-git v3.33 |

---

## 2. Directory Structure and Roles

```text
devsync/
├── scripts/init-db.js      # DB initialization & migration
├── src/
│   ├── app/
│   │   ├── globals.css      # Complete definition of the design system (1600+ lines)
│   │   ├── layout.js        # Root layout, wrapped with ClientProviders
│   │   ├── page.js          # Dashboard
│   │   ├── tasks/           # Task management (Newly implementing)
│   │   ├── db/              # DB management (Newly implementing)
│   │   ├── projects/        # Existing project management (DO NOT MODIFY)
│   │   └── api/             # Backend API
│   ├── components/
│   │   ├── AppLayout.js     # Basic layout structure
│   │   └── Sidebar.js       # Navigation
│   └── lib/
│       ├── turso.js         # DB client (Controls demo mode)
│       ├── data.js          # Wrap fetch API
│       └── constants.js     # Constants & Demo data
```

---

## 3. Database Schema

### Existing Tables
- `projects`: Basic project information
- `members`: Team members
- `handoff_notes`: Handoff notes
- `activity_logs`: Activity log history

### New Tables (Implementing)
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo', -- todo, in_progress, review, done
  priority TEXT DEFAULT 'medium', -- low, medium, high, urgent
  category TEXT DEFAULT 'general',
  assigned_to TEXT,
  project_id TEXT, -- Optional
  due_date TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
```

---

## 4. Development Conventions & Patterns

### API Response Format
Always return the following object:
```json
{
  "data": [...],
  "error": null,
  "isDemo": false
}
```

### UI/CSS Design System
- **Variables**: Make sure to use CSS variables defined in `globals.css` (e.g., `--bg-surface`, `--cta`).
- **Class Naming**: Prioritize existing classes like `btn`, `card`, `page-container`, `status-badge`.
- **Dark Mode**: Toggled via `data-theme="dark/light"`.

---

## 5. Implementation Roadmap

### 🟦 Task Management (Kanban)
- [x] Create `tasks` table
- [x] Implement API endpoints (GET/POST/PUT/DELETE)
- [x] Implement reorder API (reorder)
- [ ] Kanban board UI (Drag & Drop)
- [ ] Task creation/edit modal

### 🟨 DB Management Admin UI
- Removed from the roadmap / put on hold as it was deemed unnecessary for now

### 🟩 In-app Chat Feature
- [x] Implement chat UI per project/task
- [x] Real-time or polling-based message synchronization
- [x] Message transmission between admin and staff
- [ ] Read/unread status management
- [x] File transfer and attachment support (supports various formats such as images, videos, PDFs)

---

## 6. Operation & Commands

- **Dev Server**: `npm run dev` ([http://localhost:3000](http://localhost:3000))
- **DB Initialization**: `npm run db:init`
- **Demo Mode**: If the DB settings in `.env.local` are incomplete, the app will automatically fall back to running on in-memory demo data.

---

## 7. Important Notes
1. **Protect Existing Code**: Do not touch any existing features under `src/app/projects/`.
2. **External Libraries**: No need to add drag-and-drop libraries, etc. Utilize standard Web APIs instead.
3. **Admin Restrictions**: Only users with `isAdmin === true` can access the DB management area.
4. **Chat Collaboration**: Both staff and admins communicate using the chat UI implemented in the system.
