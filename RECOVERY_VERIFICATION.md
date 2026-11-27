# Recovery verification

- Original starter ZIP and V2 redesign ZIP both passed archive CRC tests.
- All 10 frozen engine manifest SHA-256 hashes match.
- Engine, evidence and archive files byte-identical to original starter.
- Active master prompt, design override, agent rule and milestones updated to light-first clean rebuild.
- Prior generated frontend/backend source is not present. No new inference or web build was executed in this recovery turn. Re-run smoke and acceptance tests locally.
