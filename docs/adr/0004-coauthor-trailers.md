# Credit each AI tool through its own GitHub app identity

The brief asks every AI-assisted commit to end with `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>`. GitHub links that address to the personal account `github.com/ai`, which belongs to someone unrelated to this project. Following the template literally would list that person as a co-author of every commit.

Turnstile keeps the brief's intent and format but uses each tool's official GitHub app address, so the co-author shown on GitHub is the tool that helped:

- Codex: `Co-authored-by: Codex <199175422+chatgpt-codex-connector[bot]@users.noreply.github.com>`
- Claude Code: `Co-authored-by: Claude Code <209825114+claude[bot]@users.noreply.github.com>`

The trailer still names the tool and still follows two blank lines at the end of a message that describes the assistance.

Commits made before this decision used the template address. On 13 December 2026 the history was rewritten to replace only that address. A comparison of every rewritten commit against its original confirmed that the code, author, author and committer dates, parents and message text are unchanged apart from the address. Commit IDs changed because Git derives them from the commit contents. A backup bundle of the original history was kept outside the repository.
