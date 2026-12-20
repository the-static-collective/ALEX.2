# CODEGEN COMMONS 001 — Deterministic code-writing precedents

**Date:** 2026-12-20  
**Class:** ALEX public-source research handoff / available for task-scoped evaluation  
**Status:** source catalog only; **no executable code imported, no verification pass, no adoption of upstream claims as constitution**  
**Machine-readable index:** [sources.json](sources.json)

## Question and disposition

Which open-source systems can inform deterministic programs that write, translate, refactor, synthesize, optimize, or verify other programs? Make them discoverable to the reasoning stack without conflating a research find with licensed code, a runtime capability, or permission to execute.

These references are **optional instruments**, not a global prompt, a model-memory update, a shared authority plane, or a license to copy. Exact upstream revision and license must be pinned before any code import.

## Findings and engineering roles

| ID | Upstream | Mechanism | Candidate use |
|---|---|---|---|
| smelt | [Bombatomica64/smelt](https://github.com/Bombatomica64/smelt) | TS/Python to Rust via typed HIR and MIR; translated tests, diagnostic and erasure accounting | architectural reference |
| ts-to-rust | [HoodieCollin/typescript-to-rust](https://github.com/HoodieCollin/typescript-to-rust) | strict TypeScript subset to Rust; Oxc, ownership-aware lowering, cargo validation | candidate code seed |
| oxc | [oxc-project/oxc](https://github.com/oxc-project/oxc) | Rust JS/TS parsing, semantics, transform/resolution | parser candidate |
| ast-grep | [ast-grep/ast-grep](https://github.com/ast-grep/ast-grep) | structural patterns and declarative source rewrites | rewrite candidate |
| quicktype | [glideapps/quicktype](https://github.com/glideapps/quicktype) | typed schema to multi-language code generation | renderer-pattern precedent |
| openrewrite | [openrewrite/rewrite](https://github.com/openrewrite/rewrite) | reproducible versioned semantic refactoring recipes | recipe/provenance precedent |
| coccinelle | [coccinelle/coccinelle](https://github.com/coccinelle/coccinelle) | semantic patches and code transformation | language-design precedent |
| egg | [egraphs-good/egg](https://github.com/egraphs-good/egg) | equality saturation and explicit cost-based extraction | phase-two optimization precedent |
| egglog | [egraphs-good/egglog](https://github.com/egraphs-good/egglog) | relational/e-graph rule engine for analyses and optimization | phase-two search precedent |
| rosette | [emina/rosette](https://github.com/emina/rosette) | solver-aided program synthesis and constraints | phase-two synthesis precedent |
| k-framework | [runtimeverification/k](https://github.com/runtimeverification/k) | executable language semantics and formal verification | formal-semantics precedent |
| universal-transpiler | [jarble/transpiler](https://github.com/jarble/transpiler) | historical universal source translation attempt | counterexample |

## The useful crossing

```text
public source discovery (ALEX)
  -> bounded task and selected available tools (LOADOUT)
  -> observer-specific input and output projections (3rdi)
  -> deterministic candidate transformations / reduction (Dogram or project-owned compiler)
  -> parser -> declared strict subset -> typed HIR -> effects/ownership MIR
  -> Rust emitter -> formatter -> cargo check
  -> differential fixtures against the declared JS/TS runtime
  -> machine-readable source-to-rule-to-output receipt
  -> local owning-project admission (not automatic)
```

### Non-collapse rules

- A source was found != the upstream implementation was audited.
- Open-source != unlimited permission to relicense or vendor.
- Rule candidate != rule accepted or bound.
- Stable output for fixed input != semantic preservation.
- Passing a finite set of fixtures != proof of language-wide equivalence.
- Source code accessible != safe to execute.
- Equal output != equal effects, timing, exceptions, or ownership.
- A copied code fragment requires precise origin, revision, license, modifications, and redistribution analysis.
- A source finding from GitBook or a generated summary is an orientation projection; project-owned code/tests and exact upstream files outrank it.

### Initial experiment

Try only strictly scoped functions, primitives, arrays, records, enums, loops, and conditionals. Prefer a strict TS subset, allowing ordinary JS only when semantic expectations are explicitly inferred and corroborated. Preserve fail-loud diagnostics. Refuse `eval`, prototype mutation, ambient effects, and unaccounted coercions. Outputs should be diffed under the **declared observable contract**, including errors when material.

Canonical receipt: exact input digest; parser/formatter/compiler/runtime versions; HIR and MIR digests; ordered rule ids; erasures and refusals; Rust output digest; tests and their observed outputs; first divergence; and owner admission status. Model suggestions may propose rules but must not covertly change the deterministic compiler.

### Pressure tests

1. Run identical inputs and pinned toolchain twice; require byte-identical serialized receipts.
2. Shuffle irrelevant dictionary/rule discovery order; require deterministic rule-selection or a recorded tie break.
3. Supply a JS coercion case, prototype mutation, `eval`, and exception with different observable semantics; require refusal or proven translation.
4. Show a passing sample with mismatched side effects; reject the false equivalence.
5. Toggle optimizer extraction cost; preserve both ancestor and newly selected variant with distinct receipts.
6. Replace an upstream source URL with a lookalike/fork; require source identity and revision check before allowing code import.
7. Test a source with incompatible license; keep research reference but refuse unapproved copying.

## Neighbor routing (advisory)

**ALEX:** owns source-to-claim records, acquisition method, exact-revision follow-up, rights pressure and competing explanations. **LOADOUT:** chooses which tool belongs in a particular task world, with no implied execution authority. **3rdi:** records which observer saw which source and derived output at which cut. **Dogram:** explores deterministic rule application / equivalence classes under locally declared algebra. **National Treasure / Free Graph / metaCARP:** may reference the catalog independently if their owning project chooses.

Do **not** create a universal execution registry, enable scheduled workflows, download upstream repos automatically, or modify the runtime/CI solely because a source is listed here.

## Provenance, uncertainty, and rights

Discovered through public search and repository project/docs inspection on 2026-12-20, with prior assistant comparison used as the seed. This pass did not checkout, compile, test, or validate licenses at immutable upstream SHAs. GitHub paths are discovery addresses, not immutable code specimens. Upstream maintainers may have changed implementation or license after any observed snapshot. The descriptions are source claims and technical inferences, not independent proof. The catalog records that uncertainty per entry.

**External byte egress:** public metadata/documentation only; no private Collective source provided to third parties.  
**Durable effect:** new public research files in the ALEX project.  
**Promotion:** none.  
**Smallest next discriminator:** choose one small TS/JS-to-Rust candidate, pin exact upstream version and license, run a five-case strict-subset differential fixture on a local machine, and issue a reproducible receipt.
