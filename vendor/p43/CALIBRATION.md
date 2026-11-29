# P43 position analysis, v2

The graph uses the frozen P43 static position evaluator, including its threat, home-defense, catastrophe-exposure, and resilience terms. It checks whether the player about to move has a legal immediate winning turn. Terminal results are exact; an immediate winning reply gives the threatened side 1%, not a guarantee. Other nonterminal points use logistic(score / 251.29126877073318), rounded and capped at 1–99%. The initial point retains the existing 50/50 convention. Quux's old cache is not reused.

Calibration source: Homeworlds_P43_final_98wins.zip. Fit the positive logistic scale by minimizing game-weighted binary log loss on non-tactical positions from evolution seed 5512 (464 decisive games) and P36/P44 final benchmarks (200 decisive games), sampling up to 12 evenly spaced nonterminal positions per game including the opening. Each game contributes total weight 1. Hold out evolution seed 5513 (617 decisive games) and the P43 final benchmark (100 decisive games). Repetition, timeout and turn-limit results excluded. No engine-strength intercept is applied, so this is an estimate of board advantage rather than a forecast conditioned on a player's identity.

Game-weighted held-out Brier score (lower better), before rounding, compared with the previous Quux score/160 curve and immediate tactical 98/2 override:

| Set | Games | Positions | P43 | Old Quux formula |
|---|---:|---:|---:|---:|
| Evolution seed 5513 | 617 | 7367 | 0.19209 | 0.19397 |
| P43 final vs Quux | 100 | 1200 | 0.12893 | 0.25539 |
| Combined | 717 | 8567 | 0.18328 | 0.20254 |

The holdout is for fitting the probability curve, not an independent test of P43's development. Openings can repeat across runs; the P43-versus-Quux sample is strongly asymmetric. The fit is conditional on archived decisive bot games, not calibrated for human skill, draws, or optimal play. A short extra search probe did not improve the held-out calibration consistently and is not used in the graph.

Practice recommendations use the actual frozen P43 policy search, with its original 2500ms budget and repetition history, and review both resulting boards with the P43 evaluator. Learning-mode staged-action teaching continues to use its distinct Quux guide, preserving its beginner-friendly alternatives. No changes to either bot's playing algorithm.
