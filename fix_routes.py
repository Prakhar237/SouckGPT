import os
import glob
import re

routes = glob.glob("app/api/**/route.ts", recursive=True)

for route in routes:
    with open(route, "r") as f:
        content = f.read()

    # Skip if already added
    if "const clientApiKey =" in content:
        continue

    # 1. Inject clientApiKey extraction
    # We'll inject it right after the first `const body = await req.json();` or similar
    # or just at the beginning of the `export async function POST(req: Request)`
    
    post_match = re.search(r'export async function POST\(\s*req(?:\s*:\s*(?:NextRequest|Request))?\s*\)\s*{', content)
    if not post_match:
        continue

    insertion_point = post_match.end()
    injection = "\n  const clientApiKey = req.headers.get(\"x-gemini-api-key\");\n"
    
    new_content = content[:insertion_point] + injection + content[insertion_point:]
    
    # 2. Update function calls
    new_content = re.sub(r'generateImage\(([^,]+)\)', r'generateImage(\1, clientApiKey)', new_content)
    new_content = re.sub(r'modifyImage\(([^,]+),\s*([^,]+),\s*([^)]+)\)', r'modifyImage(\1, \2, \3, clientApiKey)', new_content)
    new_content = re.sub(r'generateGeminiChat\(([^,]+),\s*([^)]+)\)', r'generateGeminiChat(\1, \2, clientApiKey)', new_content)
    # streamGeminiChat has 2 args
    new_content = re.sub(r'streamGeminiChat\(([^,]+),\s*([^)]+)\)', r'streamGeminiChat(\1, \2, clientApiKey)', new_content)
    
    # streamGeminiText, generateGeminiText takes (prompt, opts)
    # this is a bit harder because opts is an object.
    new_content = re.sub(r'streamGeminiText\(([^,]+),\s*{([^}]*)}\)', r'streamGeminiText(\1, {\2, clientApiKey})', new_content)
    new_content = re.sub(r'generateGeminiText\(([^,]+)\)', r'generateGeminiText(\1, { clientApiKey })', new_content)
    
    with open(route, "w") as f:
        f.write(new_content)

print("Updated route files!")
