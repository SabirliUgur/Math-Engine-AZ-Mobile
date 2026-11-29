import json
import os
import subprocess

version = args.get("version")
version_code = args.get("version_code")

if not version or not str(version).strip():
    raise ValueError("Məcburi 'version' parametri ötürülməyib (məs: '1.7.3').")
if not version_code or not str(version_code).strip():
    raise ValueError("Məcburi 'version_code' parametri ötürülməyib (məs: '11').")

version = str(version).strip()
version_code = str(version_code).strip()
tasks = args.get("tasks", [])

if not tasks:
    raise ValueError("args['tasks'] boş ola bilməz. BACKLOG.md faylından tapşırıqları ötür.")

phase("1. Paralel Modul İcrası (İzole Budaqlar)")
worker_results = await parallel(tasks, lambda t: agent(
    f"Target file: {t['file']}\n"
    f"Task: {t['desc']}\n\n"
    "STRICT CONSTRAINTS:\n"
    "1. Edit ONLY the target file (and style.css if CSS is strictly required for this component).\n"
    "2. Do NOT edit js/i18n.js, index.html, or version files directly.\n"
    "3. Return all required new AZ and EN translation key-value pairs in the 'i18n_keys' field.\n"
    "4. If the task description is a placeholder or template text (e.g. 'Bura ... tapşırığı yaz'), do NOT edit any files; return empty i18n_keys and an informative summary.\n"
    "5. If you edited code, commit your changes inside your branch before calling finish so they can be merged into main.\n"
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
                        "en": {"type": "string"}
                    },
                    "required": ["key", "az", "en"]
                }
            }
        },
        "required": ["summary", "i18n_keys"]
    },
    role=t.get("role", f"Worker: {t['file']}"),
    workspace="branch",
    model=t.get("model", "flash"),
))

phase("1.1. İzole Budaqların main-ə Birləşdirilməsi (Git Merge)")
branches_to_merge = []
for r in worker_results:
    b = r.get("branch")
    if b and b != "main" and b not in branches_to_merge:
        branches_to_merge.append(b)

worktree_out = subprocess.run(["git", "worktree", "list"], capture_output=True, text=True, shell=True).stdout
for line in worktree_out.splitlines():
    if "[" in line and "]" in line:
        b = line.split("[")[1].split("]")[0]
        if b.startswith("workflow-") and b not in branches_to_merge:
            branches_to_merge.append(b)

merged_branches = []
for b in branches_to_merge:
    ahead = subprocess.run(["git", "rev-list", f"main..{b}", "--count"], capture_output=True, text=True, shell=True).stdout.strip()
    if ahead and int(ahead) > 0:
        log(f"Budaq {b} main-dən {ahead} commit irəlidədir. main budağına birləşdirilir...")
        m_res = subprocess.run(["git", "merge", b, "--no-edit"], capture_output=True, text=True, shell=True)
        m_out = (m_res.stdout or "") + (m_res.stderr or "")
        log(f"[{b} -> main merge] (kod {m_res.returncode}):\n{m_out.strip()}")
        if m_res.returncode != 0:
            raise RuntimeError(f"Git merge xətası ({b} -> main):\n{m_out}")
        merged_branches.append(b)
    else:
        log(f"Budaq {b} üzərində yeni commit yoxdur, birləşmə tələb olunmur.")

if merged_branches:
    log(f"Uğurla birləşdirilən budaqlar: {', '.join(merged_branches)}")

phase("2. Mərkəzi Lokalizasiya (js/i18n.js)")
all_keys = [k for r in worker_results for k in r.get("i18n_keys", [])]
if all_keys:
    await agent(
        f"Add these translation keys cleanly to both 'az' and 'en' dictionaries in js/i18n.js:\n"
        f"{json.dumps(all_keys, ensure_ascii=False, indent=2)}",
        schema={"type": "string"},
        role="i18n Integrator",
        model="flash",
    )

phase("3. Versiya, Test və Capacitor Sync (0-Token)")
def run_cmd(cmd):
    res = subprocess.run(cmd, capture_output=True, text=True, shell=True)
    out = (res.stdout or "") + (res.stderr or "")
    log(f"[{cmd}] (exit code {res.returncode}):\n{out.strip()}")
    return out

bump_out = run_cmd(f"npm run bump {version} {version_code}")
test_out = run_cmd("npm test")
sync_out = run_cmd("npm run cap:sync")

phase("4. Final QA Hesabatı və BACKLOG Yenilənməsi")
# BACKLOG.md daxilində icra olunmuş tapşırıqları - [x] et
backlog_file = "BACKLOG.md"
if os.path.exists(backlog_file):
    with open(backlog_file, "r", encoding="utf-8") as f:
        backlog_lines = f.readlines()

    updated_backlog = []
    marked_count = 0
    for line in backlog_lines:
        if line.strip().startswith("- [ ]"):
            matched = False
            for t in tasks:
                t_file = t.get("file", "")
                t_desc = t.get("desc", "")
                if t_file and t_file in line:
                    matched = True
                    break
                if t_desc and t_desc in line:
                    matched = True
                    break
            if matched:
                line = line.replace("- [ ]", "- [x]", 1)
                marked_count += 1
        updated_backlog.append(line)

    with open(backlog_file, "w", encoding="utf-8") as f:
        f.writelines(updated_backlog)
    log(f"BACKLOG.md: {marked_count} tapşırıq - [x] olaraq qeyd edildi.")

report = await agent(
    f"Summarize completed changes for Mobile v{version} (versionCode {version_code}) in Azerbaijani.\n"
    f"Modules: {json.dumps([r['summary'] for r in worker_results], ensure_ascii=False)}\n"
    f"Bump output:\n{bump_out}\n"
    f"Test output:\n{test_out}\n"
    f"Cap sync:\n{sync_out}\n"
    "List modified files clearly and state that user confirmation is required before git push.",
    schema={"type": "string"},
    role="Release Gatekeeper",
    model="flash",
)
log(report)
