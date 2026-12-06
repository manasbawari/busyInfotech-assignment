# AI prompts

The prompts you actually used, in the order you used them, grouped by what you were trying to achieve. For each significant one: what you asked, what you got back, and what you had to correct.

Include at least one prompt that produced something wrong, and what you did about it.

If you did not use AI at all, say so here, and describe your process instead.

## Project Scoping & Creating `brief.md`

### Prompt 1
> the readme file describes the problem and the project that i have to build. It describes the expected features and rules that i must implement. i want you to go throught the readme and understand the requirements.
> the project will be built into phases and incrementally. firstly i want you to create a brief.md which will describe what is to be built, what are to be the roles along side the duties and the initial stretch ideas that are to implemnted along side all in very brief.
>
> strictly do not commit or revert on git/github by yourself.

### What you got
An initial `brief.md` summarizing the core capabilities, Requester/Approver roles and duties, and the three selected stretch ideas (#2 Vendor Catalog, #4 Department Quarterly Budget Tracking, #8 Mobile-Friendly Approval Flow).

### What you corrected
The first draft of `brief.md` was too compressed in a few areas and omitted/blurred several strict `README.md` rules (e.g., server-side enforcement of auth/limits, exact decimal pricing, `Rejected → Draft` return path, server-side search/pagination, CSV export columns, and timeline immutability).

---

### Prompt 2
> double check the readme and the brief.md to identify any discrepencies and fix them by describing the part in 10 more words where neccessary. Read the other files in /docs and submission folder, add the text in those file along side the build as and when required and stated by the docs.
>
> also add rules section in short in the brief.md for the ai agent which would review the brief.md before and after major excecution and refactoring.

### What you got
An audited `brief.md` with all discrepancies against `README.md` resolved, a **Documentation & Submission Sync** section summarizing when to update `docs/*.md` and `SUBMISSION.md`, and a **Rules for AI Agent** section for pre/post-execution and refactoring checks.

### What you corrected
No structural issues; followed up by specifying the exact tech stack and requesting prompt/doc logging.

---

## Recording Prompts & Locking In the Tech Stack

### Prompt 3
> add my these all previous prompts in the ai-prompt.md.
>
> also populate the respective .md file with details of the porject as follows,
>
> react/vite, css, express, node, postres, jwt

### What you got
Populated `docs/ai-prompts.md` with the prompt history so far, updated `SUBMISSION.md` (Stack table), `docs/architecture.md` (initial moving pieces and runtime layout), `docs/decisions.md` (Decision 1 for stack choice), and `brief.md` (Tech Stack summary).

### Prompt 4
> minimise the words written into the .md files to less to conserve write tokens

### What you got
Added rule #7 to `brief.md` to keep `.md` updates terse and bulleted.

### Prompt 5
> always keep adding my prompts in the ai-prmpt.md file parallely

### What you got
Logged Prompts 4–5 in `docs/ai-prompts.md` and updated `brief.md` rule #4 to log prompts in parallel.
