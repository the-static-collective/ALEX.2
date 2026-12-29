"""FIELDWORK-002: owner-pinned offline compile, handshake, and portable receipt.
No source bytes or new permissions leave the local research occurrence.
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from alex_runtime.handshake import evaluate_loadout_handshake
from alex_runtime.chronobody import BodyMode, parse_registry, resolve_body
from alex_runtime.digests import sha256_json
from loadout.compile import compile_loadout
from loadout.adapters.alex import to_alex_envelope

ALEX = "d209ba820c40c7a109446d4a71e2766be72eb26c"
LOADOUT = "c0af9aed6d2f55ca7a2790ec1d180ecc69ee5fc7"
GRAPH = "5164ecd36e2456e360daa28c659d5d75d241aa39"
PROFILE = "alex.runtime/loadout-handshake-m0"
CAP = "fieldwork.local-replay"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest_bytes(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write(path, value):
    Path(path).write_text(json.dumps(value, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def case_for(record, envelope, now, owner_digest, effects=(), capabilities=(CAP,)):
    return {
        "operation_type": "loadout_handshake",
        "rule_profile": PROFILE,
        "given": {"compile": record, "audit": {"observed_at": now,
                  "current_owner_evidence_digest": owner_digest}},
        "attempt": {"run_envelope": envelope, "required_capabilities": list(capabilities),
                    "requested_effects": list(effects)},
    }


def bind(tape_path, out):
    # The online capture is already a separate occurrence. This compile is
    # prospective authority-free local analysis, never a retroactive network permit.
    raw = Path(tape_path).read_bytes()
    tape = json.loads(raw)
    require(tape.get("schema") == "alex.fieldwork-tape/v0", "HOLD_TAPE_SCHEMA")
    tape_ref = digest_bytes(raw)
    now_dt = datetime.now(timezone.utc)
    now, expiry = now_dt.isoformat(), (now_dt + timedelta(minutes=15)).isoformat()
    owner = {"alex_constitution": ALEX, "loadout": LOADOUT,
             "fieldwork_parent": "c5386fa0cb9669447bee714b054da587c779a06e"}
    owner_digest = sha256_json(owner)
    suffix = tape_ref.split(":")[1][:20]
    spec = {
        "compile_id": "fieldwork-offline:" + suffix,
        "parent_compile_id": None,
        "issued_at": now, "expires_at": expiry,
        "world_cut_ref": "fieldwork-cut:" + suffix,
        "context_pack_ref": tape_ref,
        "compile_trace": {
            "id": "fieldwork-trace:" + suffix, "source_world_ref": tape_ref,
            "operation": "bounded-offline-replay", "preserved_invariants": ["no-authority", "exact-tape"],
            "declared_loss": ["unselected-providers", "remote-access"],
            "producer": "loadout.kernel/v0", "freshness": now,
        },
        "capabilities": [
            {"capability": CAP, "operation": "inspect", "reachable_effects": [],
             "parameters": {"tape": tape_ref}},
            {"capability": "fieldwork.remote-fetch", "operation": "intervene",
             "reachable_effects": ["network.egress"], "parameters": {}},
            {"capability": "fieldwork.publish", "operation": "intervene",
             "reachable_effects": ["external.publish"], "parameters": {}},
        ],
        "effect_fence": [], "effect_fence_ref": "empty-fence:" + suffix,
        "effect_authorizations": {}, "owner_evidence_digest": owner_digest,
        "egress_policy_ref": "fieldwork-offline-no-egress",
    }
    record = compile_loadout(spec)
    envelope = to_alex_envelope(record, {
        "run_id": "fieldwork-replay:" + suffix, "phase": "offline-replay",
        "question": tape["question"], "task_shape": "AUDIT",
        "input_record_ids": [tape_ref], "rule_profile": PROFILE,
        "stop_condition": "Return exact replay or hold; no network or publication.",
        "requested_outputs": ["bounded local receipt"],
    })
    positive = evaluate_loadout_handshake(case_for(record, envelope, now, owner_digest))
    negative = evaluate_loadout_handshake(case_for(record, envelope, now, owner_digest,
                                                  effects=["network.egress"]))
    publish = evaluate_loadout_handshake(case_for(record, envelope, now, owner_digest,
                                                 effects=["external.publish"]))
    drift = evaluate_loadout_handshake(case_for(record, envelope, now, "sha256:" + "0"*64))
    require(positive["disposition"] == "ACCEPT", "HOLD_LOADOUT_ACCEPT")
    require(negative["disposition"] == "REFUSE" and negative["reason_code"] == "EFFECT_OUTSIDE_FENCE",
            "HOLD_NETWORK_REFUSAL")
    require(publish["disposition"] == "REFUSE", "HOLD_PUBLICATION_REFUSAL")
    require(drift["reason_code"] == "OWNER_EVIDENCE_CHANGED", "HOLD_OWNER_DRIFT")
    write(out, {"schema": "alex.fieldwork-offline-bind/v0", "tape_file_digest": tape_ref,
                "owner_heads": owner, "compile": record, "envelope": envelope,
                "handshake": positive, "controls": {"network": negative, "publication": publish,
                "owner_drift": drift}, "authority": "none"})


def validate_and_graph(tape_path, receipt_path, bind_path, out, graph_out):
    from jsonschema import Draft202012Validator
    tape_raw = Path(tape_path).read_bytes()
    tape = json.loads(tape_raw)
    raw = Path(receipt_path).read_bytes()
    receipt = json.loads(raw)
    binding = read(bind_path)
    require(digest_bytes(tape_raw) == binding["tape_file_digest"], "HOLD_TAPE_BINDING")
    require(tape["sha256"] == receipt["tape_sha256"], "HOLD_REPLAY_TAPE")
    require(receipt["authority"] == "none" and not receipt["claims_admitted"], "HOLD_PROMOTION")
    require(receipt["replay"] == "EXACT_REPLAY" and receipt["disposition"] == "LEAD_REPLAY_PROVED",
            "HOLD_REPLAY")
    require(receipt["base_checksum"] == receipt["replay_checksum"], "HOLD_REPLAY_CHECKSUM")
    require(not receipt["misses"], "HOLD_REPLAY_MISSES")
    require(binding["handshake"]["disposition"] == "ACCEPT", "HOLD_HANDSHAKE")
    check = evaluate_loadout_handshake(case_for(binding["compile"], binding["envelope"],
        datetime.now(timezone.utc).isoformat(), binding["compile"]["owner_evidence_digest"]))
    require(check["disposition"] == "ACCEPT", "HOLD_BINDING_EXPIRED_OR_CHANGED")
    schemas = {"search-observation": [receipt["search_observation"]],
               "inherited-premise": receipt["inherited_premises"],
               "dependency-family": receipt["dependency_families"],
               "counterfactual-replay": [receipt["counterfactual_replay"]]}
    counts = {}
    for name, values in schemas.items():
        validator = Draft202012Validator(read(ROOT / "crucible/schema" / (name + ".schema.json")))
        for value in values:
            validator.validate(value)
        counts[name] = len(values)
    require(receipt["search_observation"]["coverage_status"] == "PARTIAL", "HOLD_COVERAGE")
    cf = receipt["counterfactual_replay"]
    require(cf["consequence_class"] != "INSUFFICIENT_TO_TEST", "HOLD_COUNTERFACTUAL")
    require(not set(cf["lost_outputs"]) & set(cf["surviving_outputs"]), "HOLD_COUNTERFACTUAL_OVERLAP")
    require(set(cf["lost_outputs"]) | set(cf["surviving_outputs"]) ==
            set(receipt["search_observation"]["result_ids"]), "HOLD_COUNTERFACTUAL_PARTITION")
    # No registered fieldwork body exists; test the actual registry's refusal rather
    # than registering an unrelated body or manufacturing a production promotion.
    entries = parse_registry(read(ROOT / "chronobody/registry.v0.json"))
    route = resolve_body(entries, "fieldwork.local-replay", BodyMode.EXPERIMENTAL)
    require(route.disposition == "UNAVAILABLE", "HOLD_REGISTRY_CHANGED_REVIEW_REQUIRED")
    graph_source = digest_bytes(raw)
    run = os.environ["GITHUB_RUN_ID"]
    attempt = os.environ.get("GITHUB_RUN_ATTEMPT", "1")
    repo = os.environ["GITHUB_REPOSITORY"]
    head = os.environ["GITHUB_SHA"]
    locator = "https://github.com/" + repo + "/actions/runs/" + run
    observed = receipt["captured_at"]
    result = {"schema": "alex.fieldwork-gates/v0", "authority": "none",
              "receipt_digest": graph_source, "binding_digest": digest_bytes(Path(bind_path).read_bytes()),
              "schema_validated_records": counts, "chronobody": {
                  "disposition": route.disposition, "reason": route.reason_code,
                  "execution": "NOT_RUN_FOR_FIELDWORK", "note": "No registered FIELDWORK body"},
              "os_network_isolation": "workflow unshare --net gate; verify step result separately",
              "free_graph": {"state": "PACKET_CANDIDATE", "owner_head": GRAPH},
              "static_memory_home": {"state": "HOLD_IMPORT_NOT_VERIFIED"}}
    write(out, result)
    # Use an artifact locator and digest rather than re-exporting raw source bytes.
    source = {"id": "source:receipt", "source_class": "specimen-receipt",
              "locator": {"system": "github-actions", "container": repo,
                          "coordinate": "run:" + run + "/attempt:" + attempt + "/fieldwork-receipt.json",
                          "revision": head, "resolution": "exact-run-artifact", "uri": locator},
              "observed_at": observed, "acquisition": "local FIELDWORK replay receipt",
              "digest": graph_source, "access": "public", "export": "pointer-only", "authority": "none",
              "resolvable_pointer": locator}
    graph = {"schema": "free-graph.packet/v0", "purpose": "Preserve the bounded FIELDWORK replay occurrence",
             "modes": ["seed"], "scope": {"task": "Portable receipt handoff", "worlds": ["ALEX.2"],
             "as_of": observed}, "task_world_cut": {"status": "sufficient", "selected_ids": ["source:receipt"],
             "omitted": [{"door": "raw acquisition tape", "reason": "local custody only"},
                         {"door": "Static Memory Home import", "reason": "receiver not bound"}],
             "rationale": "Sufficient to preserve occurrence, not source truth or authority"},
             "sources": [source], "nodes": [
                 {"id": "node:receipt", "kind": "receipt", "label": "FIELDWORK local replay receipt",
                  "status": "observed", "source_ids": ["source:receipt"]},
                 {"id": "node:question", "kind": "question", "label": receipt["question"],
                  "status": "unresolved", "source_ids": ["source:receipt"]}],
             "links": [{"id": "link:encounter", "from": "node:receipt", "to": "node:question",
                        "verb": "connects", "qualifier": "research-encounter", "status": "observed",
                        "source_ids": ["source:receipt"], "authority": "none"}],
             "residual_fog": ["No live service implementation or independent source ancestry verified",
                              "Artifact retention is finite; Static Memory Home import not exercised"],
             "non_imports": ["evidence admission", "authority transfer", "raw source cassette"]}
    write(graph_out, graph)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="mode", required=True)
    b = sub.add_parser("bind")
    b.add_argument("tape"); b.add_argument("out")
    g = sub.add_parser("validate")
    for arg in ("tape", "receipt", "binding", "out", "graph"):
        g.add_argument(arg)
    args = parser.parse_args()
    if args.mode == "bind":
        bind(args.tape, args.out)
    else:
        validate_and_graph(args.tape, args.receipt, args.binding, args.out, args.graph)
