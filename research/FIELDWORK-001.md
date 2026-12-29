# FIELDWORK-001 — first bounded composition proof

Status: experimental; no promotion or general runtime conformance.

Canonical constitution: d209ba820c40c7a109446d4a71e2766be72eb26c.
Experimental source parent: db5be0ceb42ea736db08599c174959ec3d67bb03 (stack through #157).
Local provider routing uses ALEX-025; source acquisition uses ALEX-024.
ALEX-026 unknown-provider discovery is deliberately not invoked. Approval covers
this bounded public GitHub field test only, not new providers or live service calls.

Question: Which software source distinguishes an API specification from evidence that a live service implements the declared operation?

## Reproduce

    node --test test/fieldwork-001.test.mjs
    node tools/fieldwork-001.mjs --capture /private/local/path/tape.json
    node tools/fieldwork-001.mjs --replay /private/local/path/tape.json

Use an existing private directory and a new file. The capture uses anonymous
GET only. Do not commit, upload, or share the raw cassette: public repositories
may contain unintentionally exposed content. It stores parsed JSON snapshots,
including exact base64 Git blobs; it does not preserve exact HTTP wire bytes.
The second process disables global fetch and uses only the injected local
transport. This is not OS-level network isolation. The CI runner removes
the raw tape and retains only the bounded receipt (14 days).

The positive gate requires actual Git-verified lexical hits, exact packet
replay, and an executed single-blob removal. Missing leads or incomplete
replay are HOLD. Remove-one describes changes to *available lexical leads*,
not truth or causal sufficiency. ALEX-024 may discard all leads from a
repository when one blob fails; that is a measured acquisition boundary,
not proof all its documents depend on that blob.

The receipt includes schema-shaped coverage, inherited-premise,
dependency-family and counterfactual records. Different blobs are not
assumed independent. The pressure section states policy refusals, not
Crucible runtime conformance. Existing Crucible/LOADOUT profiles are separate;
no actual LOADOUT compile, CHRONOBODY invocation, JAR;VIS, Free Graph, or
Static Memory Home handoff is claimed. No evidence admission, external
publication of source bytes, credential use, service calls, or permission
expansion. No merge or deployment.

Next gate: review live receipt, verify hostile fixtures and schema validity
against the canonical contract, and only then compose real LOADOUT and
cross-project handoff receipts. If this fails, retain the actual failure.
