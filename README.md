# Alternative Reality

Site local Astro cu designul exportat din Webflow. Foile de stil și resursele vizuale sunt în `public/webflow/`.

## Rulare

În terminalul din Zed, rulează `npm run dev` și deschide adresa afișată. La instalarea pe un alt calculator, rulează mai întâi `npm ci`. Pentru verificarea tipurilor folosește `npm run check`. Comanda `npm run build` generează site-ul static în `dist/`.

## Conținut

Articolele publicate sunt în `src/content/posts/`, cu textul formatat din CMS, metadate și imagini locale în `public/cms/`. Numele fișierului determină URL-ul articolului. Categoriile și descrierile lor sunt în `src/categories.json`.

Exportul Webflow și cele trei CSV-uri din rădăcina proiectului sunt sursele originale. Ciornele și articolul arhivat se găsesc în CSV-uri. Numele de autor afișate provin din previzualizarea Webflow, deoarece fișierele furnizate nu includ o colecție de autori.

Căutarea locală filtrează articolele publicate după titlu, rezumat, autor și categorie. Pentru newsletter, contact sau magazin este necesară o integrare separată.
# writeology

## Narațiuni ElevenLabs

În fișierul local `.env`, completează `ELEVENLABS_API_KEY` (acces Text to Speech) și `ELEVENLABS_VOICE_ID`. Fișierul este exclus din Git.

- Pentru un Reel, scrie textul în `scripts/narration/<slug>-<limbă>.txt`. Verifică-l cu `npm run narrate -- reel multipotentiality ro`.
- Pentru un articol, rulează întâi `npm run build`, apoi verifică textul extras cu `npm run narrate -- article multipotentiality en`.
- Adaugă `--generate` la sfârșitul comenzii de previzualizare pentru a trimite textul către ElevenLabs și a consuma credite. Exemplu pentru Facebook în engleză: `npm run narrate -- reel multipotentiality en --generate`.

Fișierele MP3 sunt salvate în `narrations/`, în afara site-ului public. Scriptul refuză suprascrierea. Pentru publicarea unei narațiuni de articol, copiază fișierul verificat în `public/audio/` și setează câmpul `audio` din articolul în limba respectivă.
