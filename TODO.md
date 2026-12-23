# TODO

## P0

- Make it easier to self host (somehow)
	- Better, human documentation

## P1

- Don't reinvent the wheel, use outside libraries where it makes sense and reduces lines of code and maintenance complexity
- Tailwind
- Include times for the statistics where notably missing
	- Head to head calculations; ties basically shouldn't exist
- More unit tests
- More e2e tests, but for the site not for games

## P2

- Streak freezes
- Does the bell (roles) even still work properly with multiple servers?
- Remove auto-refreshing to just refresh on demand
- Cached results instead of getting full result each time
- Let players download their own results
- Send notifications when running out on time as a reminder to play
- Help button in top right to explain features

## Ideas

- `/report @game-tag <share-text>` command to report broken games
    - Sends capture of network / localStorage to admin view
    - Logs in leaderboard as "manual" to maintain streak
- session syncing
    - Sync cookies and localStorage between devices per user

## Games

- https://squaredle.app/
