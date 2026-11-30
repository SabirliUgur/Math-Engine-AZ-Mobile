import json
import os
import re
import subprocess

version = args.get("version")
version_code = args.get("version_code")

if not version or not str(version).strip():
    raise ValueError("Məcburi 'version' parametri ötürülməyib (məs: '1.7.3').")
if not version_code or not str(version_code).strip():
    raise ValueError("Məcburi 'version_code' parametri ötürülməyib (məs: '11').")

version = str(version).strip()
version_code = str(version_code).strip()

DOMAIN_FILES = {
    "MATH": ["js/math-core.js", "js/step-solver.js", "js/math-editor.js", "js/formula-hub.js"],
    "GUIDE": ["js/guide-bot.js"],
    "GRAPH": ["js/visual-charts.js"],
    "SHELL": ["index.html", "style.css", "app.js", "js/i18n.js"],
}
MODEL_PRIORITY = {"flash_lite": 0, "flash": 1, "inherit": 2, "pro": 3}

BACKLOG_FILE = "BACKLOG.md"
TASK_LINE_RE = re.compile(r"^\s*-\s*\[\s*\]\s*\[([^\]]+)\]\s*(.+?)\s*$")


def parse_backlog(path):
    if not os.path.exists(path):
        raise FileNotFoundError(f"{path} tapılmadı.")

    parsed = []
    with open(path, "r", encoding="utf-8") as f:
        for idx, raw_line in enumerate(f):
            m = TASK_LINE_RE.match(raw_line)
            if not m:
                continue

            meta_raw, desc = m.group(1), m.group(2).strip()
            parts = [p.strip() for p in meta_raw.split("|") if p.strip()]
            domain = parts[0].upper() if parts else "SHELL"
            if domain == "UI":
                domain = "SHELL"
            if domain not in DOMAIN_FILES:
                domain = "SHELL"

            model = "flash"
            target_file = None
            after = []
            for part in parts[1:]:
                if ":" not in part:
                    continue
                k, v = [x.strip() for x in part.split(":", 1)]
                k_low = k.lower()
                if k_low == "model" and v:
                    model = v
                elif k_low == "file" and v:
                    target_file = v
                elif k_low == "after" and v:
                    after = [x.strip().upper() for x in v.split(",") if x.strip()]

            parsed.append({
                "line_index": idx,
                "raw_line": raw_line,
                "domain": domain,
                "model": model,
                "file": target_file,
                "after": after,
                "desc": desc,
            })
    return parsed


def pick_group_model(domain_tasks):
    best_model = "flash"
    best_score = -1
    for t in domain_tasks:
        m = t.get("model", "flash")
        score = MODEL_PRIORITY.get(m, 1)
        if score > best_score:
            best_score = score
            best_model = m
    return best_model


def format_task_list(domain_tasks):
    lines = []
    for i, t in enumerate(domain_tasks, 1):
        file_hint = f" (fayl: {t['file']})" if t.get("file") else ""
        lines.append(f"{i}. {t['desc']}{file_hint}")
    return "\n".join(lines)


def get_current_branches():
    res = subprocess.run(["git", "branch", "--format=%(refname:short)"], capture_output=True, text=True, shell=True)
    return set(res.stdout.split())


def merge_branches(branches):
    merged = []
    for b in branches:
        if not b or b == "main":
            continue
        ahead = subprocess.run(["git", "rev-list", f"main..{b}", "--count"], capture_output=True, text=True, shell=True).stdout.strip()
        if ahead and int(ahead) > 0:
            log(f"Budaq '{b}' main-dən {ahead} commit irəlidədir. main budağına birləşdirilir...")
            m_res = subprocess.run(["git", "merge", b, "--no-edit"], capture_output=True, text=True, shell=True)
            m_out = (m_res.stdout or "") + (m_res.stderr or "")
            log(f"[{b} -> main merge] (kod {m_res.returncode}):\n{m_out.strip()}")
            if m_res.returncode != 0:
                raise RuntimeError(f"Git merge xətası ({b} -> main):\n{m_out}")
            merged.append(b)
        else:
            log(f"Budaq '{b}' üzərində yeni commit yoxdur, birləşmə tələb olunmur.")
    return merged


open_tasks = parse_backlog(BACKLOG_FILE)
if not open_tasks:
    raise ValueError("BACKLOG.md daxilində icra ediləcək açıq (- [ ]) tapşırıq tapılmadı.")

grouped = {d: [] for d in DOMAIN_FILES}
for t in open_tasks:
    grouped[t["domain"]].append(t)

log(
    "BACKLOG.md dalğalı qruplaşdırması: "
    + ", ".join(f"{d}={len(grouped[d])}" for d in DOMAIN_FILES if grouped[d])
)

all_accumulated_keys = []
all_summaries = []

# =========================================================================
# DALĞA 1: Əsas Mühərriklər ([MATH] və [GRAPH] — Paralel & İzole Budaqlar)
# =========================================================================
wave1_domains = [d for d in ("MATH", "GRAPH") if grouped[d]]
if wave1_domains:
    phase("1. Dalğa 1 — Əsas Mühərriklər ([MATH] və [GRAPH] — İzole Budaqlar)")
    wave1_groups = [
        {"domain": d, "tasks": grouped[d], "files": DOMAIN_FILES[d], "model": pick_group_model(grouped[d])}
        for d in wave1_domains
    ]
    branches_before = get_current_branches()

    wave1_results = await parallel(
        wave1_groups,
        lambda g: agent(
            f"Domain: [{g['domain']}]\n"
            f"Allowed target files: {', '.join(g['files'])}\n\n"
            f"Tasks:\n{format_task_list(g['tasks'])}\n\n"
            "STRICT CONSTRAINTS:\n"
            f"1. Edit ONLY the allowed target files for [{g['domain']}]: {', '.join(g['files'])}.\n"
            "2. Do NOT edit index.html, style.css, app.js, js/i18n.js, BACKLOG.md, or version files.\n"
            "3. Return all required new AZ and EN translation key-value pairs in the 'i18n_keys' field.\n"
            "4. If any task description is a placeholder or template text (e.g. 'Bura ... tapşırığı yaz'), skip editing for that task and note it in 'summary'.\n"
            "5. If you edited code, commit your changes inside your branch (git add -A; git commit -m 'feat: ...') before calling finish.\n"
            "6. In the finish call, return your current branch name (`git branch --show-current`) in the 'branch' field.",
            schema={
                "type": "object",
                "properties": {
                    "summary": {"type": "string"},
                    "branch": {"type": "string"},
                    "i18n_keys": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "key": {"type": "string"},
                                "az": {"type": "string"},
                                "en": {"type": "string"},
                            },
                            "required": ["key", "az", "en"],
                        },
                    },
                },
                "required": ["summary", "i18n_keys"],
            },
            role=f"Wave 1 Worker: {g['domain']}",
            workspace="branch",
            model=g["model"],
        ),
    )

    phase("1.1. Dalğa 1 Budaqlarının main-ə Birləşdirilməsi (Git Merge)")
    branches_after = get_current_branches()
    new_branches = list((branches_after - branches_before) | {r.get("branch") for r in wave1_results if r.get("branch")})
    merged_w1 = merge_branches(new_branches)
    log(f"Dalğa 1 birləşməsi tamamlandı. Birləşdirilən: {merged_w1}")

    for r in wave1_results:
        all_summaries.append(f"[{r.get('branch', 'WAVE1')}] {r.get('summary', '')}")
        all_accumulated_keys.extend(r.get("i18n_keys", []))

# =========================================================================
# DALĞA 2: Bələdçi İnteqrasiyası ([GUIDE | after: MATH])
# =========================================================================
if grouped["GUIDE"]:
    phase("2. Dalğa 2 — Bələdçi İnteqrasiyası ([GUIDE | after: MATH] — İzole Budaq)")
    guide_group = {
        "domain": "GUIDE",
        "tasks": grouped["GUIDE"],
        "files": DOMAIN_FILES["GUIDE"],
        "model": pick_group_model(grouped["GUIDE"]),
    }
    branches_before = get_current_branches()

    guide_result = await agent(
        f"Domain: [GUIDE]\n"
        f"Allowed target files: {', '.join(guide_group['files'])}\n\n"
        f"Tasks:\n{format_task_list(guide_group['tasks'])}\n\n"
        "CONTEXT:\n"
        "Wave 1 (MATH & GRAPH) code has been successfully merged into main. You have access to the latest polynomial factorization and unit converter methods in MathCore / StepSolver.\n\n"
        "STRICT CONSTRAINTS:\n"
        "1. Edit ONLY js/guide-bot.js.\n"
        "2. Do NOT edit index.html, style.css, app.js, js/i18n.js, BACKLOG.md, or version files.\n"
        "3. Return all required new AZ and EN translation key-value pairs in the 'i18n_keys' field.\n"
        "4. If you edited code, commit your changes inside your branch (git add -A; git commit -m 'feat(guide): ...') before calling finish.\n"
        "5. In the finish call, return your current branch name (`git branch --show-current`) in the 'branch' field.",
        schema={
            "type": "object",
            "properties": {
                "summary": {"type": "string"},
                "branch": {"type": "string"},
                "i18n_keys": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "key": {"type": "string"},
                            "az": {"type": "string"},
                            "en": {"type": "string"},
                        },
                        "required": ["key", "az", "en"],
                    },
                },
            },
            "required": ["summary", "i18n_keys"],
        },
        role="Wave 2 Worker: GUIDE",
        workspace="branch",
        model=guide_group["model"],
    )

    phase("2.1. Dalğa 2 Budağının main-ə Birləşdirilməsi (Git Merge)")
    branches_after = get_current_branches()
    new_branches = list((branches_after - branches_before) | ({guide_result.get("branch")} if guide_result.get("branch") else set()))
    merged_w2 = merge_branches(new_branches)
    log(f"Dalğa 2 birləşməsi tamamlandı. Birləşdirilən: {merged_w2}")

    all_summaries.append(f"[GUIDE] {guide_result.get('summary', '')}")
    all_accumulated_keys.extend(guide_result.get("i18n_keys", []))

# =========================================================================
# DALĞA 3: Mərkəzi Qabıq və Lokalizasiya ([SHELL | after: MATH, GRAPH, GUIDE])
# =========================================================================
phase("3. Dalğa 3 — Mərkəzi Qabıq və Lokalizasiya ([SHELL] + Bütün i18n Açarları)")
shell_tasks = grouped["SHELL"]
shell_prompt_parts = [
    "Apply central shell and localization updates ONLY to: index.html, style.css, app.js, js/i18n.js.",
    "Do NOT touch BACKLOG.md or version numbers directly.",
    "CONTEXT:",
    "All underlying modules (MATH, GRAPH, GUIDE) have been implemented and merged into main.",
]
if all_accumulated_keys:
    shell_prompt_parts.append(
        "1. Add these translation keys cleanly to both 'az' and 'en' dictionaries in js/i18n.js:\n"
        + json.dumps(all_accumulated_keys, ensure_ascii=False, indent=2)
    )
if shell_tasks:
    shell_prompt_parts.append(
        "2. Implement these [SHELL] tasks in index.html, style.css, app.js, and js/i18n.js:\n"
        + format_task_list(shell_tasks)
    )
shell_prompt_parts.append(
    "Follow all project rules:\n"
    "- 100% offline & zero external API.\n"
    "- Bilingual AZ/EN completeness for every new label, tooltip, tab name, placeholder, and message.\n"
    "- No bottom navigation bar (navigation only via left sliding drawer ☰).\n"
    "- Minimum 44x44px touch targets with touch-action: manipulation.\n"
    "- e.stopPropagation() on drawer/popover buttons and interactions."
)

shell_summary = await agent(
    "\n\n".join(shell_prompt_parts),
    schema={"type": "string"},
    role="Wave 3 Central Shell & i18n Integrator",
    workspace="inherit",
    model=pick_group_model(shell_tasks) if shell_tasks else "flash",
)
all_summaries.append(f"[SHELL/i18n] {shell_summary}")

# =========================================================================
# DALĞA 4: 0-Token Versiya Bump, Test və Capacitor Sync
# =========================================================================
phase("4. Dalğa 4 — Versiya, Test və Capacitor Sync (0-Token)")


def run_cmd(cmd):
    res = subprocess.run(cmd, capture_output=True, text=True, shell=True)
    out = (res.stdout or "") + (res.stderr or "")
    log(f"[{cmd}] (exit code {res.returncode}):\n{out.strip()}")
    return out


bump_out = run_cmd(f"npm run bump {version} {version_code}")
test_out = run_cmd("npm test")
sync_out = run_cmd("npm run cap:sync")

# =========================================================================
# DALĞA 5: BACKLOG Yenilənməsi və Final QA Hesabatı
# =========================================================================
phase("5. Dalğa 5 — BACKLOG Yenilənməsi və Final QA Hesabatı")
executed_indices = {t["line_index"] for t in open_tasks}
with open(BACKLOG_FILE, "r", encoding="utf-8") as f:
    backlog_lines = f.readlines()

updated_backlog = []
marked_count = 0
for idx, line in enumerate(backlog_lines):
    if idx in executed_indices and line.lstrip().startswith("- [ ]"):
        line = line.replace("- [ ]", "- [x]", 1)
        marked_count += 1
    updated_backlog.append(line)

with open(BACKLOG_FILE, "w", encoding="utf-8") as f:
    f.writelines(updated_backlog)
log(f"BACKLOG.md: {marked_count} tapşırıq - [x] olaraq qeyd edildi.")

report = await agent(
    f"Summarize completed changes for Mobile v{version} (versionCode {version_code}) in Azerbaijani.\n"
    f"Modules: {json.dumps(all_summaries, ensure_ascii=False)}\n"
    f"Bump output:\n{bump_out}\n"
    f"Test output:\n{test_out}\n"
    f"Cap sync:\n{sync_out}\n"
    "List modified files clearly and state that user confirmation is required before git push.",
    schema={"type": "string"},
    role="Release Gatekeeper",
    model="flash",
)
log(report)
