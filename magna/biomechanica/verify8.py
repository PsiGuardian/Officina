"""Campagne VIII sur une copie locale complète, avec Playwright et Chromium.

QUICK=1 limite la campagne à HUM-001 contre HUM-008. OUTPUT désigne le CSV
(par défaut dans le dossier temporaire). CHROMIUM peut désigner un exécutable.
Les défauts de qualité sont comptabilisés, les erreurs de contrat sont fatales.
"""
import csv
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Thread

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
# Une seule évaluation par duel. Seul le remplacement des GLB déclenche un rendu.
DUEL = r"""async ([left, right]) => {
  const el = id => document.getElementById(id)
  let where = left + ' × ' + right
  const check = (ok, message) => { if (!ok) throw Error(where + ' · ' + message) }
  const set = (id, value) => {
    el(id).value = value
    check(el(id).value === value, '#' + id + ' refuse ' + value)
  }
  const options = id => [...el(id).options].map(o => o.value)
  await lab.ready
  check(el('version').value === '8', 'version VIII inactive')
  const {profiles} = await import(new URL('./profils.mjs', location.href).href)
  const ids = profiles.map(p => p.id)
  check(ids.length === 18 && new Set(ids).size === 18, 'catalogue incomplet')
  for (const id of ['styleA', 'styleB']) {
    const values = options(id)
    check(values.length === 18 && ids.every(v => values.includes(v)), '#' + id + ' incomplet')
  }
  check(['chain','single'].every(v => options('series').includes(v)), 'modes de série incomplets')
  set('left', left)
  set('right', right)
  set('lod', '2')
  el('lod').dispatchEvent(new Event('change'))
  const start = performance.now()
  while (el('msg').textContent.startsWith('Chargement')) {
    check(performance.now() - start < 60000, 'chargement trop long')
    await new Promise(resolve => setTimeout(resolve, 25))
  }
  check(el('pair').textContent === where + ' · LOD 2', el('msg').textContent)
  for (const [i, id] of [left, right].entries()) {
    const model = lab.actors[i].skin
    check(model?.id === id && model.lod === 2 && model.bones.length === 163, 'GLB incorrect ' + id)
  }

  const finite = Number.isFinite
  const point = p => finite(p?.x) && finite(p.y) && finite(p.z)
  const ratio = v => finite(v) && v >= 0 && v <= 1
  const opposite = s => s === 'l' ? 'r' : 'l'
  const rows = []
  for (const {id, chain} of profiles) for (const lead of ['l','r']) {
    const other = opposite(lead)
    const key = [left, right, id, lead].join(' / ')
    where = key
    set('styleA', id)
    set('styleB', id)
    set('leadA', lead)
    set('leadB', other)
    set('series', 'chain')
    set('gap', '160')
    el('duo').checked = true
    lab.reset8()
    const max = parseInt(el('t').max, 10)
    check(max === 32 * chain.length, 'durée incohérente ' + max)
    const row = {
      a: left, b: right, lod: 2, profil_a: id, profil_b: id, avant_a: lead, avant_b: other,
      serie: 'chain', distance_cm: 160, poses: 0, ok: 0, anomalies: 0, premier_defaut: '',
      extensions: 0, poses_feinte: 0, progression_max: 0, impact_max: 0,
      derive_max_mm: 0, residu_max_mm: 0, chevauchement_max_mm: 0,
      marge_min_mm: null, sans_marge: 0, motifs: ''
    }
    const issues = new Map()
    for (let t = 0; t <= max; t++) {
      where = key + ' · t=' + t
      const {a,b,h,detail} = lab.replay(t)
      for (const pose of [a,b]) {
        check(pose.pts.length > 0 && pose.pts.every(point) && point(pose.C) &&
          pose.stats.every(finite) && pose.seg.every(s => point(s[0]) && point(s[1]) && finite(s[2])),
          'pose non finie')
      }
      check(h.every(c => finite(c[2]) && point(c[3])), 'contact non fini')
      const r = detail.reference, q = detail.quality
      const step = chain[Math.min(Math.floor(t / 32), chain.length - 1)]
      check(r?.code === step.code && r.lead === lead &&
        r.side === (step.side === 'lead' ? lead : other) && r.feint === step.feint &&
        ratio(r.progress) && ratio(r.hit) && typeof r.phase === 'string' && r.phase.trim() &&
        Array.isArray(r.planted) && r.planted.length > 0 &&
        r.planted.every(s => s === 'l' || s === 'r'), 'référence invalide ' + JSON.stringify(r))
      if (r.feint) {
        row.poses_feinte++
        check(r.hit === 0 && (detail.recoil ?? 0) === 0, 'réaction à une feinte')
      }
      if (r.phase === 'Extension' && !r.feint && r.progress > 0) row.extensions++
      check(typeof q?.ok === 'boolean' && Array.isArray(q.issues) &&
        q.ok === (q.issues.length === 0) && [q.drift,q.residual,q.overlap].every(finite) &&
        (q.margin === null || finite(q.margin)), 'bilan de qualité invalide')
      row.poses++
      if (q.ok) row.ok++
      else {
        if (!row.anomalies++) row.premier_defaut = t
        for (const label of q.issues) issues.set(label, (issues.get(label) || 0) + 1)
      }
      row.progression_max = Math.max(row.progression_max, r.progress)
      row.impact_max = Math.max(row.impact_max, r.hit)
      row.derive_max_mm = Math.max(row.derive_max_mm, 1000*q.drift)
      row.residu_max_mm = Math.max(row.residu_max_mm, 1000*q.residual)
      row.chevauchement_max_mm = Math.max(row.chevauchement_max_mm, 1000*q.overlap)
      if (q.margin === null) row.sans_marge++
      else row.marge_min_mm = Math.min(row.marge_min_mm ?? Infinity, 1000*q.margin)
    }
    check(row.extensions > 0, 'aucune extension')
    row.motifs = [...issues].map(([label,n]) => label + ' (' + n + ')').join(' | ')
    rows.push(row)
  }
  check(rows.length === 36 && rows.some(r => r.poses_feinte), 'couverture insuffisante')
  return rows
}"""


class LocalHandler(SimpleHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        if isinstance(code, int) and code >= 400:
            super().log_request(code, size)


def campaign(url, output):
    rows = []
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        # Contexte éphémère, sans profil utilisateur ni écriture de session.
        page = browser.new_page(viewport={"width": 1100, "height": 750})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text[:240]) if m.type == "error" else None)
        page.goto(url)
        page.wait_for_function("() => !!window.lab?.ready")
        writer = None
        for i in range(1, 2 if os.getenv("QUICK") == "1" else 9):
            pair = [f"HUM-{i:03d}", f"HUM-{9-i:03d}"]
            batch = page.evaluate(DUEL, pair)
            if not writer:
                writer = csv.DictWriter(output, fieldnames=batch[0].keys())
                writer.writeheader()
            writer.writerows(batch)
            output.flush()
            rows.extend(batch)
            print(" × ".join(pair), len(batch), "combinaisons,",
                  sum(r["ok"] for r in batch), "/", sum(r["poses"] for r in batch),
                  "poses OK", flush=True)
            if errors:
                raise RuntimeError("\n".join(errors))
        browser.close()
    print("VIII ·", len(rows), "combinaisons,", sum(r["poses"] for r in rows),
          "poses,", sum(r["ok"] for r in rows), "OK,",
          sum(r["anomalies"] for r in rows), "poses à examiner")
    for field in ("derive_max_mm", "residu_max_mm", "chevauchement_max_mm"):
        print(field, round(max(r[field] for r in rows), 4))
    margins = [r["marge_min_mm"] for r in rows if r["marge_min_mm"] is not None]
    print("marge_min_mm", round(min(margins), 4) if margins else "indisponible")


def main():
    handler = partial(LocalHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            path = os.getenv("OUTPUT")
            with (open(path, "w", encoding="utf-8", newline="") if path else
                  NamedTemporaryFile("w", prefix="verify8-", suffix=".csv", delete=False,
                                     encoding="utf-8", newline="")) as output:
                print("CSV", output.name, flush=True)
                campaign(f"http://127.0.0.1:{server.server_port}/magna/biomechanica/?version=8", output)
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
