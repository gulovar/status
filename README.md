# Gulovar Status

[Current status](https://status.gulovar.com/) · [Incident history](https://status.gulovar.com/history/) · [RSS feed](https://status.gulovar.com/feed.xml)

Gulovar publishes incident reports here. The page calculates status and uptime from those reports. It does not probe the endpoints or require credentials.

## Report an incident

Edit [content/incidents.yaml](content/incidents.yaml). Replace the empty list with entries like this one. Use UTC and a unique, permanent ID for each report.

```yaml
incidents:
  - id: 2026-12-30-website
    title: Model pages are loading slowly
    start: 2026-12-30T12:15:00Z
    impact: minor
    affected: [website]
    updates:
      - at: 2026-12-30T12:18:00Z
        status: investigating
        body: We are investigating slow page loads in the model library.
```

Add an update whenever the situation changes. The latest timestamp determines the current stage. Use `investigating`, `identified`, `monitoring` or `resolved`. The time of the resolved update closes the incident unless an explicit `end` records an earlier recovery.

```yaml
      - at: 2026-12-30T12:32:00Z
        status: resolved
        body: Model pages are loading normally again.
```

The service and headline show the highest impact of any open incident. Use `minor` for degraded performance, `major` for a partial outage and `critical` for a major outage. The home page includes every open incident and the last 14 UTC days of resolved incidents. The archive keeps all reports.

## Manage services

[content/components.yaml](content/components.yaml) defines each endpoint. Entries with the same name share a row group. Use these IDs in `affected`.

| ID | Endpoint |
| --- | --- |
| website | https://gulovar.com |
| api-v1 | https://api.gulovar.com/v1 |
| api-v1beta | https://api.gulovar.com/v1beta |
| wallet-v1 | https://wallet.gulovar.com/v1 |
| wallet-v1beta | https://wallet.gulovar.com/v1beta |

Set `since` to the first UTC reporting date in YYYY-MM-DD format. Leave it `null` until reporting begins. Untracked days are excluded from uptime. Each tracked day counts once, at its worst reported impact. Uptime is the percentage of tracked days without a reported incident. The chart rolls forward at midnight UTC in the browser.

## Develop and publish

Use Node.js 24 and npm. Run `npm ci --ignore-scripts` and `npm run dev` for a local preview. Run `npm run build` after edits and refresh the browser.

To preview an active API incident and two resolved incidents, run `npm run demo` and open [the local demo](http://127.0.0.1:4174/). It rebuilds when you edit the source or artwork. Refresh the browser to see changes. The demo uses a temporary directory, separate from the published site.

```sh
npx playwright install chromium --only-shell
npm run check
npm run build
npm test
```

[GitHub Actions](.github/workflows/pages.yml) validates pull requests and publishes the contents of `dist/` to GitHub Pages from `main`. Incident examples in tests are generated in a temporary directory. The production build uses only the YAML in `content/`.

Artwork and logos belong to Gulovar. The site uses [Inter](public/fonts/inter-LICENSE.txt) and [Lucide](public/icons-LICENSE.txt).
