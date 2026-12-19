# Jungle Climb — Emerald → Grandmaster

Dashboard do trackowania rocznego progresu w League of Legends (Jungle · Rengar / Nidalee) w metodologii Deliberate Practice.

## Uruchomienie

```bash
npm install
npm run dev      # serwer deweloperski
npm run build    # build statyczny do dist/
npm run preview  # podgląd buildu
```

## Funkcje
- Ranga + LP (edytowalne, aktualizowane automatycznie po zalogowaniu gry) i pasek postępu do GM
- Roadmapa 3 faz (M1–3 Fundamenty, M4–7 Snowball, M8–12 Zero dead time) z KPI fazy
- Przypięty baner „Mikro-cel tygodnia” (edycja jednym kliknięciem)
- 3-Block Session Manager + Tilt Guard (2 porażki z rzędu lub stan `Zmęczony`/`Tilt`)
- Szybki logger po grze (drawer, `Ctrl+Enter` zapis, `Esc` zamknij)
- Dashboard: progresja LP, KPI (WR, WR Rengar/Nidalee, mikro-cel, 1. clear), Top Mistakes
- Historia gier z filtrami i podglądem/edycją notatek VOD
- Weekly Review (15/20 gier) + 45-min Study Session z timerem
- Persystencja: `localStorage`, opcjonalny Cloud Sync przez prywatny GitHub Gist (`lol-tracker-data.json`, auto-push po 1,5 s + pull przy starcie), Export/Import JSON, Export CSV

## Deploy (GitHub Pages)
`vite.config.ts` ma `base: './'`, więc build działa z dowolnej ścieżki. Workflow `.github/workflows/deploy.yml` buduje i publikuje `dist/` po pushu na `main` (Settings → Pages → Source: GitHub Actions).
