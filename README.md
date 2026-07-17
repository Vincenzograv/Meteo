# src/README.md

# Weather App Angular

Applicazione meteo Angular con:
- recupero dati da Open-Meteo
- gestione errori API e rete
- supporto a più città
- caching locale con TTL
- test unitari del service

## Avvio

1. Installa le dipendenze:
   npm install

2. Avvia il progetto:
   ng serve

3. Esegui i test:
   ng test

## Scelte tecniche

- API: Open-Meteo
- HTTP client: Angular HttpClient
- Test: HttpTestingController
- Funzionalità avanzata: multi-città + cache locale

## Sicurezza ed etica

- Non salvare segreti o API key nel frontend.
- Validare gli input lato client e lato server.
- Non fidarsi mai dei dati esterni senza controlli.
- Verificare la licenza dell’API e i limiti d’uso prima della pubblicazione.
- Dichiarare quando parte del codice è stato generato con AI e rivederlo manualmente.
- Usare il codice generato come supporto, non come sostituto della revisione tecnica.