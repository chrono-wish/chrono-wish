# Chrono Wish

A fan-made counter showing how many people want Chrono Trigger to return: a direct sequel, a remake, a remaster or a new game in the same universe.

**Live at [chronowish.com](https://chronowish.com)**, in Spanish, English and Japanese.

This repository is here so anyone can check how votes are counted and what is stored.

## How votes are counted

- One Google account, one vote. The site only asks for the account's identifier, never a name or email ([`src/google.js`](src/google.js)).
- That identifier becomes an irreversible code whose only use is to avoid counting the same account twice ([`src/crypto.js`](src/crypto.js)). It is not stored next to what the person chose.
- A bot check is verified on the server before a vote is accepted, and each check is good for one attempt only ([`src/antibot.js`](src/antibot.js)).
- Everything that is stored fits in seven tables, with no personal data ([`migrations/`](migrations/)).
- Rejected attempts and votes set aside as suspicious are counted and shown on the site.

**Known limits:** the site counts accounts, not people, so someone with several Google accounts could vote more than once. And this code shows how votes are counted, but it cannot prove on its own which version is deployed.

## Comments and changes

Comments and ideas are welcome in [Discussions](https://github.com/chrono-wish/chrono-wish/discussions). Pull requests are closed: this repository is published for transparency, and only its maintainer changes it. You are free to copy the code and make your own version.

Each published update appears here as a single commit.

## Run it on your computer

You need Node.js 22 or newer.

```
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

`.dev.vars` explains what to put in each value. The site runs at `http://localhost:8787`. Instead of Google you will see test accounts, which live in `dev/` and are not part of the published site.

`npm test` tries to cheat in several ways against the code that gets published.

| Folder | What it holds |
| --- | --- |
| `site/` | Texts in three languages, page, styles and interactive parts |
| `src/` | What receives and counts the votes |
| `www/` | Sends `www.chronowish.com` to `chronowish.com` |
| `migrations/` | Database tables |
| `scripts/` | Reviews waves of votes and sets them aside from the count |
| `art/` | Illustrations and the code that draws them |

It is HTML, CSS and JavaScript with no framework, on Cloudflare Workers, D1 and Turnstile.

## Keys and security

There are no keys, passwords or voter data here. `.dev.vars.example` only shows the names of the values you need. If you find a security problem, or something that should not be public, report it privately from the **Security** tab.

## Illustrations

They are original and generated with Python and Pillow:

```
cd art
python eras.py . e4
```

## License

The code and original illustrations are under the [MIT](LICENSE) license: you can use, copy and change them. The fonts (Jersey 15, DotGothic16 and Zen Kaku Gothic New) belong to their authors, under the SIL Open Font License.

Fan site with no connection to Square Enix. Chrono Trigger and Chrono Cross belong to their respective owners; the license gives no rights over those trademarks or the games.
