# D002: Creatures are code-built placeholders until real .glb models arrive
- **Decision:** The game loads `public/models/<id>.glb` when present and falls back to the code-built creature. Contract: +Y up, facing +Z, feet at the origin, nodes `leg_*`, `wing_*`, `tail`, `ear_*` with pivots at the joints, no textures. Budget 1,500 triangles per creature, 400 per crop; `scripts/check-models.ts` enforces it.
- **Why:** Small download, no waiting on the modeler. Which models to make first is an open question (see KNOWN_ISSUES.md).
- **Supersedes:** none
- **Date:** 2026-10-02
