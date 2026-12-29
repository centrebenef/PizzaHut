import subprocess,sys,pathlib,json
from PIL import Image
root=pathlib.Path(__file__).resolve().parent
def run(*args):
 print(*args,flush=True);subprocess.run(args,cwd=root,check=True)
zig=[sys.executable,'-m','ziglang']
run(*zig,'c++','product.cpp','-O2','-o','product-render.exe')
run(*zig,'c++','product.cpp','-target','wasm32-freestanding','-O2','-fno-exceptions','-fno-rtti','-nostdlib','-Wl,--no-entry','-Wl,--export=generate','-Wl,--export=vertices','-o','public/product.wasm')
views=json.loads((root/"views.json").read_text(encoding="utf8"))
for entry in views["variants"]:
 v=entry["variant"]
 for c in range(3):
  run(str(root/'product-render.exe'),str(v),str(c))
  Image.frombytes('RGBA',(700,500),(root/'render.rgba').read_bytes()).save(root/'public'/'assets'/f'render-{v}-{c}.png')
(root/'render.rgba').unlink(missing_ok=True)

