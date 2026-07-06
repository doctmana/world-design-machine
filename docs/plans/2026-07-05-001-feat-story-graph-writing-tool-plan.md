---
title: Story Graph Writing Tool - Plan
type: feat
date: 2026-07-05
topic: story-graph-writing-tool
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Story Graph Writing Tool - Plan

## Goal Capsule

- **Objective:** Build a v1 single-author story graph tool that turns incremental writing notes into a graph-first workspace for events, characters, settings, and unresolved plot lines.
- **Product authority:** Product Contract below, confirmed with the user on 2026-07-05.
- **Execution profile:** Greenfield web app, local-first, graph-heavy UI, implementation split into seven dependency-ordered units.
- **Stop conditions:** Stop and escalate only if natural-language parsing cannot be kept review-first, or if the graph UI cannot represent events, settings, and unresolved threads without collapsing into a generic people-relationship map.
- **Tail ownership:** `/ce-work` or `/goal` should implement against this file in dependency order.

---

## Product Contract

### Summary

Build a graph-first story planning tool for solo writers. The main interface is a story graph that shows characters, events, settings, and unresolved threads as connected nodes, with timeline relationships expressed inside the graph rather than as a separate primary workspace. New material is parsed, mapped onto proposed node and edge changes, checked for conflicts, and only written after the author confirms.

### Problem Frame

The current workaround is manual note-taking in scattered documents. That makes story maintenance fragile once the cast grows, relationships change, events begin to affect one another, and worldbuilding details spread across separate notes. The cost is not only lookup time; it is also confidence loss. Adding a new setting detail or advancing the outline becomes risky because contradictions, broken chronology, and forgotten open threads are hard to see until much later.

The product exists to change that editing posture. Instead of asking the writer to remember every dependency in their head or re-search documents constantly, it should externalize the story structure into a graph they can inspect before committing changes.

### Key Decisions

- **Graph-first, not timeline-first.** The primary experience is reading and shaping the story as a network. Timeline order remains important, but it is represented as one relationship layer within the graph because the user wants the graph itself to be the main creative surface.
- **Incremental intake over bulk import.** V1 assumes the author will add material one note at a time rather than prepare a complete corpus up front. The system therefore needs to stay useful from the first few entries onward.
- **Confirm before write.** Proposed additions and edits are staged for review before they affect the saved story graph. The product acts like a consistency-checking creative assistant, not an autonomous editor.
- **Consistency support over generative writing.** V1 is for structure, recall, and contradiction prevention. It does not try to auto-rewrite prose, co-author scenes, or replace the writer's drafting workflow.
- **Single-author scope.** V1 is optimized for one creator managing one story workspace, which keeps the product focused on clarity and consistency instead of permissions, attribution, or merge conflicts.

### Actors

- A1. **Solo writer:** Adds new story material, reviews proposed graph changes, resolves conflicts, and uses the graph to understand state, chronology, and open threads.
- A2. **System parser and organizer:** Interprets new text into candidate entities, events, relationships, timeline placement, and conflict warnings for the writer to approve or reject.

### Requirements

**Graph workspace**

- R1. The product must present a graph-centered main workspace where characters, events, settings, and unresolved story threads can all appear as first-class nodes or visibly distinct graph elements.
- R2. The graph must show relationships between those elements, including person-to-person ties, event participation, event-to-setting links, setting-to-setting links where relevant, and thread connections to the events or entities they depend on.
- R3. The graph must support timeline meaning inside the graph by representing event order, causality, or sequence relationships in a way the writer can inspect without switching to a separate primary tool.
- R4. The graph must let the writer identify which story lines remain unresolved, not only which nodes exist.

**Incremental intake and review**

- R5. The product must accept small, incremental inputs from the writer, including single events, setting facts, relationship updates, outline snippets, and mixed notes.
- R6. Each new input must be interpreted into a proposed set of graph changes before it is committed, including candidate new nodes, updated nodes, new edges, changed edges, and timeline placement when applicable.
- R7. Before writing any change, the product must show the writer what it believes will be added, linked, changed, or inferred from the new material.
- R8. The writer must be able to confirm or reject the proposed write step before the saved graph is updated.

**Conflict detection**

- R9. The product must detect and warn about timeline conflicts, including events that cannot fit the currently known chronology or event order implications that contradict existing story structure.
- R10. The product must detect and warn about character-state and relationship conflicts, including incompatible role, relationship, presence, or status implications against saved material.
- R11. The product must detect and warn about setting and worldbuilding conflicts, including new facts that implicitly rewrite existing lore, rules, locations, organizations, or other established canon.
- R12. The product must detect and warn about causal or outline conflicts, including event chains that break previously established dependencies or leave a required prior event missing.
- R13. Conflict warnings must appear during review before commit, not only after data has already been written.

**Creative confidence and navigation**

- R14. The product must help the writer safely add new material by making likely impacts and contradictions visible before they accept changes.
- R15. The product must provide enough connected context from the graph for the writer to quickly recall how a node relates to nearby events, characters, and settings without searching through raw notes.
- R16. The product must make it easy to inspect what is still open in the outline, such as unresolved threads, dangling consequences, or plot lines that have setup without visible payoff.

### Key Flows

- F1. Incremental story update review
  - **Trigger:** The writer enters a new note, event, setting fact, or relationship update.
  - **Actors:** A1, A2
  - **Steps:** The system parses the input into candidate entities and relationships; proposes graph additions or edits; highlights any possible conflicts; shows the writer the intended graph impact; waits for confirmation; then either commits or discards the proposal.
  - **Outcome:** The graph remains current without silently changing canon.

- F2. Graph-based outline inspection
  - **Trigger:** The writer wants to understand the current story structure or continue outlining.
  - **Actors:** A1
  - **Steps:** The writer inspects the graph; follows links between events, characters, settings, and unresolved threads; checks chronology and dependency relationships; identifies missing closures or suspicious gaps.
  - **Outcome:** The writer can advance the outline with better recall and lower contradiction risk.

### Visualizations

```mermaid
flowchart TB
  N["New note or outline snippet"] --> P["Proposed graph changes"]
  P --> C{"Conflicts or ambiguities?"}
  C -->|Yes| W["Show warnings and affected nodes"]
  C -->|No| R["Show proposed additions and links"]
  W --> U["Writer confirms, edits, or rejects"]
  R --> U
  U -->|Confirm| G["Saved story graph"]
  U -->|Reject| X["No graph write"]
  G --> E["Event nodes"]
  G --> H["Character nodes"]
  G --> S["Setting nodes"]
  G --> T["Unresolved thread nodes"]
  E --> O["Timeline and causal links"]
  H --> E
  S --> E
  T --> E
```

### Acceptance Examples

- AE1. Review before commit
  - **Covers:** R5, R6, R7, R8, R13
  - **Given:** The graph already contains existing story material.
  - **When:** The writer adds a new event note.
  - **Then:** The product shows the proposed node and edge changes, highlights any inferred links, and waits for explicit confirmation before the graph is updated.

- AE2. Timeline contradiction warning
  - **Covers:** R3, R9, R12, R14
  - **Given:** The graph already establishes that Event B depends on Event A happening first.
  - **When:** The writer adds a note implying Event B happened earlier than Event A.
  - **Then:** The product warns that the new note conflicts with the existing chronology or dependency chain before commit.

- AE3. Worldbuilding rewrite warning
  - **Covers:** R11, R13, R14
  - **Given:** The graph already contains an established setting rule or lore fact.
  - **When:** The writer adds a new note that changes or contradicts that fact.
  - **Then:** The product marks the change as a possible canon conflict and asks the writer to confirm before saving it.

- AE4. Open-thread visibility
  - **Covers:** R4, R16
  - **Given:** The graph contains a setup event or thread without a visible resolution.
  - **When:** The writer reviews the graph while planning the next outline step.
  - **Then:** The unresolved thread remains identifiable as still open rather than disappearing into the general event network.

### Success Criteria

- The writer can add incremental story material without silently mutating saved canon.
- The graph is useful as the first place to inspect story structure, rather than a secondary export from another workspace.
- Contradictions and unresolved plot lines become noticeably easier to spot than with document-only note keeping.

### Scope Boundaries

- **Deferred for later**
  - Multi-user collaboration, permissions, and shared-world editing.
  - Automatic rewriting of story prose or direct edits to the manuscript body.
  - Advanced AI co-writing, continuation, or scene generation workflows.
  - Rich map-making, family-tree editors, or other specialized worldbuilding canvases beyond the core story graph.

- **Outside this product's identity**
  - Replacing the author's primary drafting tool for scene-by-scene prose writing.
  - Acting as an autonomous story authority that changes canon without writer review.

### Dependencies / Assumptions

- The writer is willing to input or paste short pieces of structured or semi-structured material over time.
- The product can distinguish proposed new canon from existing canon well enough to make pre-commit review meaningful.
- The graph can visually differentiate node and relationship types clearly enough that events, characters, settings, and unresolved threads do not collapse into a confusing generic network.

### Outstanding Questions

- None. Prior planning-time questions about graph semantics, review UI shape, and unresolved-thread handling are resolved in the Planning Contract below.

---

## Planning Contract

### Product Contract Preservation

- Product Contract unchanged.

### Key Technical Decisions

- **KTD1. Build a local-first TypeScript web app with React and Vite.** The repo is greenfield and the product is single-author, graph-heavy, and interaction-first. A client-rendered React app keeps the first version small while still supporting canvas interaction, staged review panels, and local persistence without introducing a server dependency before collaboration exists.
- **KTD2. Use React Flow as the graph canvas foundation.** The main UX risk is not generic page layout; it is graph readability, node differentiation, edge styling, pan/zoom, and inspection. React Flow provides a strong base for graph rendering and interaction so implementation time can focus on story-specific semantics rather than low-level canvas mechanics.
- **KTD3. Persist the story workspace in IndexedDB behind a repository-style storage layer, with JSON import/export as the backup path.** Single-author scope makes local-first persistence the simplest fit. IndexedDB keeps the graph state durable across sessions, while explicit import/export gives the writer a portable artifact without needing sync infrastructure in v1.
- **KTD4. Treat natural-language parsing as proposal generation, never direct mutation.** Freeform note intake is valuable, but parsing confidence will vary. The parser therefore produces structured candidates and graph diffs for review rather than mutating the graph directly. This preserves the review-first promise behind R6-R8 and reduces the blast radius of parser mistakes.
- **KTD5. Model unresolved threads as first-class domain objects.** "What still has not been paid off" is part of the product's value, not a derived view that can be postponed. A dedicated thread entity keeps open-line visibility stable instead of trying to infer it ad hoc from disconnected events.
- **KTD6. Separate graph relations into semantic classes instead of one generic edge type.** Timeline order, causality, participation, canon reference, and unresolved-thread links all need different rendering and conflict rules. A typed edge model prevents the graph from turning into an unreadable generic network.
- **KTD7. Start with rule-based conflict detection over explicit structured state, then layer parser-assisted suggestions on top.** The product promise is contradiction prevention, which needs deterministic checks for chronology, state, and canon conflicts. A rule engine over normalized entities is more reliable for v1 than an opaque all-LLM conflict judge.
- **KTD8. Use `npm` plus Vitest, React Testing Library, and Playwright as the default toolchain.** The repo has no existing conventions to inherit. `npm` is the lowest-friction package runner, Vitest matches the Vite stack well for unit coverage, and Playwright covers the graph-review workflow that matters most end to end.

### High-Level Technical Design

The app is split into four layers: domain model, storage and proposal engine, graph presentation, and review workflows. The domain layer holds typed entities for characters, events, settings, threads, and edges. The proposal engine parses incoming notes into candidate entities and relations, compares them against the saved graph, and emits a staged change set plus conflict warnings. The presentation layer renders the graph, inspector panels, and unresolved-thread views. The review layer lets the user accept or reject staged changes before persistence.

```mermaid
flowchart LR
  I["Incremental writer input"] --> P["Parser and proposal builder"]
  P --> D["Staged graph diff"]
  P --> C["Conflict detection rules"]
  C --> D
  D --> R["Review and confirmation UI"]
  R -->|Confirm| S["Story repository and IndexedDB persistence"]
  R -->|Reject| X["Discard proposal"]
  S --> G["Graph projection for React Flow"]
  S --> Q["Inspector, timeline, and thread views"]
  G --> U["Main graph workspace"]
  Q --> U
```

### Assumptions

- Freeform note parsing can start with a mixed approach: lightweight structured field extraction, keyword-guided segmentation, and optional provider hooks later, without blocking the deterministic review pipeline.
- A single-workspace app is enough for v1. Multi-project support can be introduced later through workspace metadata rather than being a launch requirement.
- The first implementation can use one-page navigation with panels instead of a fully routed multi-screen application, because the main experience is graph inspection and staged review in one workspace.

### Sequencing

- Establish the app shell, domain types, and persistence contract first so all later units share stable graph entities.
- Build graph rendering before intake review so proposal outputs can target a real visualization model instead of an abstract placeholder.
- Implement deterministic conflict rules before parser polish so acceptance behavior is grounded in stable checks.
- Add import/export and end-to-end flow checks after the core workspace works locally.

### Risks and Dependencies

- **Graph readability risk:** A graph that renders every edge equally will fail the product even if data is technically correct. The UI needs strong visual hierarchy for node types and edge semantics.
- **Parser trust risk:** If proposal previews feel unpredictable, users will stop trusting ingestion. The review diff must explain changes clearly, not just show raw extracted fields.
- **Conflict false-positive risk:** Over-eager rules could make normal editing feel hostile. Conflict severity and wording should distinguish "possible contradiction" from "hard conflict."
- **Greenfield setup risk:** Because the repo is empty, scaffolding decisions shape all later units. U1 must land clean boundaries instead of a quickly-grown monolith.

### Sources / Research

- `docs/plans/2026-07-05-001-feat-story-graph-writing-tool-plan.md` — upstream brainstorm scope and product requirements.
- Repo scan on 2026-07-05 found no implementation files beyond this plan path, so the implementation plan assumes a greenfield codebase.

---

## Implementation Units

### U1. Scaffold the local-first application shell and domain model

- **Goal:** Create the project foundation, typed story graph domain objects, and storage interfaces that every later unit will build on.
- **Requirements:** R1, R5, R14
- **Files:**
  - `package.json`
  - `tsconfig.json`
  - `vite.config.ts`
  - `src/main.tsx`
  - `src/app/App.tsx`
  - `src/app/layout/AppShell.tsx`
  - `src/features/story/model.ts`
  - `src/features/story/store/storyStore.ts`
  - `src/features/story/store/storyRepository.ts`
  - `src/features/story/store/indexedDbRepository.ts`
  - `src/features/story/__tests__/storyRepository.test.ts`
- **Approach:** Initialize a Vite React TypeScript app, define the canonical entity and edge types, create a central store for the active story workspace, and hide persistence behind a repository interface so later parser and graph units never talk to IndexedDB directly.
- **Test Scenarios:**
  - Creating an empty workspace yields stable default collections for characters, events, settings, threads, and edges.
  - Saving and reloading the workspace preserves entity IDs, typed relations, and unresolved-thread state.
  - Repository calls fail safely when stored data is missing or malformed.
- **Verification:** `npm run test -- src/features/story/__tests__/storyRepository.test.ts`

### U2. Build the graph-first workspace and semantic graph rendering

- **Goal:** Deliver the main graph UI with differentiated node and edge types, pan/zoom controls, selection, and side-panel inspection.
- **Requirements:** R1, R2, R3, R4, R15, R16
- **Files:**
  - `src/features/graph/components/StoryGraphCanvas.tsx`
  - `src/features/graph/components/GraphLegend.tsx`
  - `src/features/graph/components/GraphInspectorPanel.tsx`
  - `src/features/graph/components/nodes/CharacterNode.tsx`
  - `src/features/graph/components/nodes/EventNode.tsx`
  - `src/features/graph/components/nodes/SettingNode.tsx`
  - `src/features/graph/components/nodes/ThreadNode.tsx`
  - `src/features/graph/lib/graphProjection.ts`
  - `src/features/graph/lib/edgeStyles.ts`
  - `src/features/graph/__tests__/graphProjection.test.ts`
  - `src/features/graph/__tests__/StoryGraphCanvas.test.tsx`
- **Approach:** Project domain entities into React Flow nodes and typed edges, style each semantic class differently, and keep node selection synchronized with an inspector panel that surfaces adjacent relationships and unresolved status.
- **Test Scenarios:**
  - The graph projection includes all supported node types and semantic edge categories.
  - Timeline and causal edges render differently from participation or canon-reference edges.
  - Selecting a node updates the inspector with connected events, settings, and unresolved-thread context.
- **Verification:** `npm run test -- src/features/graph/__tests__/graphProjection.test.ts src/features/graph/__tests__/StoryGraphCanvas.test.tsx`

### U3. Implement incremental intake and staged proposal review

- **Goal:** Accept freeform or mixed note input, parse it into structured candidates, and show the writer a staged diff before any write occurs.
- **Requirements:** R5, R6, R7, R8, R14
- **Files:**
  - `src/features/ingest/components/StoryInputComposer.tsx`
  - `src/features/ingest/components/ProposalReviewPanel.tsx`
  - `src/features/ingest/lib/parseStoryInput.ts`
  - `src/features/ingest/lib/buildChangeProposal.ts`
  - `src/features/ingest/lib/proposalDiff.ts`
  - `src/features/ingest/types.ts`
  - `src/features/ingest/__tests__/parseStoryInput.test.ts`
  - `src/features/ingest/__tests__/proposalDiff.test.ts`
- **Approach:** Parse raw notes into normalized candidate entities and relationships, diff them against the saved repository state, and render additions, edits, inferred links, and ambiguous mappings in a review panel with explicit confirm and reject actions.
- **Test Scenarios:**
  - A note describing a new event produces a candidate event plus related entity links instead of mutating the workspace directly.
  - A note that touches an existing character proposes an update rather than duplicating the character automatically.
  - Rejecting a proposal leaves the saved graph unchanged.
- **Verification:** `npm run test -- src/features/ingest/__tests__/parseStoryInput.test.ts src/features/ingest/__tests__/proposalDiff.test.ts`

### U4. Add deterministic conflict detection for chronology, canon, and state

- **Goal:** Detect conflicts before commit and attach meaningful warnings to the proposal review flow.
- **Requirements:** R3, R9, R10, R11, R12, R13, R14
- **Files:**
  - `src/features/conflicts/lib/detectConflicts.ts`
  - `src/features/conflicts/lib/conflictRules.ts`
  - `src/features/conflicts/lib/timelineChecks.ts`
  - `src/features/conflicts/lib/stateChecks.ts`
  - `src/features/conflicts/lib/canonChecks.ts`
  - `src/features/conflicts/types.ts`
  - `src/features/conflicts/__tests__/detectConflicts.test.ts`
- **Approach:** Evaluate staged proposals against the saved story repository with rule-based conflict checks, classify findings by type and severity, and feed those findings into the proposal review panel before persistence.
- **Test Scenarios:**
  - Chronology checks warn when a proposed event ordering breaks an existing causal chain.
  - Character-state checks warn when a note implies mutually incompatible statuses or relationships.
  - Canon checks warn when a setting rule or lore fact is overwritten by new input.
- **Verification:** `npm run test -- src/features/conflicts/__tests__/detectConflicts.test.ts`

### U5. Model unresolved threads and outline-inspection affordances

- **Goal:** Make open plot lines first-class graph content and expose them through the graph and inspector UI.
- **Requirements:** R4, R15, R16
- **Files:**
  - `src/features/threads/model.ts`
  - `src/features/threads/lib/threadDerivations.ts`
  - `src/features/threads/components/ThreadSummaryPanel.tsx`
  - `src/features/threads/components/ThreadStatusBadge.tsx`
  - `src/features/threads/__tests__/threadDerivations.test.ts`
  - `src/features/graph/components/nodes/ThreadNode.tsx`
  - `src/features/graph/components/GraphInspectorPanel.tsx`
- **Approach:** Introduce explicit thread entities with open and resolved states, derive linked setup and payoff context, and expose thread health through graph styling and inspector summaries instead of burying it inside event text.
- **Test Scenarios:**
  - A setup thread remains visible as open until it is explicitly linked to a payoff or marked resolved.
  - The inspector shows which events and entities keep a thread active.
  - Open threads remain discoverable even when the graph has many unrelated entities.
- **Verification:** `npm run test -- src/features/threads/__tests__/threadDerivations.test.ts`

### U6. Add import/export, recovery, and local data management

- **Goal:** Make the local-first workspace durable and portable without introducing multi-user sync.
- **Requirements:** R5, R8, R14
- **Files:**
  - `src/features/workspace/components/WorkspaceMenu.tsx`
  - `src/features/workspace/lib/exportWorkspace.ts`
  - `src/features/workspace/lib/importWorkspace.ts`
  - `src/features/workspace/lib/workspaceValidation.ts`
  - `src/features/workspace/__tests__/workspaceValidation.test.ts`
  - `src/features/story/store/indexedDbRepository.ts`
- **Approach:** Add explicit JSON export and import flows, validate imported workspace data against the domain schema before replacing local state, and expose simple recovery affordances in the app shell.
- **Test Scenarios:**
  - Export produces a schema-valid JSON snapshot of the story workspace.
  - Import rejects malformed or incomplete workspace files without corrupting saved local data.
  - Importing a valid snapshot replaces the active local workspace deterministically.
- **Verification:** `npm run test -- src/features/workspace/__tests__/workspaceValidation.test.ts`

### U7. Wire the full review-first workflow and end-to-end quality gates

- **Goal:** Prove that note intake, graph review, conflict warnings, confirmation, and persistence work together as the intended primary workflow.
- **Requirements:** R6, R7, R8, R9, R13, R16
- **Files:**
  - `playwright.config.ts`
  - `e2e/story-graph-review.spec.ts`
  - `src/test/fixtures/sampleStoryWorkspace.ts`
  - `src/test/fixtures/sampleStoryInputs.ts`
  - `src/app/App.tsx`
  - `README.md`
- **Approach:** Add realistic fixtures, cover the main review-first happy path and contradiction path with Playwright, and document local setup plus the core workflow in the repo README so the project is runnable after scaffold.
- **Test Scenarios:**
  - A user can add a note, review proposed graph changes, confirm them, and see the graph update.
  - A user sees a conflict warning before commit when a note contradicts existing chronology or canon.
  - Rejecting a staged proposal keeps the visible graph and persisted state unchanged.
- **Verification:** `npm run test:e2e`

---

## Verification Contract

| Gate | Command | Applies to | Purpose |
|---|---|---|---|
| Dependency install | `npm install` | Whole plan | Create the project toolchain and lock dependencies before any code work begins. |
| Static typing | `npm run build` | U1-U7 | Catch TypeScript and bundling errors across the full app. |
| Unit and component tests | `npm run test` | U1-U6 | Prove repository logic, graph projection, proposal diffing, conflict detection, and thread derivations. |
| End-to-end workflow | `npm run test:e2e` | U7 | Verify the staged review flow and graph update behavior from a user perspective. |
| Linting | `npm run lint` | U1-U7 | Keep the greenfield codebase consistent and catch avoidable defects early. |

Additional verification expectations:

- Run the focused unit verification named in each implementation unit while building that unit.
- Re-run `npm run test` and `npm run build` before considering the plan complete, even if only one unit changed.
- Do not treat visual inspection of the graph as sufficient verification for conflict or persistence behavior; those paths need automated coverage.

---

## Definition of Done

### Global

- The repo contains a runnable local-first React TypeScript app that matches the Product Contract's v1 scope.
- The main graph workspace clearly differentiates characters, events, settings, unresolved threads, and semantic edge types.
- Incremental note intake always flows through staged review before persistence.
- Deterministic conflict warnings exist for chronology, state or relationship contradictions, and worldbuilding conflicts.
- Local persistence and JSON import/export work without introducing server or collaboration requirements.
- `npm run lint`, `npm run test`, `npm run test:e2e`, and `npm run build` pass.
- Abandoned scaffolding, dead components, and experiment-only code are removed rather than left behind.

### Per Unit

- **U1:** The app boots, domain types are stable, and repository-backed persistence can save and reload a workspace.
- **U2:** The graph workspace renders typed nodes and edges with an inspector that exposes connected context.
- **U3:** New note intake produces a readable staged proposal and never mutates state before confirmation.
- **U4:** Conflict warnings appear inside proposal review with deterministic rule coverage.
- **U5:** Unresolved threads are visible as explicit graph content and are inspectable as open or resolved.
- **U6:** Workspace export and import are validated and safe against malformed data.
- **U7:** End-to-end tests prove the main review-first workflow and the contradiction warning path.

