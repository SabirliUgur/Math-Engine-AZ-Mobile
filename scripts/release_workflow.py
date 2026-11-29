import json

version = args.get("version", "1.7.2")
version_code = str(args.get("version_code", "10"))
tasks = args.get("tasks", [])

if not tasks:
    raise ValueError("args['tasks'] bos ola bilmez. BACKLOG.md faylindan tapsiriqlari otur.")

phase("1. Paralel Modul Icrasi (Izole Budaqlar)")
worker_results = await parallel(tasks, lambda t: agent(
    f"Target file: {t['file']}\n"
    f"Task: {t['desc']}\n\n"
    "STRICT CONSTRAINTS:\n"
    "1. Edit ONLY the target file (and style.css if CSS is strictly required for this component).\n"
    "2. Do NOT edit js/i18n.js, index.html, or version files directly.\n"
    "3. Return all required new AZ and EN translation key-value pairs in the 'i18n_keys' field.",
    schema={
        "type": "object",
        "properties": {
            "summary": {"type": "string"},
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

phase("2. Merkezi Lokalizasiya (js/i18n.js)")
all_keys = [k for r in worker_results for k in r.get("i18n_keys", [])]
if all_keys:
    await agent(
        f"Add these translation keys cleanly to both 'az' and 'en' dictionaries in js/i18n.js:\n"
        f"{json.dumps(all_keys, ensure_ascii=False, indent=2)}",
        schema={"type": "string"},
        role="i18n Integrator",
        model="flash",
    )

phase("3. Versiya, Test ve Capacitor Sync (0-Token)")
bump_out = await call_tool("run_command", CommandLine=f"npm run bump {version} {version_code}")
test_out = await call_tool("run_command", CommandLine="npm test")
sync_out = await call_tool("run_command", CommandLine="npm run cap:sync")

phase("4. Final QA Hesabati")
report = await agent(
    f"Summarize completed changes for Mobile v{version} (versionCode {version_code}) in Azerbaijani.\n"
    f"Modules: {json.dumps([r['summary'] for r in worker_results], ensure_ascii=False)}\n"
    f"Bump output:\n{bump_out}\n"
    f"Test output:\n{test_out}\n"
    f"Cap sync:\n{sync_out}\n"
    "Create a local git commit and ask user confirmation before git push.",
    schema={"type": "string"},
    role="Release Gatekeeper",
    model="flash",
)
log(report)
