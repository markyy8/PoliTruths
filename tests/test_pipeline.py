"""Offline tests for extraction and status rules (no network)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.classify import classify  # noqa: E402
from pipeline.extract import build_promises, find_deadline, pledges_from_feeds  # noqa: E402
from pipeline.match import evaluate  # noqa: E402
from pipeline.sources.boe import kind_of, subject_of  # noqa: E402
from pipeline.sources.moncloa import parse_referencia  # noqa: E402

REF_HTML = """
<h3>Vivienda y Agenda Urbana</h3><div><ul>
<li>ANTEPROYECTO DE LEY <a href="#x">por el derecho a la vivienda asequible.</a></li>
<li>ACUERDO por el que se toma razón de una obra.</li></ul></div>
<li><a href="/menu">Inicio</a></li>
"""


def feed_item(title, text="", date="2024-03-05", body=""):
    return {"guid": title, "title": title, "link": "https://www.lamoncloa.gob.es/x.aspx", "text": text,
            "body": body, "place": "La Moncloa, Madrid", "date": date, "categories": [],
            "feed": "Presidente: noticias destacadas"}


def boe_item(title, date):
    return {"id": "BOE-A-1", "date": date, "kind": kind_of(title), "title": title,
            "department": "", "url": "https://www.boe.es/x"}


class Tests(unittest.TestCase):
    def test_parse_referencia_keeps_only_agreements(self):
        ref = parse_referencia("https://x/Paginas/2024/20240305-referencia.aspx", REF_HTML)
        self.assertEqual(ref["date"], "2024-03-05")
        self.assertEqual([i["kind"] for i in ref["items"]], ["ANTEPROYECTO DE LEY", "ACUERDO"])
        self.assertEqual(ref["items"][0]["ministry"], "Vivienda y Agenda Urbana")

    def test_boe_subject(self):
        t = "Ley 5/2025, de 2 de abril, por el derecho a la vivienda asequible."
        self.assertEqual(kind_of(t), "Ley")
        self.assertEqual(subject_of(t), "por el derecho a la vivienda asequible")
        self.assertEqual(kind_of("Real Decreto-ley 1/2025, de 7 de enero, de medidas."), "Real Decreto-ley")

    def test_regional_laws_are_not_national_evidence(self):
        from pipeline.sources.boe import is_national
        self.assertFalse(is_national({"department": "COMUNIDAD AUTÓNOMA DE GALICIA"}))
        self.assertFalse(is_national({"department": "COMUNITAT VALENCIANA"}))
        self.assertTrue(is_national({"department": "JEFATURA DEL ESTADO"}))

    def test_classify(self):
        self.assertIn("social", classify("Ley de vivienda asequible"))
        self.assertIn("legislativo", classify("Ley de vivienda asequible"))
        self.assertEqual(classify("Subida del IRPF y del IVA")[0], "economia")

    def test_deadline(self):
        self.assertEqual(find_deadline("lo aprobaremos antes de 2026", "2024-05-01"), "2026-12-31")
        self.assertEqual(find_deadline("este año lo haremos", "2024-05-01"), "2024-12-31")
        self.assertIsNone(find_deadline("lo haremos", "2024-05-01"))

    def test_pledge_detection(self):
        items = {
            "a": feed_item("El Gobierno aprobará una ley de familias"),
            "b": feed_item("El paro registrado baja en marzo"),
            "c": feed_item("Sánchez visita Valencia", body="Hoy hemos hablado. Vamos a construir 20.000 viviendas en los próximos años."),
        }
        titles = [p["title"] for p in pledges_from_feeds(items)]
        self.assertIn("El Gobierno aprobará una ley de familias", titles)
        self.assertIn("Vamos a construir 20.000 viviendas en los próximos años", titles)
        self.assertEqual(len(titles), 2)

    def test_bill_achieved_when_law_published(self):
        refs = {"u": parse_referencia("https://x/Paginas/2024/20240305-referencia.aspx", REF_HTML)}
        promises = build_promises({}, refs, [])
        boe = [boe_item("Ley 5/2025, de 2 de abril, por el derecho a la vivienda asequible.", "2025-04-03")]
        p = evaluate(promises, boe, {}, today="2025-06-01")[0]
        self.assertEqual(p["status"], "achieved")
        self.assertEqual(p["achieved_on"], "2025-04-03")
        self.assertTrue(p["auto"])

    def test_bill_not_achieved_when_government_ends(self):
        refs = {"u": parse_referencia("https://x/Paginas/2021/20210305-referencia.aspx", REF_HTML)}
        promises = build_promises({}, refs, [])
        p = evaluate(promises, [], {}, today="2025-06-01")[0]
        self.assertEqual(p["government"], "sanchez-2")
        self.assertEqual(p["status"], "not_achieved")

    def test_override_wins(self):
        refs = {"u": parse_referencia("https://x/Paginas/2021/20210305-referencia.aspx", REF_HTML)}
        promises = build_promises({}, refs, [])
        ov = {promises[0]["id"]: {"status": "achieved", "status_reason": "Revisado", "reviewed_by": "ana"}}
        p = evaluate(promises, [], ov, today="2025-06-01")[0]
        self.assertEqual(p["status"], "achieved")
        self.assertFalse(p["auto"])

    def test_researched_curated_status_is_kept_but_marked_unreviewed(self):
        cp = {"id": "c1", "title": "Ampliar el permiso a 20 semanas", "made_on": "2023-11-15",
              "government": "sanchez-3", "status": "partial", "needs_review": True,
              "source": {"name": "x", "url": "https://x"},
              "evidence": [{"date": "2025-07-30", "title": "RDL 9/2025", "url": "https://boe", "source": "BOE"}]}
        p = evaluate(build_promises({}, {}, [cp]), [], {"c1": cp}, today="2026-12-01")[0]
        self.assertEqual(p["status"], "partial")
        self.assertTrue(p["auto"])
        self.assertTrue(p["researched"])
        self.assertEqual(len(p["evidence"]), 1)

    def test_projected_government_promises_are_pending(self):
        cp = {"id": "pp1", "title": "Derogar la Ley de Vivienda", "made_on": "2026-11-16",
              "government": "pp-vox", "needs_review": True, "source": {"name": "x", "url": "https://x"}}
        boe = [boe_item("Ley 1/2027, de 2 de febrero, de derogación de la Ley de Vivienda.", "2027-02-03")]
        p = evaluate(build_promises({}, {}, [cp]), boe, {"pp1": cp}, today="2027-03-01")[0]
        self.assertEqual(p["status"], "pending")
        self.assertEqual(p["evidence"], [])
        self.assertTrue(p["researched"])

    def test_dates_never_fall_in_projected_government(self):
        from pipeline.extract import government_for
        self.assertEqual(government_for("2026-11-30"), "sanchez-3")

    def test_curated_without_source_is_rejected(self):
        self.assertEqual(build_promises({}, {}, [{"id": "x", "title": "t", "made_on": "2020-01-01", "source": {}}]), [])

    def test_new_areas_and_clean_punctuation(self):
        self.assertIn("sanidad", classify("Ampliar la plantilla de atención primaria y hospitales"))
        self.assertIn("educacion", classify("Universalizar becas universitarias y escuelas"))
        self.assertIn("seguridad", classify("Reforzar las Fuerzas Armadas y la Guardia Civil"))
        items = {"p": feed_item("Sánchez anuncia", body="Acordamos con los sindicatos , que vamos a subir las pensiones.")}
        titles = [p["title"] for p in pledges_from_feeds(items)]
        self.assertEqual(len(titles), 1)
        self.assertNotIn(" ,", titles[0])

    def test_curated_datasets_integrity(self):
        import json
        root = Path(__file__).resolve().parent.parent
        promises = json.loads((root / "data" / "curated" / "promises.json").read_text(encoding="utf-8"))
        govs = {p["government"] for p in promises}
        for expected in ("aznar-2", "zapatero-1", "zapatero-2", "rajoy-1", "rajoy-2", "sanchez-1", "sanchez-2", "sanchez-3", "pp-vox"):
            self.assertIn(expected, govs)

        hist = json.loads((root / "data" / "curated" / "history.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(hist["elections"]), 10)
        for el in hist["elections"]:
            self.assertEqual(sum(p["seats"] for p in el["parties"]), 350, el["id"])
        years = [c["year"] for c in hist["cpi"]["series"]]
        self.assertEqual(years, sorted(years))
        for jc in hist["judicial_cases"]:
            self.assertTrue(jc.get("status") and jc.get("source_url"))

        chron = json.loads((root / "data" / "curated" / "chronicle.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(chron["dispatches"]), 4)
        for d in chron["dispatches"]:
            self.assertTrue(d.get("title") and d.get("how_we_got_here") and d.get("what_it_means") and d.get("sources"))


if __name__ == "__main__":
    unittest.main()
