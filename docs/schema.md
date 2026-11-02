# DecisionHub — Milestone 1: Scope, Roles & Database Schema

## 1. Project Scope & User Roles
DecisionHub is a collaborative decision-making and community polling platform where users propose ideas, vote on decisions, discuss options, and moderate content.

### User Roles
- **ROLE_USER**: Create polls, propose options, cast votes, post comments, report content.
- **ROLE_MODERATOR**: Manage assigned community topics, review and act on reported polls/comments.
- **ROLE_ADMIN**: Full system governance, view platform audit logs, manage user roles, and access global analytics.

---

## 2. Database Schema (Entities & Relationships)

### 1. `users`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `name` (VARCHAR(100), NOT NULL)
- `email` (VARCHAR(150), NOT NULL, UNIQUE)
- `password_hash` (VARCHAR(255), NOT NULL)
- `role` (VARCHAR(30), NOT NULL DEFAULT 'ROLE_USER')
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

### 2. `communities`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `name` (VARCHAR(100), NOT NULL, UNIQUE)
- `description` (TEXT)
- `created_by` (BIGINT, FK -> users.id)
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

### 3. `decisions`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `community_id` (BIGINT, FK -> communities.id)
- `creator_id` (BIGINT, FK -> users.id)
- `title` (VARCHAR(255), NOT NULL)
- `description` (TEXT)
- `deadline` (TIMESTAMP NULL)
- `status` (VARCHAR(20) DEFAULT 'ACTIVE') -- ACTIVE, CLOSED, ARCHIVED
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

### 4. `options`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `decision_id` (BIGINT, FK -> decisions.id ON DELETE CASCADE)
- `option_text` (VARCHAR(255), NOT NULL)
- `vote_count` (INT DEFAULT 0)

### 5. `votes`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `decision_id` (BIGINT, FK -> decisions.id)
- `option_id` (BIGINT, FK -> options.id)
- `user_id` (BIGINT, FK -> users.id)
- `voted_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)
- **Constraint**: `UNIQUE(decision_id, user_id)` (One vote per user per poll)

### 6. `comments`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `decision_id` (BIGINT, FK -> decisions.id ON DELETE CASCADE)
- `user_id` (BIGINT, FK -> users.id)
- `parent_comment_id` (BIGINT NULL, FK -> comments.id) -- For nested replies
- `content` (TEXT, NOT NULL)
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

### 7. `notifications`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `user_id` (BIGINT, FK -> users.id)
- `message` (VARCHAR(255), NOT NULL)
- `type` (VARCHAR(50)) -- POLL_CLOSED, NEW_VOTE, COMMENT_REPLY
- `is_read` (BOOLEAN DEFAULT FALSE)
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

### 8. `reports`
- `id` (BIGINT, PK, AUTO_INCREMENT)
- `reporter_id` (BIGINT, FK -> users.id)
- `target_type` (VARCHAR(20), NOT NULL) -- DECISION, COMMENT
- `target_id` (BIGINT, NOT NULL)
- `reason` (VARCHAR(255), NOT NULL)
- `status` (VARCHAR(20) DEFAULT 'PENDING') -- PENDING, RESOLVED, DISMISSED
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)