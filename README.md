# Jared Brooks Personal Website

Static portfolio for GitHub Pages. Serve the repository root so absolute paths resolve correctly. No build or package installation is required.

## Preview and verify

```sh
python3 _tools/check_site.py
python3 -m http.server 8774 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8774/). The checker covers local HTML references and fragments. Check external destinations separately.

## Editing the site

- `css/portfolio.css` provides the shared layout. Navigation is static HTML on each page.
- `index.html` introduces selected work. Preserve the experience, ai-work and research anchors.
- `work_experience/` contains the career narrative and the entity resolution and Risk Score cases. Keep the synthetic example’s initial HTML values in sync with its script.
- `projects/` contains the fictional podcast graph, stellar video and project archive. Test both states of the guest checkbox, the archive and video playback.
- `research/` contains publication summaries and the plot gallery. Each publication supplies the gallery text and the reader’s paper slug, page count, and opening page. The reader loads the original page thumbnails and higher-resolution WebP previews only when opened. Each figure credit links to the corresponding arXiv page. Keep the original myCarousel IDs so old links still open the corresponding paper.
- `personal/` and `contact/` hold the biography and contact options.
- `resume/jared_brooks_resume.pdf` is the linked résumé. Check its contents and any other public PDF copies before release.
