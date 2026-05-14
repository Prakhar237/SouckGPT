import re

with open("app/page.tsx", "r") as f:
    content = f.read()

# 1. Imports
content = content.replace('import QuickActions from "@/components/QuickActions";',
'''import QuickActions from "@/components/QuickActions";
import SettingsModal from "@/components/SettingsModal";''')

# 2. State
state_search = r'const \[modifying, setModifying\] = useState\(false\);'
state_repl = '''const [modifying, setModifying] = useState(false);
  const [showSettings, setShowSettings] = useState(false);'''
content = re.sub(state_search, state_repl, content)

# 3. Add apiFetch wrapper
api_fetch_def = '''
  const apiFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers || {});
    const key = localStorage.getItem("gemini_api_key");
    if (key) {
      headers.set("x-gemini-api-key", key);
    }
    return fetch(input, { ...init, headers });
  };
'''

content = content.replace('const activeProject = projects.find((p) => p.id === activeId) || null;',
api_fetch_def + '\n  const activeProject = projects.find((p) => p.id === activeId) || null;')

# 4. Replace fetch("/api/") with apiFetch("/api/")
content = content.replace('fetch("/api/', 'apiFetch("/api/')
content = content.replace('fetch(`/api/', 'apiFetch(`/api/')

# 5. Pass onOpenSettings to Sidebar
sidebar_str = '<Sidebar projects={projects} activeProjectId={activeId} onSelect={setActiveId} onCreate={createProject} onDelete={deleteProject} />'
sidebar_new = '<Sidebar projects={projects} activeProjectId={activeId} onSelect={setActiveId} onCreate={createProject} onDelete={deleteProject} onOpenSettings={() => setShowSettings(true)} />'
content = content.replace(sidebar_str, sidebar_new)

# 6. Add SettingsModal component at the end
modal_str = '<EditImageModal open={!!editTarget} onClose={() => !modifying && setEditTarget(null)} onSubmit={submitModification} currentImageUrl={editTarget?.url || ""} loading={modifying} />'
modal_new = modal_str + '\n      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />'
content = content.replace(modal_str, modal_new)

with open("app/page.tsx", "w") as f:
    f.write(content)
