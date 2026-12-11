# Alternative Reality

Site local Astro cu designul exportat din Webflow. Foile de stil și resursele vizuale sunt în `public/webflow/`.

## Rulare

În terminalul din Zed, rulează `npm run dev` și deschide adresa afișată. La instalarea pe un alt calculator, rulează mai întâi `npm ci`. Pentru verificarea tipurilor folosește `npm run check`. Comanda `npm run build` generează site-ul static în `dist/`.

## Conținut

Articolele publicate sunt în `src/content/posts/`, cu textul formatat din CMS, metadate și imagini locale în `public/cms/`. Numele fișierului determină URL-ul articolului. Categoriile și descrierile lor sunt în `src/categories.json`.

Exportul Webflow și cele trei CSV-uri din rădăcina proiectului sunt sursele originale. Ciornele și articolul arhivat se găsesc în CSV-uri. Numele de autor afișate provin din previzualizarea Webflow, deoarece fișierele furnizate nu includ o colecție de autori.

Căutarea locală filtrează articolele publicate după titlu, rezumat, autor și categorie. Pentru newsletter, contact sau magazin este necesară o integrare separată.
# writeology
