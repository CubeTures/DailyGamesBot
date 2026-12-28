# TODO

## P0

- Make it easier to self host (somehow)
    - Better, human documentation

## P1

- Game specific statistics for orbs
- Game specific statistics for minute cryptics (letter or hint first?)
- Speed (loading, computations) and efficiency (queries made, MBs transferred)
    - Remove auto-refreshing to just refresh on demand
    - Cached results instead of getting full result each time
- Security (proxy, container, cvees)

## P2

- Include times for the statistics where notably missing
    - Head to head calculations; ties basically shouldn't exist
- Streak freezes
- CI checks for frontend and backend
- Leaderboards for games with multiple modes are constantly shrunk even if nobody has played the extra mode that day

## P3

- Favorites
	- Turns out people don't like to hide things completely
- Does the bell (roles) even still work properly with multiple servers?
- Help button in top right to explain features
- Send notifications when running out on time as a reminder to play
- Let players download their own results

## Ideas

- `/report @game-tag <share-text>` command to report broken games
    - Sends capture of network / localStorage to admin view
    - Logs in leaderboard as "manual" to maintain streak
- session syncing
    - Sync cookies and localStorage between devices per user

## Games

- https://squaredle.app/
