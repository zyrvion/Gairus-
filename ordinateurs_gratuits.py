"""
ordinateurs_gratuits.py - ordinateurs d'execution gratuits pour Gairus
Cascade automatique, sans cle, sans carte bancaire.
1) Judge0 CE public (ce.judge0.com)  - 15 langages, ~5 s de calcul
2) Wandbox (wandbox.org)             - secours si Judge0 tombe
Piston emkc est refuse depuis fevrier 2026, OneCompiler exige une cle : non integres.
"""
import json
import urllib.request

JUDGE0 = "https://ce.judge0.com"
WANDBOX = "https://wandbox.org/api/compile.json"

LANGAGES = {
    "python": 71, "javascript": 63, "typescript": 74, "bash": 46,
    "php": 68, "ruby": 72, "go": 60, "java": 62, "c": 50, "cpp": 54,
    "csharp": 51, "rust": 73, "sql": 82, "kotlin": 78, "swift": 83,
}

WANDBOX_MAP = {
    "python": "cpython-3.13.18", "ruby": "ruby-3.3.0", "php": "php-8.3.10",
    "cpp": "gcc-head", "c": "gcc-head-c", "go": "go-1.23.2",
}

def _post(url, payload, timeout=30):
    req = urllib.request.Request(
        url, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Accept": "application/json",
                 "User-Agent": "Mozilla/5.0 (compatible; Gairus/1.0)"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())

def _judge0(code, lang):
    lid = LANGAGES.get(lang)
    if not lid:
        return None
    try:
        d = _post(JUDGE0 + "/submissions?base64_encoded=false&wait=true",
                  {"source_code": code, "language_id": lid})
        return {"moteur": "judge0", "sortie": d.get("stdout") or "",
                "erreur": d.get("stderr") or d.get("compile_output") or "",
                "code": (d.get("status") or {}).get("id")}
    except Exception:
        return None

def _wandbox(code, lang):
    comp = WANDBOX_MAP.get(lang)
    if not comp:
        return None
    try:
        d = _post(WANDBOX, {"code": code, "compiler": comp})
        return {"moteur": "wandbox", "sortie": d.get("program_output") or "",
                "erreur": d.get("program_error") or d.get("compiler_error") or "",
                "code": 0 if d.get("status") == "0" else 1}
    except Exception:
        return None

def executer(code, langage="python"):
    """Lance du vrai code sur le premier ordinateur gratuit disponible."""
    lang = (langage or "python").lower().strip()
    for moteur in (_judge0, _wandbox):
        r = moteur(code, lang)
        if r is not None:
            return r
    return {"moteur": None, "sortie": "", "code": -1,
            "erreur": "Aucun ordinateur gratuit n'a repondu."}

def etat():
    """Verifie quels ordinateurs repondent maintenant."""
    resultat = {}
    for nom, appel in (("judge0", lambda: _judge0("print(1+1)", "python")),
                       ("wandbox", lambda: _wandbox("print(1+1)", "python"))):
        r = appel()
        resultat[nom] = "vivant" if (r and r["sortie"].strip() == "2") else "muet"
    return resultat
