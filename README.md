# jjotaum
The source code for my personal portfolio website.

The Apps section uses Apple's public iTunes Lookup API to load the published app catalog for the developer associated with `developerSeedId`. This discovers published App Store apps without App Store Connect credentials; unpublished drafts and apps unavailable in the storefront are not included. `docs/apps/apps.json` acts as a metadata cache fallback; artwork is loaded from Apple when available and replaced with an initial placeholder otherwise.
