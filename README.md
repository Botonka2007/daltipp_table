# DALTIPP TABLE — 3D Társasjáték & Telefonos Vezérlő

Valós idejű, WebSocket-alapú, telefonról vezérelhető 3D-s zenei társasjáték a meglévő `music/catalog.json` katalógussal és neo-brutalista dizájnnal.

## Fájlok áttekintése
- `server.js` — Node.js HTTP + WebSocket (`ws`) szerver, szobakezelés, spoiler-védelem, játékvezetői kódellenőrzés, QR-kód generátor (`/api/qr`) és spoiler-mentes audio stream (`/api/audio/:room/:roundId`).
- `index.html` — 16:9-re optimalizált TV / Projektor host (3D kártyafordítás, QR-kód, audio lejátszás csak itt, eredményjelző, konfetti és SFX).
- `js/board3d.js` — Three.js 3D társasjáték-tábla (bábuk ugráló animációval, színkódolt mezők, kamera fókusz, offline `/vendor/three/` betöltés).
- `daltipp_remote/index.html` — Önálló, álló mobilra optimalizált telefonos vezérlő.

## Játékvezetői kód
- Mindig az **aznapi hónap és nap `MMDD` formátumban visszafelé** (szerveroldalon ellenőrizve!):
  - pl. `12. 25.` → `5221`
  - pl. `12. 28.` → `8221`
- A játékvezető **egyszerre játékos is** (saját bábuja van és tippelhet), de emellett módosíthatja a beállításokat, elindíthatja a játékot, vezérelheti a TV zenéjét és kidobhat játékosokat (`KICK_PLAYER`).

## Helyi indítás
```powershell
cd d:\programok\daltipp
npm install   # egyszer kell (ws, qrcode, three)
npm start
```
Ezután:
- **TV / Projektor:** `http://localhost/daltipp` (80-as port, gyökérként `/` is működik)
- **Telefonos vezérlő (LAN fallback):** `http://<SAJAT-IP>/daltipp/daltipp_remote`
- **Publikus játék:** `http://botonka.duckdns.org/daltipp`
- **Publikus QR cél:** `http://botonka.duckdns.org/daltipp/daltipp_remote?room=XXXX` (a lobbyban egy kattintással váltható a Publikus és a Helyi LAN QR között!)

Opcionális környezeti változók:
- `PORT` (alapértelmezett: `80`)
- `PUBLIC_REMOTE_URL` (alapértelmezett: `http://botonka.duckdns.org/daltipp/daltipp_remote`)

## Reverse proxy / HTTPS példa (`https://botonka.duckdns.org/daltipp`)
A szerver és a kliensek automatikusan kezelik a `/daltipp` előtagot (`/daltipp/ws`, `/daltipp/daltipp_remote/ws`, `/daltipp/api/...`).

### Nginx példa
```nginx
location /daltipp {
    proxy_pass http://127.0.0.1:80;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

### Caddy példa
```caddy
botonka.duckdns.org {
    handle /daltipp* {
        reverse_proxy 127.0.0.1:80
    }
}
```

> **Megjegyzés:** A `music/catalog.json` közvetlen HTTP letöltése le van tiltva (`403`) a spoiler-védelem miatt; a TV host a helyi hangfájlokat a `/api/audio/:room/:roundId` végponton keresztül kapja meg (HTTP Range támogatással), a telefonok pedig soha nem kapják meg a dal címét, előadóját vagy évszámát tippelés közben.
