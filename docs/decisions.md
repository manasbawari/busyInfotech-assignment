# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.

## Decision 1

- **Chose:** React + Vite + plain CSS (frontend), Node.js + Express + JWT (backend), and PostgreSQL (database).
- **Rejected:** Next.js full-stack monolith, ORM-heavy abstractions with SQLite/NoSQL, and heavy CSS component frameworks.
- **Why:** Keeps frontend and backend cleanly separated for independent free-tier deployment, gives full control over exact `NUMERIC` decimal arithmetic and SQL-level filtering/pagination in PostgreSQL, and avoids framework/styling overhead within the 12-hour budget.

## Decision 2

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 3

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 4

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 5

- **Chose:**
- **Rejected:**
- **Why:**
