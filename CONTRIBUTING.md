# Contributing to Whiteboard

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the Whiteboard project.

---

## 🎯 Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Respect others' time and effort
- Report security issues privately (do not open public issues)

---

## 📋 Before You Start

1. **Fork the repository**
   ```bash
   git clone https://github.com/your-username/whiteboard.git
   cd whiteboard
   ```

2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/bug-description
   ```

3. **Install dependencies**
   ```bash
   pnpm install
   ```

4. **Set up environment**
   ```bash
   cp .env.example .env.local
   # Fill in your Pusher, PostgreSQL, and admin credentials
   ```

5. **Start development server**
   ```bash
   pnpm dev
   ```

---

## 🔄 Branch Naming Convention

Use prefixes to categorize your work:

| Prefix | Purpose | Example |
|--------|---------|---------|
| `feature/` | New feature | `feature/floating-chat-modal` |
| `fix/` | Bug fix | `fix/input-visibility-contrast` |
| `refactor/` | Code refactoring | `refactor/database-queries` |
| `docs/` | Documentation | `docs/api-endpoints` |
| `test/` | Tests or testing | `test/admin-auth` |
| `chore/` | Maintenance | `chore/update-dependencies` |

**Example:**
```bash
git checkout -b feature/admin-file-management
git checkout -b fix/chat-modal-close-on-escape
git checkout -b refactor/passcode-generation
```

---

## ✍️ Commit Message Style

Follow the **Conventional Commits** format:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat:` A new feature
- `fix:` A bug fix
- `refactor:` Code restructuring without changing behavior
- `style:` Code style changes (formatting, missing semicolons, etc.)
- `docs:` Documentation updates
- `test:` Adding or updating tests
- `perf:` Performance improvements
- `chore:` Maintenance tasks (deps, config, etc.)

### Scope (Optional)

Specify the affected area:
- `admin` – Admin panel
- `chat` – Chat system
- `canvas` – Drawing canvas
- `auth` – Authentication
- `db` – Database
- `api` – API routes
- `ui` – User interface

### Subject

- Use imperative mood ("add" not "added" or "adds")
- Don't capitalize first letter
- No period (.) at the end
- Keep it under 50 characters

### Body (Optional)

- Explain **what** and **why**, not how
- Use imperative mood
- Separate from subject with a blank line
- Wrap at 72 characters

### Footer (Optional)

- Reference issues: `Closes #123`
- Breaking changes: `BREAKING CHANGE: description`

### Examples

```
feat(admin): add file deletion from supervision panel

Allow admins to delete uploaded files directly from the Files & Images 
section in Live Supervision & Audit tab. Files are removed from database
and Vercel Blob storage.

Closes #45
```

```
fix(chat): improve input field visibility with better contrast

- Lighten background from #090909 to #1a1a1a
- Ensure white text (#ffffff) is clearly visible
- Add focus state with lighter background and brighter border
- Brighten placeholder text for better readability

Fixes #12
```

```
refactor(db): optimize message and stroke queries with indexes

- Add performance indexes on room_id and created_at
- Improves query speed for large datasets
- Reduces database load during admin supervision

BREAKING CHANGE: Requires database migration (auto-applied on startup)
```

---

## 🧪 Code Style & Linting

### TypeScript

- Always use TypeScript, not plain JavaScript
- Define interfaces for complex types
- Avoid `any` type; use `unknown` if needed

### ESLint & Formatting

```bash
pnpm lint              # Check for lint errors
pnpm lint --fix        # Auto-fix lint issues
```

### Tailwind CSS

- Use Tailwind utility classes for styling
- Avoid inline styles
- Group responsive prefixes: `md:grid-cols-3`, `lg:gap-6`
- Use custom CSS in `globals.css` only for complex styles

### File Organization

```
Feature/Component Folder:
├── component.tsx       # React component
├── component.module.css (if needed)
└── index.ts (if exporting multiple items)
```

### Naming Conventions

- **Components:** PascalCase (`WhiteboardCanvas.tsx`)
- **Functions:** camelCase (`handleDeleteMessage()`)
- **Constants:** UPPER_SNAKE_CASE (`MAX_FILE_SIZE`, `COLORS`)
- **CSS Classes:** kebab-case (`.live-chat-stream`)
- **Files:** kebab-case for utilities, PascalCase for components

---

## 📝 Testing

### Running Tests

```bash
pnpm test              # Run all tests
pnpm test --watch      # Watch mode
```

### Writing Tests

- Write unit tests for utility functions
- Write integration tests for API routes
- Write E2E tests for critical user flows

### Test File Naming

- Co-locate test files: `component.test.ts` next to `component.ts`
- Use `.test.ts` or `.test.tsx` extension

**Example:**
```
components/
├── WhiteboardCanvas.tsx
├── WhiteboardCanvas.test.tsx
└── __snapshots__/
```

---

## 🔄 Pull Request Process

### Before Opening a PR

1. **Update your branch with latest main**
   ```bash
   git fetch origin
   git rebase origin/main
   ```

2. **Run linting and tests**
   ```bash
   pnpm lint --fix
   pnpm test
   pnpm type-check
   ```

3. **Test your changes locally**
   - Verify the app still builds: `pnpm build`
   - Test the feature thoroughly
   - Check responsiveness on mobile

### Opening the PR

1. **Push your branch**
   ```bash
   git push origin feature/your-feature-name
   ```

2. **Open PR on GitHub**
   - Use a descriptive title (follow commit message style)
   - Fill out the PR template (if available)
   - Link related issues: "Closes #123"
   - Add screenshots/gifs for UI changes

3. **PR Description Should Include**
   - What does this PR do?
   - Why is this change needed?
   - How can reviewers test it?
   - Any breaking changes?

### PR Review Checklist

- [ ] Code follows style guide
- [ ] No console errors or warnings
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] No unnecessary dependencies added
- [ ] Performance-conscious (no N+1 queries, large bundles, etc.)

---

## 🐛 Reporting Issues

### Bug Report

Include:
- Clear, descriptive title
- Steps to reproduce
- Expected behavior vs actual behavior
- Screenshots or error logs
- Environment (OS, Node version, browser)

### Feature Request

Include:
- Clear description of the feature
- Use case / why it's needed
- Example or mockup (if applicable)
- Any alternatives considered

---

## 📚 Documentation

### README Updates

- Update README.md for user-facing changes
- Add to troubleshooting section if applicable
- Update API documentation if endpoints change

### Code Comments

- Use comments to explain **why**, not **what**
- Keep comments up-to-date with code changes
- Use JSDoc for public functions

```typescript
/**
 * Verify and increment passcode usage count
 * @param rawPin - User-provided PIN code
 * @param codeHash - Hashed passcode from database
 * @returns Passcode object if valid, null otherwise
 */
export async function verifyAndIncrementPasscode(rawPin: string, codeHash: string) {
  // ...
}
```

---

## 🚀 Deployment & Versioning

### Semantic Versioning

- **MAJOR:** Breaking changes (requires migration)
- **MINOR:** New features (backward compatible)
- **PATCH:** Bug fixes

Example: `v1.2.3`

### Release Process

1. Update version in `package.json`
2. Update `CHANGELOG.md` (if maintained)
3. Create a release PR
4. Tag release: `git tag v1.2.3`
5. Merge to `main` → Auto-deploys to Vercel

---

## 🚫 Common Mistakes to Avoid

❌ **Don't**
- Commit `.env.local` or sensitive files
- Use `console.log()` in production code (use proper logging)
- Add large dependencies without discussing
- Make breaking changes without major version bump
- Force push to main or shared branches
- Ignore linting errors

✅ **Do**
- Write descriptive commit messages
- Test before opening a PR
- Keep PRs focused and reasonably sized
- Ask questions in comments or discussions
- Update documentation along with code changes
- Review and test others' PRs

---

## 💡 Development Tips

### Debugging

```typescript
// Use browser DevTools
console.log('Debug info:', value);

// React DevTools browser extension
// Recommended: Install "React Developer Tools" extension

// Next.js Debug Mode
DEBUG=* pnpm dev
```

### Performance Profiling

```bash
# Next.js build analysis
ANALYZE=true pnpm build

# Runtime profiling in Node
node --prof app.js
```

### Database Debugging

```bash
# Connect to PostgreSQL directly
psql $DATABASE_URL

# View tables
\dt

# View table schema
\d whiteboard_messages
```

---

## 📞 Getting Help

- **Questions?** Open a GitHub Discussion
- **Bug found?** Open an Issue
- **Want to discuss?** Join Discord/Slack (if available)
- **Security issue?** Email privately, don't open public issue

---

## 🎓 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [PostgreSQL Docs](https://www.postgresql.org/docs)
- [Pusher Docs](https://pusher.com/docs)

---

## 🙏 Thank You!

Your contributions make Whiteboard better for everyone. We appreciate your time and effort!

---

**Happy coding! 🚀**
