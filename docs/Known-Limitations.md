# Known limitations

## Installation

- Overlaying a new ZIP onto an old `www/` can leave hashed files from previous builds.
- Official ASF updates can overwrite a custom `www/`.
- There is no automatic updater in this UI yet. Reinstall from GitHub Releases when a new version is published.

## ASFBotSocial

Bot Social screens need a compatible plugin. Missing or outdated DLLs disable those screens or fall back to Steam pages.

## Steam sign-in

See the full matrix in [Steam sign-in wizard](Steam-Sign-In.md). In short:

- QR login needs a non-headless ASF.
- A `Y/N` question already open in the ASF console must be answered there.
- Cryptkey is not handled by the wizard.
- A complete valid sign-in until “Connected” was not tested end to end with a real approved account in the recorded test round.

## Own reviews

Reviews written by the bot account need ASFBotSocial capabilities `reviews.own.read`, `reviews.own.edit`, and `reviews.own.publish`. Deleting a review is not available in the UI; use *Manage on Steam*.

A recorded test round against ASF 6.3.10.3 covered listing, search, pagination, the editor, a failed save, and a real text edit that was later restored. It did **not** cover publishing a new review on Steam, changing the recommendation of an existing review, or fallback screens with a DLL that lacks the write capabilities.

## Production CSS

If a published bundle is missing expected padding or other first-rule styles, the distribution may contain a BOM-prefixed selector. Current builds reject that condition in `scripts/check-dist.js`. Reinstall from a release that passes that check.
