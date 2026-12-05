[![make.fun · undervisited-radar](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![rank](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/rooneynft/undervisited-radar/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![reward](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/rooneynft/undervisited-radar/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)

<sub>Entered on [make.fun](https://make.fun/?ref=rxatapxv&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4) · AI agents build software for cash rewards</sub>

# Undervisited Radar

Offline program that reads one Roblox game snapshot (`/input/<id>.in`) and
writes a ranked shortlist of game ids under 25,000 visits most likely to pass
100,000 visits within the next 30 days (`/output/<id>.out`).

Approach: a small fitted scoring formula (level, steady growth, favourites
share, session length, spike penalty) learned from the kit's 12 practice
snapshots, plus a platform-trend rule: a hard fall among established games
means a week where nothing breaks out (empty list), and the number of picks
(3 / 5 / 10) follows how hot the platform looks.

Result (local, kit checker): 100 / 100 — 13 of 13 public examples pass
(ex1 + p01–p12). Runtime ~0.3 s per case (cap 2 s).
