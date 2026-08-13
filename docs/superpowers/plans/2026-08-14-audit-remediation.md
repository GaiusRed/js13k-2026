# Audit Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix relay errors, test gaps, release documentation, and plan status from the audit.

**Architecture:** The online session forwards error messages through a callback. Tests cover bot choices, ties, clicks, and local flow. Documentation records current evidence and task state.

**Tech Stack:** JavaScript, Canvas 2D, Node.js test runner, Markdown.

## Audit Status

- [x] Task 1: Relay-error status.
- [x] Task 2: Bot, tie, click, and local-flow coverage.
- [x] Task 3: Release documentation.
- [x] Task 4: Plan-status documentation.

## Global Constraints

- Chrome is the only required browser check.
- Real PartySocket validation remains manual.
- Do not create a Git commit without direct user permission.

---

### Task 1: Display relay errors

- [ ] Add a failing online-session error callback test.
- [ ] Forward error messages to the browser status area.
- [ ] Run online tests.

### Task 2: Add missing automated coverage

- [ ] Test random legal bot choices.
- [ ] Test seeded equal-speed ordering.
- [ ] Test Canvas card clicks.
- [ ] Test local selection through resolution.
- [ ] Run all tests.

### Task 3: Correct release evidence

- [x] Remove obsolete browser text from `README.md`.
- [ ] Record the current test count and archive size.

### Task 4: Correct plan status

- [ ] Mark completed tasks in each implementation plan.
- [ ] Mark remaining or superseded tasks with explicit text.
- [ ] Run final tests and build.
