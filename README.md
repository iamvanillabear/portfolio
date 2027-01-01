# Nicole Benfell · Portfolio

A static personal portfolio for [nicolebenfell.com](https://nicolebenfell.com).
It uses HTML, CSS and JavaScript without third-party runtime dependencies.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000. The site works without a build step.

## Verify

```sh
python3 -m unittest discover -s tests
node --check assets/js/main.js
node --check assets/js/playground.js
git diff --check
```

Also check the project examples, trace explorer, motion toggle and keyboard
navigation at narrow and wide viewport widths.

## Privacy and demos

The project and observability examples are synthetic browser-local demonstrations,
not employer systems or live product functionality. The site has no analytics,
external runtime assets, form submission or API calls. The content deliberately
omits employer names and private project links. The profile image has had its
EXIF metadata removed.

The redesign does not change the custom domain or GitHub Pages setup. Previous
versions of this repository remain in Git history.

## Credits

The AI Workflow project page uses the unmodified white GitHub logo from the
[official brand toolkit](https://brand.github.com/foundations/logo) solely to
identify its integration with GitHub.

The previous version used the [DevFolio template by BootstrapMade](https://bootstrapmade.com/devfolio-bootstrap-portfolio-html-template/)
([license](https://bootstrapmade.com/license/)). This redesign replaces the
template and removes its unused vendor dependencies. The existing profile
photograph and anonymised recommendation excerpts are retained from the previous portfolio.
