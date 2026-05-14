import re

with open("components/Sidebar.tsx", "r") as f:
    content = f.read()

# Add onOpenSettings to props
content = content.replace("onDelete: (id: string) => void;\n}", "onDelete: (id: string) => void;\n  onOpenSettings?: () => void;\n}")

content = content.replace("onDelete,\n}: SidebarProps", "onDelete,\n  onOpenSettings,\n}: SidebarProps")

# Make the user pill clickable to open settings
# <div className="m-3 flex items-center gap-3 rounded-xl border border-line bg-white/[0.03] px-2.5 py-2">
pill = '<div className="m-3 flex items-center gap-3 rounded-xl border border-line bg-white/[0.03] px-2.5 py-2'
new_pill = '<div role="button" onClick={onOpenSettings} className="cursor-pointer m-3 flex items-center gap-3 rounded-xl border border-line bg-white/[0.03] px-2.5 py-2 transition-colors hover:bg-white/[0.06]'

content = content.replace(pill, new_pill)

with open("components/Sidebar.tsx", "w") as f:
    f.write(content)
