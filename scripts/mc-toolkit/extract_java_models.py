#!/usr/bin/env python3
"""
Extract Minecraft Java mob models + animations from your game jar as readable Java source.

What it does
  1. finds your newest  .minecraft/versions/<ver>/<ver>.jar  (or use --jar)
  2. pulls out only the classes that matter:
       net/minecraft/client/model/**        mob models (cubes, pivots, UVs, setupAnim)
       net/minecraft/client/animation/**     keyframe animations (frog, camel, warden, ...)
       net/minecraft/client/renderer/entity/**   renderers (scale, texture paths, layers)
  3. decompiles them with Vineflower (downloaded from Maven Central if you don't pass --decompiler)
  4. zips the .java files so you can attach one small file

Needs: Python 3.8+ and Java 17+ (auto-detected, including the one the Minecraft launcher installs).
Usage:
  python extract_java_models.py                 # auto-detect jar, write ./mc_models_src and mc_models_src.zip
  python extract_java_models.py --jar C:\\path\\to\\26.1.jar --out out_dir
Note: only versions whose jar is NOT obfuscated work directly (Mojang ships unobfuscated jars
from 26.1 on). For an older obfuscated jar the script stops and tells you; use a newer version.
This is for reading/reference on your own machine - don't redistribute Mojang's code.
"""
import argparse, os, platform, re, shutil, subprocess, sys, tempfile, urllib.request, zipfile

WANT = ("net/minecraft/client/model/", "net/minecraft/client/animation/", "net/minecraft/client/renderer/entity/")
PROBE = "net/minecraft/client/model/"
VINEFLOWER_URL = "https://repo1.maven.org/maven2/org/vineflower/vineflower/1.10.1/vineflower-1.10.1.jar"


def mc_dir():
    s = platform.system()
    if s == "Windows":
        return os.path.join(os.environ.get("APPDATA", ""), ".minecraft")
    if s == "Darwin":
        return os.path.expanduser("~/Library/Application Support/minecraft")
    return os.path.expanduser("~/.minecraft")


def vkey(v):
    return [int(x) if x.isdigit() else 0 for x in re.split(r"[.\-_ ]", v)]


def find_jar():
    root = os.path.join(mc_dir(), "versions")
    if not os.path.isdir(root):
        sys.exit("Could not find %s - pass --jar <path to the version .jar>" % root)
    vers = [d for d in os.listdir(root) if os.path.isfile(os.path.join(root, d, d + ".jar"))]
    if not vers:
        sys.exit("No version jars in %s - run the game once, or pass --jar" % root)
    vers.sort(key=vkey)
    # prefer release-looking names (digits and dots only) over snapshots / loader profiles
    rel = [v for v in vers if re.fullmatch(r"[0-9.]+", v)] or vers
    v = rel[-1]
    print("using version", v)
    return os.path.join(root, v, v + ".jar")


def download(url, dest):
    print("downloading", url)
    urllib.request.urlretrieve(url, dest)


def java_major(exe):
    try:
        r = subprocess.run([exe, "-version"], capture_output=True, text=True)
        m = re.search(r'version "(\d+)(?:\.(\d+))?', r.stderr + r.stdout)
        if not m:
            return 0
        return int(m.group(2)) if m.group(1) == "1" and m.group(2) else int(m.group(1))
    except Exception:
        return 0


def find_java(explicit=None):
    """Vineflower needs Java 17+. The PATH one is often Java 8, so also look at the runtimes the launcher installs."""
    if explicit:
        return explicit if java_major(explicit) >= 17 else sys.exit("--java must point to Java 17 or newer")
    cands = []
    if shutil.which("java"):
        cands.append(shutil.which("java"))
    exe = "java.exe" if platform.system() == "Windows" else "java"
    roots = [os.path.join(mc_dir(), "runtime")]
    if platform.system() == "Windows":
        la = os.environ.get("LOCALAPPDATA", "")
        roots += [os.path.join(la, "Packages", "Microsoft.4297127D64EC6_8wekyb3d8bbwe", "LocalCache", "Local", "runtime"),
                  os.path.join(os.environ.get("ProgramFiles", ""), "Java"), os.path.join(os.environ.get("ProgramFiles", ""), "Eclipse Adoptium"),
                  os.path.join(os.environ.get("ProgramFiles", ""), "Microsoft"), os.path.join(os.environ.get("ProgramFiles(x86)", ""), "Minecraft Launcher", "runtime")]
    for root in roots:
        for d, _, fs in os.walk(root):
            if exe in fs and os.path.basename(d) == "bin":
                cands.append(os.path.join(d, exe))
    best = None
    for c in cands:
        v = java_major(c)
        if v >= 17 and (best is None or v > best[0]):
            best = (v, c)
    if not best:
        sys.exit("No Java 17+ found. Install one (e.g. Temurin 21 from adoptium.net) or pass --java <path to java.exe>.")
    print("using Java", best[0], "->", best[1])
    return best[1]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--jar", help="path to the client jar (default: newest in .minecraft/versions)")
    ap.add_argument("--out", default="mc_models_src", help="output folder (default: mc_models_src)")
    ap.add_argument("--decompiler", help="path to a Vineflower jar (default: download from Maven Central)")
    ap.add_argument("--java", help="path to a Java 17+ java.exe (default: auto-detect, incl. the Minecraft launcher runtime)")
    ap.add_argument("--no-decompile", action="store_true", help="only extract the .class files")
    a = ap.parse_args()

    jar = a.jar or find_jar()
    if not os.path.isfile(jar):
        sys.exit("jar not found: " + jar)
    z = zipfile.ZipFile(jar)
    names = z.namelist()
    if not any(n.startswith(PROBE) and n.endswith("Model.class") for n in names):
        sys.exit("This jar looks obfuscated (no readable %s*Model classes).\n"
                 "Use a version >= 26.1 (Mojang ships unobfuscated jars from there), or remap it first." % PROBE)

    out = os.path.abspath(a.out)
    cls = os.path.join(out, "_classes")
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(cls)
    picked = [n for n in names if n.endswith(".class") and n.startswith(WANT)]
    for n in picked:
        z.extract(n, cls)
    print("extracted %d classes" % len(picked))
    if a.no_decompile:
        return

    java = find_java(a.java)
    dec = a.decompiler
    if not dec:
        dec = os.path.join(tempfile.gettempdir(), "vineflower.jar")
        if not os.path.isfile(dec):
            download(VINEFLOWER_URL, dec)
    src = os.path.join(out, "src")
    os.makedirs(src)
    print("decompiling (a few minutes)...")
    r = subprocess.run([java, "-jar", dec, "-dgs=1", "-asc=1", cls, src])
    if r.returncode != 0:
        sys.exit("decompiler failed (exit %d)" % r.returncode)
    shutil.rmtree(cls, ignore_errors=True)

    zp = out + ".zip"
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as zf:
        for d, _, fs in os.walk(src):
            for f in fs:
                p = os.path.join(d, f)
                zf.write(p, os.path.relpath(p, src))
    print("done ->", zp, "(%.1f MB)" % (os.path.getsize(zp) / 1e6))
    print("Attach that zip in the chat.")


if __name__ == "__main__":
    main()
