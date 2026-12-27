# 0014. Weekly reels played from Vercel Blob

Status: accepted 2026-12-27.

## Context
Each devotional has a short reel (vertical video with music and words on screen). The reels should play on the site, before and independently of Instagram. A reel is a few megabytes and a new one arrives every week.

## Decision
- Reels are files in a **public Vercel Blob store**, not in the repository. The devotional names its file in `reelVideo:`.
- A plain `<video>` element: tap to play, `preload="none"`, no autoplay and no script.
- CSP gains `media-src 'self' https://*.public.blob.vercel-storage.com`. Nothing else changes.
- Vercel already hosts the site, so no new company receives visitor data; the privacy policy says Vercel also holds our reels.
- Files are compressed to 720 x 1280 before upload.

## Alternatives rejected
- **In the repository:** about 270 MB a year would stay in a public repository's history.
- **Embedding Instagram's player:** adds a third party, cookies and scripts, and needs the reel posted first.

## Consequences
- The Hobby plan includes 1 GB of storage and 10 GB of transfer a month (checked 2026-12-27); past that, Vercel stops serving the files.
- The CSP entry allows any Vercel public Blob store for media. Narrow it to our store's host if that is ever a concern.
