# Frozen P43 opponent
The compressed source bundle contains the original `research/bot.cc`, `research/bot.h` and `research/main.cc` from Homeworlds_P43_final_98wins.zip. SHA-256 of decompressed JSON: a8d8733f14ecddc6506998fcd1ed9541446049a76936e73642a483109b4386d0. The native candidate executable SHA-256 was 67f6485bce5bb67d676049c182d8efca7e1f32aa11f23c41a8730fe48885da08.

The browser build uses that source and the matching existing Quux rules files, with the original choose-policy43 command, 2500 ms budget, max depth 8, and original ten weights. It is a WebAssembly port, not the original ELF binary: differences in compiler and hardware can change how far a time-limited search reaches. The archived 98 wins / 2 losses are the native decisive-game benchmark against Quux, not a guaranteed browser win rate (14 repetitions and 2 Quux timeouts excluded). The website uses P43's existing setup policy for interactive setup; the benchmark used varied predefined openings.

Build locally with Emscripten 4.0.10 installed and sourced: `bash scripts/build-p43.sh`. GitHub Actions builds the same source for Pages and runs the smoke test. The worker reconstructs repetition history from the saved session at each turn boundary. No server or local executable is needed for playing the deployed website.

## Difficulty
Level 10 uses the original frozen policy (2500 ms, depth 8, original weights and history). Levels 1–9 use shorter search budgets and shallower maximum depths; levels 1–6 additionally sometimes choose weaker legal complete turns from a bounded sample ranked by the P43 static evaluator. Levels are user-facing settings, not measured Elo equivalents to Quux. Opening selection and full-strength analysis are unchanged.

## Website opening variety
The browser samples uniformly from legal openings tied at the maximum of the frozen P43 setup-policy score (yellow and blue stars of distinct sizes, large green ship; original fortress preference and opponent-size/monopoly adjustments). The native deterministic setup command remains available and unchanged. Equal heuristic ratings do not prove equal win rates. Quux already chooses randomized legal openings using its original setup routine.
