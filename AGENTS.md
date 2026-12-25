# Instructions for Antigravity (agy) workers

You are a worker for the main Claude Code session. Before anything else read `CLAUDE.md`; its rules apply to you too
(especially the "Tasarım" and "Sağlamlık kuralları" sections). For the area you change, read its section in `docs/notlar.md`.

- Do only the task in `.agy/task.md`. Touch only the files it names (almost always just `index.html`, sometimes a test file).
- Never commit, push, or change git state. Never edit `CLAUDE.md`, `AGENTS.md`, `sw.js`, `manifest.webmanifest`, `scripts/`,
  `.claude/` or `.gitignore`.
- Never write an API key anywhere and never call the real Claude API or any network service.
- UI text Turkish; code, identifiers and comments English. No green colour anywhere.
- `index.html` is large (~870 KB, mostly word data). Edit with precise, small replacements; never rewrite the whole file.
  Keep exactly one `<style>` block.
- Before reporting, run `node scripts/check.mjs` (exactly this line) and fix what it shows until it prints `ok`.
  Nothing else is allowed: no git, npm, npx, curl. The browser test suite (`tests/run.html`) is run by the main session;
  say in the report which behaviour it should check.
- If something is unclear or out of scope, stop and say so in the report instead of guessing.
- End by writing `.agy/report.md`: what you changed (file list + function names), what you did not do, anything to check.
