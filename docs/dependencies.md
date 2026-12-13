# Dependency inventory

The portfolio maintainer owns updates. Review the upstream changelog and advisories, preserve license notices, and run the Node build and browser checks before changing a pinned version or vendored file.

| Component | Version or revision | Provenance and use |
|---|---|---|
| GSAP, Flip and SplitText | 3.15.0 | [GreenSock source release](https://github.com/greensock/GSAP/commit/13e2b79). Browser files in `public/js/vendor` retain their upstream notices. The home page loads them locally. |
| Proofread | Local source snapshot, upstream commit unrecorded | [Codrops TextCharacterAnimations](https://github.com/codrops/TextCharacterAnimations). The home page uses the original English implementation and a repository-maintained Arabic adaptation. Keep the included MIT notice and verify both scripts when updating. |
| Playwright for Python | 1.64.1 | [PyPI](https://pypi.org/project/playwright/1.64.1/). Used by CI tests only. Run its browser installer when updating the pin. |
| Wrangler CLI | 4.169.1 | [Cloudflare Workers SDK](https://github.com/cloudflare/workers-sdk). Staging deployment tooling already referenced by the workflow. |
| GitHub Actions | checkout 4.2.2, setup-node 4.4.0, setup-python 5.6.0 | The staging workflow pins complete commit IDs. The IDs were verified against the upstream release tags using `git ls-remote`. |

The December 13, 2026 [OSV query](https://google.github.io/osv.dev/api/) returned no matching advisories for GSAP 3.15.0, Wrangler 4.169.1 and Playwright for Python 1.64.1. It covered those exact packages and versions. Proofread has no pinned upstream commit to query.
