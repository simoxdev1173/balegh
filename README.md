# Balegh

With Python 3 and Node.js 20+ installed, run `python server.py` and open
http://127.0.0.1:5187. The first launch installs locked npm dependencies and
builds the profile and scroll area components. Shared data lives in SQLite.

For static hosting, run `npm ci && npm run build` before publishing. Include
`community.js` alongside `index.html`, `app.js`, `strings.js`, `style.css` and
the WebP assets. Static mode saves contributions in each browser.

The national map is an original Web Mercator rendering of Natural Earth's
public-domain 1:10m coastline, country outlines, geographic regions and roads,
with 1:50m shaded relief. Leaflet loads OpenStreetMap tiles for street detail.
