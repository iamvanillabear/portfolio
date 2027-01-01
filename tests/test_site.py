"""Offline checks for the static GitHub Pages portfolio."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Document(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.elements = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))


class PortfolioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.document = Document((ROOT / "index.html").read_text(encoding="utf-8"))
        cls.elements = cls.document.elements

    def test_unique_ids_and_internal_navigation(self):
        ids = [attrs["id"] for _, attrs in self.elements if "id" in attrs]
        self.assertEqual(len(ids), len(set(ids)))
        for tag, attrs in self.elements:
            if tag == "a" and attrs.get("href", "").startswith("#"):
                self.assertIn(attrs["href"][1:], ids)

    def test_legacy_bookmarks_preserved(self):
        ids = {attrs["id"] for _, attrs in self.elements if "id" in attrs}
        self.assertTrue({"summary", "resume", "expertise", "testimonials"}.issubset(ids))

    def test_testimonial_carousel_preserves_six_reviews(self):
        ids = {attrs["id"] for _, attrs in self.elements if "id" in attrs}
        self.assertTrue({"review-track", "review-prev", "review-next", "review-position"}.issubset(ids))
        reviews = [attrs for tag, attrs in self.elements if tag == "article" and
                   "quote-card" in attrs.get("class", "").split()]
        self.assertEqual(len(reviews), 6)

    def test_all_runtime_assets_local_and_present(self):
        for tag, attrs in self.elements:
            if tag in {"img", "script"}:
                path = attrs.get("src")
            elif tag == "link" and attrs.get("rel") != "canonical":
                path = attrs.get("href")
            else:
                continue
            self.assertTrue(path)
            url = urlsplit(path)
            self.assertFalse(url.scheme or url.netloc or path.startswith("/"))
            self.assertTrue((ROOT / url.path).is_file(), path)

    def test_no_inline_script_handlers_or_style(self):
        for tag, attrs in self.elements:
            self.assertFalse(any(k.startswith("on") for k in attrs), tag)
            self.assertNotIn("style", attrs)
            if tag == "script":
                self.assertIn("src", attrs)

    def test_content_security_policy(self):
        policies = [
            attrs["content"] for tag, attrs in self.elements
            if tag == "meta" and attrs.get("http-equiv", "").lower()
            == "content-security-policy"
        ]
        self.assertEqual(len(policies), 1)
        self.assertIn("connect-src 'none'", policies[0])
        self.assertIn("script-src 'self'", policies[0])
        self.assertNotIn("'unsafe-inline'", policies[0])

    def test_demo_controls(self):
        for attr, expected in (
            ("data-kai", {"clear", "blur"}),
            ("data-card", {"front", "tilt"}),
            ("data-scenario", {"healthy", "slow", "error"}),
            ("data-span", {"0", "1", "2", "3"}),
        ):
            found = {attrs[attr] for tag, attrs in self.elements if tag == "button" and attr in attrs}
            self.assertEqual(found, expected)

    def test_ai_workflow_project_page(self):
        path = ROOT / "projects" / "ai-workflow" / "index.html"
        elements = Document(path.read_text(encoding="utf-8")).elements
        links = {attrs.get("href") for tag, attrs in self.elements if tag == "a"}
        self.assertIn("projects/ai-workflow/", links)
        ids = [attrs["id"] for _, attrs in elements if "id" in attrs]
        self.assertEqual(len(ids), len(set(ids)))
        for tag, attrs in elements:
            self.assertFalse(any(k.startswith("on") for k in attrs))
            self.assertNotIn("style", attrs)
            self.assertNotIn(tag, {"script", "iframe", "form"})
            if tag == "link" and attrs.get("rel") != "canonical":
                url = urlsplit(attrs["href"])
                self.assertFalse(url.scheme or url.netloc)
                self.assertTrue((path.parent / url.path).is_file())
        self.assertIn(("link", {"rel": "canonical", "href":
            "https://nicolebenfell.com/projects/ai-workflow/"}), elements)
        project_styles = [attrs["href"] for tag, attrs in elements
                          if tag == "link" and attrs.get("rel") == "stylesheet"]
        self.assertIn("project-v2.css", project_styles)
        for tag, attrs in elements:
            if tag == "img":
                url = urlsplit(attrs["src"])
                self.assertFalse(url.scheme or url.netloc)
                self.assertTrue((path.parent / url.path).is_file())
                self.assertIn("alt", attrs)
        self.assertIn("integration", ids)
        self.assertIn(("a", {"class": "button primary", "href": "#integration"}), elements)
        policies = [attrs["content"] for tag, attrs in elements
                    if tag == "meta" and attrs.get("http-equiv", "").lower()
                    == "content-security-policy"]
        self.assertEqual(len(policies), 1)
        self.assertIn("default-src 'none'", policies[0])
        self.assertNotIn("'unsafe-inline'", policies[0])

    def test_verified_recognition_links(self):
        ids = {attrs["id"] for _, attrs in self.elements if "id" in attrs}
        self.assertTrue({"recognition", "certifications", "credential-track",
                         "credential-controls", "credential-position",
                         "credential-prev", "credential-next"}.issubset(ids))
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        membership = html.split('<section id="recognition"', 1)[1].split("</section>", 1)[0]
        certificates = html.split('<section id="certifications"', 1)[1].split("</section>", 1)[0]
        self.assertIn("GitHub Developer Program Member", membership)
        self.assertIn("https://github.com/iamvanillabear", membership)
        self.assertIn("Python Software Foundation", membership)
        self.assertIn("Basic member supporting Python", membership)
        self.assertIn("https://www.python.org/psf/membership/", membership)
        memberships = [attrs for tag, attrs in Document(membership).elements
                       if tag == "article" and "membership-card" in attrs.get("class", "").split()]
        self.assertEqual(len(memberships), 2)
        self.assertIn("assets/css/recognition-v4.css", html)
        self.assertNotIn("Pull Shark", membership)
        self.assertIn("https://www.hackerrank.com/certificates/bbe26f2d277e", certificates)
        self.assertIn("https://academy.claude.com/verify/7a02d2280d3ed0827a731a4ccd6f5325", certificates)
        self.assertIn("Skills certification", certificates)
        cards = [attrs for tag, attrs in self.elements if tag == "article" and
                 "credential-card" in attrs.get("class", "").split()]
        self.assertEqual(len(cards), 6)
        dates = [attrs["datetime"] for tag, attrs in Document(certificates).elements
                 if tag == "time"]
        self.assertEqual(dates, ["2027-01", "2026-11", "2025-08", "2020-03", "2016-12", "2014-11"])
        controls = {attrs.get("id"): attrs for tag, attrs in self.elements if tag == "button"}
        for name in ("credential-prev", "credential-next"):
            self.assertEqual(controls[name]["aria-controls"], "credential-track")
            self.assertIn("aria-label", controls[name])
        self.assertIn('assets/js/recognition-v1.js', html)

    def test_pages_domain(self):
        self.assertEqual((ROOT / "CNAME").read_text().strip(), "nicolebenfell.com")
        self.assertTrue((ROOT / ".nojekyll").is_file())


if __name__ == "__main__":
    unittest.main()
