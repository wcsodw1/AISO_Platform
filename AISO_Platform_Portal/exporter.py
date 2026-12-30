#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import re
import shutil
from datetime import datetime
from pathlib import Path

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".xlsx", ".csv", ".json", ".png", ".jpg", ".jpeg", ".webp", ".html", ".md", ".txt", ".sh", ".ps1"}
FILE_MAGIC = b"AISOENC1"
FILE_SALT = b"aiso-file-key-v1"
KDF_ITERATIONS = 600_000


def derive_file_key(password: str) -> bytes:
    """Same derivation as access-gate.js: PBKDF2-HMAC-SHA256 over the trimmed, upper-cased access code."""
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=FILE_SALT, iterations=KDF_ITERATIONS)
    return kdf.derive(password.strip().upper().encode("utf-8"))


def encrypt_bytes(key: bytes, data: bytes) -> bytes:
    """File layout: magic (8) + IV (12) + AES-256-GCM ciphertext and tag; the magic is authenticated."""
    iv = os.urandom(12)
    return FILE_MAGIC + iv + AESGCM(key).encrypt(iv, data, FILE_MAGIC)


def file_key_from_env():
    password = os.environ.get("AISO_FILE_PASSWORD", "")
    return derive_file_key(password) if password.strip() else None


BLOCKED_NAME = re.compile(r"(?:password|passwd|secret|credential|private|internal|\.env|\.pem$|\.key$)", re.IGNORECASE)


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def inside_root(root: Path, relative: str) -> Path:
    target = (root / relative).resolve()
    try:
        target.relative_to(root.resolve())
    except ValueError as exc:
        raise ValueError(f"Public folder is outside data_root: {relative}") from exc
    return target


def public_files(source: Path, destination: Path, url_prefix: str, key: bytes | None = None, reuse_root: Path | None = None):
    """Publish files only in encrypted form. Without a key, already-published encrypted copies are kept; plaintext is never published."""
    items = []
    if not source.exists():
        return items
    for file in sorted(source.rglob("*")):
        if not file.is_file() or file.suffix.lower() not in ALLOWED_EXTENSIONS:
            continue
        try:
            file.resolve().relative_to(source.resolve())
        except ValueError:
            continue
        relative = file.relative_to(source)
        if any(part.startswith(".") for part in relative.parts) or BLOCKED_NAME.search(file.name):
            continue
        target = destination / (relative.as_posix() + ".enc")
        previous = None
        if key is None:
            previous = reuse_root / url_prefix / (relative.as_posix() + ".enc") if reuse_root else None
            if not previous or not previous.is_file():
                continue
        target.parent.mkdir(parents=True, exist_ok=True)
        if previous:
            shutil.copy2(previous, target)
        else:
            target.write_bytes(encrypt_bytes(key, file.read_bytes()))
        items.append({"name": file.name, "extension": file.suffix.lower().lstrip("."), "url": f"{url_prefix}/{relative.as_posix()}.enc", "encrypted": True, "size": file.stat().st_size})
    return items


def sanitized_benchmark(benchmark):
    results = []
    for item in benchmark.get("results", []):
        results.append({
            "model": str(item.get("model", "")),
            "scope": str(item.get("scope", "")),
            "report": str(item.get("report", "")),
            "highlights": [
                {
                    "metric": str(highlight.get("metric", "")),
                    "condition": str(highlight.get("condition", "")),
                    "result": str(highlight.get("result", "")),
                }
                for highlight in item.get("highlights", [])
            ],
        })
    return {
        "date": str(benchmark.get("date", "")),
        "comparison": str(benchmark.get("comparison", "")),
        "metrics": [str(metric) for metric in benchmark.get("metrics", [])],
        "results": results,
    }


def sanitized_access_policy(policy):
    return {
        "tiers": [
            {
                "id": str(item.get("id", "")),
                "label": str(item.get("label", "")),
                "name": str(item.get("name", "")),
                "description": str(item.get("description", "")),
            }
            for item in policy.get("tiers", [])
        ],
        "capabilities": [
            {
                "id": str(item.get("id", "")),
                "name": str(item.get("name", "")),
                "description": str(item.get("description", "")),
                "access": str(item.get("access", "public")),
                "availability": str(item.get("availability", "available")),
            }
            for item in policy.get("capabilities", [])
        ],
    }


def sanitized_product(product, data_root: Path, output: Path, key: bytes | None = None, reuse_root: Path | None = None):
    if not re.fullmatch(r"[a-z0-9-]+", str(product.get("id", ""))):
        raise ValueError(f"Unsafe product ID: {product.get('id', '')}")
    preview_3d = product.get("preview_3d", {})
    model_3d = str(product.get("model_3d", ""))
    if model_3d and (not model_3d.startswith("assets/models/") or not model_3d.lower().endswith(".glb")):
        raise ValueError(f"Unsafe 3D model path: {model_3d}")
    public = {
        "id": product["id"],
        "category": product["category"],
        "name": product["name"],
        "positioning": product.get("positioning", ""),
        "status": product.get("status", ""),
        "summary": product.get("summary", ""),
        "image": product.get("image", ""),
        "image_alt": product.get("image_alt", ""),
        "image_note": product.get("image_note", ""),
        "image_count": product.get("image_count", ""),
        "preview_3d": {
            "image": str(preview_3d.get("image", "")),
            "alt": str(preview_3d.get("alt", "")),
            "label": str(preview_3d.get("label", "")),
            "hint": str(preview_3d.get("hint", "")),
        } if preview_3d.get("image") else {},
        "model_3d": model_3d,
        "visual_variant": product.get("visual_variant", ""),
        "visual_alt": product.get("visual_alt", ""),
        "visual_note": product.get("visual_note", ""),
        "hardware": product.get("hardware", {}),
        "models": [{"name": item.get("name", ""), "status": item.get("status", ""), "notes": item.get("notes", "")} for item in product.get("models", [])],
        "benchmark": sanitized_benchmark(product.get("benchmark", {})),
        "published": {"documents": [], "benchmark": [], "scripts": []},
    }
    product_output = output / "assets" / product["id"]
    documents_folder = product.get("documents", {}).get("public_folder", f"{product['folder']}/Documents/Public")
    benchmark_folder = product.get("benchmark", {}).get("public_folder", f"{product['folder']}/Benchmark/Public")
    scripts_folder = product.get("scripts", {}).get("public_folder", f"{product['folder']}/Scripts")
    public["published"]["documents"] = public_files(inside_root(data_root, documents_folder), product_output / "manuals", f"assets/{product['id']}/manuals", key, reuse_root)
    public["published"]["benchmark"] = public_files(inside_root(data_root, benchmark_folder), product_output / "benchmark", f"assets/{product['id']}/benchmark", key, reuse_root)
    public["published"]["scripts"] = public_files(inside_root(data_root, scripts_folder), product_output / "scripts", f"assets/{product['id']}/scripts", key, reuse_root)
    return public


def export_catalog(base: Path, data_root: Path):
    catalog = read_json(base / "data" / "products.json")
    output = base / "docs"
    temporary = base / ".docs-build"
    if temporary.exists():
        shutil.rmtree(temporary)
    temporary.mkdir(parents=True)
    for asset in ("slot-report.html", "basalt-report.html", "magnitude-report.html", "glimmer-report.html", "report3.js", "parts-accordion.js", "index.html", "input-view.html", "showcase-chat.js", "showcase.css", "lang-switch.js", "style.css", "site-header.css", "access-gate.js", "site-glow.js", "app.js", "benchmark.html", "benchmark.css", "benchmark-app.js", "aidaptiv.html", "lmcache.html", "lmcache.js", "gptoss-v2.html", "gptoss-v2.js", "gptoss-v2.css", "gptoss-v2-historical.html", "gptoss-v2-historical.js", "stress-test.html", "benchmark-hub.html", "research.html", "stress-test-b70.html", "stress-test-b70.js", "stress-test-aiso1.html", "stress-test-amd-consumer.html", "stress-test-amd-consumer.js", "stress-test-pro6000.html", "stress-test-pro6000.js", "stress-test-pro6000-305.html", "stress-test-pro6000-3051.html", "auto-run.js", "stress-test-pro6000-q4km.html", "stress-test-pro6000-q4km.js", "pro6000-np-ladder.js", "pro6000-gpu7-report.html", "stress-test-gb10.html", "benchmark-result.html", "benchmark-result.js", "benchmark-result.css", "model-compare.css", "input-token-category.js", "input-token-category.css", "input-token-public.js", "input-token-sizing.js", "input-token-public.css", "input-token-match.js", "input-token-match.css", "stress-test-gb10.js", "stress-test-gb10.css", "run-wizard.js", "kvcache-panel.js", "stress-test-gb10-wq.js", "stress-test-gb10-kv.js", "stress-test-gb10-wq.css", "gb10-panel.js", "gb10-opt-panel.js", "stress-test-gb10-opt.js", "result-files.js", "run-progress.js", "run-progress.css", "litellm-report.html", "litellm-report.css", "litellm-report.js", "rayserve-report.html", "rayserve-report.js", "rayserve-report.css", "lmcache-report.html", "lmcache-report.js", "optimize-report.html", "optimize-report.js", "eagle4-report.html", "eagle4-report.js", "dynamo-report.html", "colibri-report.html", "colibri-report.js", "dynamo-report.js", "stress-test-aiso1-kv.css", "run-wizard.css", "stress-test-aiso1.js", "stress-test-aiso1win.html", "stress-test-aiso1win.js", "stress-test-aiso1win-cap.js", "model-hover.js", "stress-test-aiso1win-matrix.js", "stress-test-b60.html", "stress-test-b60.js", "stress-test-compare.html", "stress-test-pair.html", "stress-test-compare.js", "stress-test-report.html", "stress-test-report.js", "troubleshooting.js", "bench-viz.js", "shared-list.js", "engine-compare.js", "slot-scn.js", "litellm-charts.js", "live-tests.html", "live-tests.js", "live-tests.css", "engine-speed.html", "engine-speed.js", "engine-speed.css", "research-examples.js", "report-anchor.js", "dynamo-bench.js", "dynamo-charts.js", "rayserve-charts.js", "bench-dash.js", "build-system.html", "build-system.js", "shared-people.js", "customize.html", "customize.css", "questionnaire.html", "questionnaire-form.html", "questionnaire-config.js", "customize-questionnaire.js", "customize-questionnaire.css", "customize.js", "embed-mode.js", "framework-compare.html", "framework-compare.js", "framework-compare.css", "build-system.css", "benchmark-archive.html", "benchmark-archive.js", "benchmark-archive.css", "sizing.html", "sizing.js", "sizing-core.js", "sizing-multi.js", "sizing-use.js", "sizing.css", "repeat-chart.js", "terminal.js", "terminal.css", "debug-notes.js", "debug-notes.css", "hover-fold.js", "back-nav.js", "research-menu.js", "update-check.js", "run-gate.js", "ui-min-type.js", "machine-picker.js", "benchmark-entry.js", "tesla.css", "slide-pdf.js", "kvcache-report.html", "stress-test-aiso1-kv.js", "report-notes.js", "poc-report.js", "rocm-report.html", "maya-report.html", "tensorfold-report.html", "gufo-report.html", "kyojin-report.html", "scenarios-report.html", "two-scenarios.js", "research-memory.html", "research-deployment.html", "research-others.html", "ai-server-intake.html"):
        shutil.copy2(base / asset, temporary / asset)
    if (base / "assets").exists():
        shutil.copytree(base / "assets", temporary / "assets")
    (temporary / ".nojekyll").write_text("", encoding="utf-8")
    (temporary / "data").mkdir()
    shutil.copy2(base / "data" / "lmcache-summary.json", temporary / "data" / "lmcache-summary.json")
    shutil.copy2(base / "data" / "input-token-category.json", temporary / "data" / "input-token-category.json")
    shutil.copy2(base / "data" / "input-token-public.json", temporary / "data" / "input-token-public.json")      # Input token tab > Public evidence view
    shutil.copytree(base / "data" / "benchmark-v2", temporary / "data" / "benchmark-v2")
    shutil.copytree(base / "data" / "benchmark-b70", temporary / "data" / "benchmark-b70")
    shutil.copytree(base / "data" / "benchmark-b60", temporary / "data" / "benchmark-b60")
    shutil.copytree(base / "data" / "benchmark-aiso1", temporary / "data" / "benchmark-aiso1")
    shutil.copytree(base / "data" / "benchmark-aiso1win", temporary / "data" / "benchmark-aiso1win")
    shutil.copytree(base / "data" / "benchmark-pro6000", temporary / "data" / "benchmark-pro6000")
    shutil.copytree(base / "data" / "benchmark-gb10", temporary / "data" / "benchmark-gb10")
    shutil.copytree(base / "data" / "benchmark-consumer-amd", temporary / "data" / "benchmark-consumer-amd")
    if (base / "data" / "reports").is_dir():      # Benchmark Result reports (Markdown), downloadable from the GB10 results page
        shutil.copytree(base / "data" / "reports", temporary / "data" / "reports")
    if (base / "data" / "benchmark-result").is_dir():      # organised per-machine result files (summary, sheet, cases, preflight notes) for the Benchmark Result page
        shutil.copytree(base / "data" / "benchmark-result", temporary / "data" / "benchmark-result")
    shutil.copytree(base / "data" / "benchmark-archive", temporary / "data" / "benchmark-archive")
    shutil.copytree(base / "data" / "terminal", temporary / "data" / "terminal")
    shutil.copy2(base / "data" / "benchmark-registry.json", temporary / "data" / "benchmark-registry.json")
    shutil.copy2(base / "data" / "rd-list.json", temporary / "data" / "rd-list.json")
    shutil.copy2(base / "data" / "test-status.json", temporary / "data" / "test-status.json")
    shutil.copy2(base / "data" / "rayserve-phase2.json", temporary / "data" / "rayserve-phase2.json")
    shutil.copy2(base / "data" / "research-examples.json", temporary / "data" / "research-examples.json")
    shutil.copy2(base / "data" / "lmcache-report.json", temporary / "data" / "lmcache-report.json")
    shutil.copy2(base / "data" / "optimize-report.json", temporary / "data" / "optimize-report.json")
    shutil.copy2(base / "data" / "eagle4-report.json", temporary / "data" / "eagle4-report.json")
    shutil.copy2(base / "data" / "report3.json", temporary / "data" / "report3.json")
    shutil.copy2(base / "data" / "AISO_AISO1WIN_gufo_matrix.json", temporary / "data" / "AISO_AISO1WIN_gufo_matrix.json")
    shutil.copy2(base / "data" / "colibri-report.json", temporary / "data" / "colibri-report.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_colibri_speed.json", temporary / "data" / "AISO_PRO6000_colibri_speed.json")
    shutil.copy2(base / "data" / "dynamo-report.json", temporary / "data" / "dynamo-report.json")
    shutil.copy2(base / "data" / "rocm-report.json", temporary / "data" / "rocm-report.json")
    shutil.copy2(base / "data" / "maya-report.json", temporary / "data" / "maya-report.json")
    shutil.copy2(base / "data" / "tensorfold-report.json", temporary / "data" / "tensorfold-report.json")
    shutil.copy2(base / "data" / "gufo-report.json", temporary / "data" / "gufo-report.json")
    shutil.copy2(base / "data" / "kyojin-report.json", temporary / "data" / "kyojin-report.json")
    for name in ("magnitude-report.json", "glimmer-report.json"):
        shutil.copy2(base / "data" / name, temporary / "data" / name)
    shutil.copy2(base / "data" / "slot-report.json", temporary / "data" / "slot-report.json")
    shutil.copy2(base / "data" / "basalt-report.json", temporary / "data" / "basalt-report.json")
    shutil.copy2(base / "data" / "AISO1Win_rocm_speed.json", temporary / "data" / "AISO1Win_rocm_speed.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_maya_speed.json", temporary / "data" / "AISO_PRO6000_maya_speed.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_tensorfold_speed.json", temporary / "data" / "AISO_PRO6000_tensorfold_speed.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_dynamo_routing.json", temporary / "data" / "AISO_PRO6000_dynamo_routing.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_dynamo_tune.json", temporary / "data" / "AISO_PRO6000_dynamo_tune.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_inkling_optimize_20261214.json", temporary / "data" / "AISO_PRO6000_inkling_optimize_20261214.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_inkling_maya_20261214.json", temporary / "data" / "AISO_PRO6000_inkling_maya_20261214.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_magnitude_20261214.json", temporary / "data" / "AISO_PRO6000_magnitude_20261214.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_glimmer_20261214.json", temporary / "data" / "AISO_PRO6000_glimmer_20261214.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_kyojin_20261214.json", temporary / "data" / "AISO_PRO6000_kyojin_20261214.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_basalt_20261214.json", temporary / "data" / "AISO_PRO6000_basalt_20261214.json")
    shutil.copy2(base / "data" / "AISO_PRO6000_engines_20261214.json", temporary / "data" / "AISO_PRO6000_engines_20261214.json")
    shutil.copy2(base / "data" / "gpu-usage.json", temporary / "data" / "gpu-usage.json")
    for extra in ("run-snapshot.json", "pro6000-preflight.json", "litellm-phase2.json"):      # view-only status of the running test; the preflight record shown under the PRO6000 result
        if (base / "data" / extra).exists():
            shutil.copy2(base / "data" / extra, temporary / "data" / extra)
    shutil.copy2(base / "data" / "litellm-published-run.json", temporary / "data" / "litellm-published-run.json")
    shutil.copy2(base / "data" / "sizing-model-sizes.json", temporary / "data" / "sizing-model-sizes.json")
    shutil.copy2(base / "data" / "sizing-capacity.json", temporary / "data" / "sizing-capacity.json")
    shutil.copy2(base / "data" / "customize-questionnaire.json", temporary / "data" / "customize-questionnaire.json")
    shutil.copytree(base / "data" / "benchmark-troubleshooting", temporary / "data" / "benchmark-troubleshooting", ignore=shutil.ignore_patterns("*.md"))
    key = file_key_from_env()
    products = [sanitized_product(product, data_root, temporary, key, output) for product in catalog.get("products", []) if product.get("publish", {}).get("enabled", True)]
    published = {
        "version": catalog.get("version", 1),
        "updated_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "access_policy": sanitized_access_policy(catalog.get("access_policy", {})),
        "categories": catalog.get("categories", []),
        "model_matrix": catalog.get("model_matrix", []),
        "products": products,
    }
    (temporary / "data" / "products.json").write_text(json.dumps(published, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (temporary / "README.txt").write_text("Generated by AISO Platform. Do not edit this folder manually.\n", encoding="utf-8")
    if output.exists():
        shutil.rmtree(output)
    temporary.replace(output)
    file_count = sum(len(product["published"][kind]) for product in products for kind in ("documents", "benchmark", "scripts"))
    return {"output": str(output), "products": len(products), "files": file_count, "files_encrypted": bool(key),
            "note": "" if key else "AISO_FILE_PASSWORD is not set: kept the already-published encrypted files; changed files were not re-published."}


if __name__ == "__main__":
    base = Path(__file__).resolve().parent
    config = read_json(base / "config.json")
    configured_root = Path(config.get("data_root", "~/AISO-Platform-Data")).expanduser()
    root = (base / configured_root).resolve() if not configured_root.is_absolute() else configured_root.resolve()
    print(json.dumps(export_catalog(base, root), ensure_ascii=False, indent=2))
