#!/usr/bin/env python3
"""Read-only multi-replica live acceptance verifier for AIXHub (new-api)."""

import argparse
import json
import subprocess
import sys
import urllib.error
import urllib.request


def fetch_json(url: str, timeout: int = 10) -> dict:
    with urllib.request.urlopen(url, timeout=timeout) as resp:
        if resp.status != 200:
            raise RuntimeError(f"GET {url} returned HTTP {resp.status}")
        return json.load(resp)


def probe_origin_guard(base_url: str, origin: str, timeout: int = 10) -> int:
    req = urllib.request.Request(
        f"{base_url}/api/user/auth/logout",
        method="POST",
        headers={"Origin": origin, "Content-Type": "application/json"},
        data=b"{}",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status
    except urllib.error.HTTPError as err:
        return err.code


def check_k8s(namespace: str, deployment: str) -> list[str]:
    failures: list[str] = []
    # 1. Check pod readiness and restarts
    pods_raw = subprocess.check_output(
        ["kubectl", "-n", namespace, "get", "pods", "-l", f"app={deployment}", "-o", "json"],
        text=True,
    )
    pods = json.loads(pods_raw).get("items", [])
    if not pods:
        failures.append(f"No pods found for app={deployment} in namespace {namespace}")
        return failures

    pod_summaries = []
    for pod in pods:
        name = pod["metadata"]["name"]
        phase = pod.get("status", {}).get("phase")
        cstatuses = pod.get("status", {}).get("containerStatuses") or []
        ready = all(c.get("ready") for c in cstatuses) and bool(cstatuses)
        restarts = sum(c.get("restartCount", 0) for c in cstatuses)
        image = (pod.get("spec", {}).get("containers") or [{}])[0].get("image", "")
        pod_summaries.append(f"{name} (phase={phase}, ready={ready}, restarts={restarts}, image={image.split(':')[-1]})")
        if phase != "Running" or not ready:
            failures.append(f"Pod {name} not healthy: phase={phase}, ready={ready}")
        for c in cstatuses:
            waiting = (c.get("state") or {}).get("waiting") or {}
            if waiting.get("reason") in {"CrashLoopBackOff", "ImagePullBackOff", "ErrImagePull"}:
                failures.append(f"Pod {name} container waiting: {waiting.get('reason')}")

    print(f"[k8s] pods ({len(pods)}): " + "; ".join(pod_summaries))

    # 2. Check live ConfigMap SESSION_COOKIE_SECURE / SESSION_COOKIE_TRUSTED_URL pairing
    cm_raw = subprocess.check_output(
        ["kubectl", "-n", namespace, "get", "cm", f"{deployment}-config", "-o", "json"],
        text=True,
    )
    cm_data = json.loads(cm_raw).get("data") or {}
    secure = str(cm_data.get("SESSION_COOKIE_SECURE", "")).lower()
    trusted = str(cm_data.get("SESSION_COOKIE_TRUSTED_URL", ""))
    if secure == "true" and not trusted.startswith("https://"):
        failures.append("Live ConfigMap sets SESSION_COOKIE_SECURE=true without valid https:// SESSION_COOKIE_TRUSTED_URL")
    else:
        print(f"[k8s] configmap: SESSION_COOKIE_SECURE={secure or 'unset'}, SESSION_COOKIE_TRUSTED_URL={trusted or 'unset'}")

    # 3. Check recent pod logs for fatal startup/session warnings
    for pod in pods:
        name = pod["metadata"]["name"]
        logs = subprocess.check_output(
            ["kubectl", "-n", namespace, "logs", name, "--tail=40"],
            text=True,
            stderr=subprocess.STDOUT,
        )
        for bad_sig in (
            "SESSION_COOKIE_SECURE=true requires",
            "SESSION_COOKIE_SECURE is not enabled",
            "WARNING: TRUSTED_PROXIES is unset",
            "FATAL",
        ):
            if bad_sig in logs:
                failures.append(f"Pod {name} logs contain warning/error: {bad_sig}")

    return failures


def main() -> int:
    parser = argparse.ArgumentParser(description="Read-only live acceptance verifier for AIXHub.")
    parser.add_argument("--base-url", default="https://aixhub.engine17.cn", help="Target AIXHub base URL")
    parser.add_argument("--probes", type=int, default=6, help="Number of consecutive probes across replicas")
    parser.add_argument("--expect-commit", default="", help="Expected short commit suffix after +cyj.")
    parser.add_argument("--min-models", type=int, default=1, help="Minimum expected enabled models")
    parser.add_argument("--k8s", action="store_true", help="Also verify ACK pods, ConfigMap contract, and pod logs")
    parser.add_argument("--namespace", default="one-api", help="K8s namespace (default: one-api)")
    parser.add_argument("--deployment", default="one-api", help="K8s deployment/app label (default: one-api)")
    args = parser.parse_args()

    base = args.base_url.rstrip("/")
    failures: list[str] = []
    versions: set[str] = set()
    model_counts: set[int] = set()
    vendor_counts: set[int] = set()

    for i in range(1, args.probes + 1):
        st = fetch_json(f"{base}/api/status")
        st_data = st.get("data") or {}
        ver = str(st_data.get("version") or "")
        versions.add(ver)

        pr = fetch_json(f"{base}/api/pricing")
        models = pr.get("data") or []
        vendors = pr.get("vendors") or []
        model_counts.add(len(models))
        vendor_counts.add(len(vendors))

        unassigned = [m["model_name"] for m in models if not (m.get("vendor_id") and m["vendor_id"] > 0)]
        bad_price = [
            m["model_name"]
            for m in models
            if m.get("quota_type") == 0 and m.get("model_ratio") == 37.5
        ]
        if unassigned:
            failures.append(f"probe {i}: unassigned models {unassigned}")
        if bad_price:
            failures.append(f"probe {i}: 37.5x fallback ratio models {bad_price}")
        if len(models) < args.min_models:
            failures.append(f"probe {i}: model count {len(models)} < {args.min_models}")
        if args.expect_commit and f"+cyj.{args.expect_commit}" not in ver:
            failures.append(f"probe {i}: version '{ver}' missing expected '+cyj.{args.expect_commit}'")

    if len(versions) != 1:
        failures.append(f"Replica version drift across {args.probes} probes: {sorted(versions)}")
    if len(model_counts) != 1 or len(vendor_counts) != 1:
        failures.append(
            f"Replica catalog drift across {args.probes} probes: models={sorted(model_counts)} vendors={sorted(vendor_counts)}"
        )

    print(
        f"[api] {args.probes}/{args.probes} probes: version={next(iter(versions), '?')} "
        f"models={next(iter(model_counts), 0)} vendors={next(iter(vendor_counts), 0)}"
    )

    untrusted_code = probe_origin_guard(base, "https://evil.example")
    trusted_code = probe_origin_guard(base, base)
    print(f"[security] OriginGuard logout: untrusted=HTTP {untrusted_code}, trusted=HTTP {trusted_code}")
    if untrusted_code != 403:
        failures.append(f"OriginGuard untrusted origin expected HTTP 403, got HTTP {untrusted_code}")
    if trusted_code != 200:
        failures.append(f"OriginGuard trusted origin expected HTTP 200, got HTTP {trusted_code}")

    if args.k8s:
        failures.extend(check_k8s(args.namespace, args.deployment))

    if failures:
        print("LIVE ACCEPTANCE FAILED:", file=sys.stderr)
        for item in failures:
            print(f"  - {item}", file=sys.stderr)
        return 1

    print("LIVE ACCEPTANCE PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
