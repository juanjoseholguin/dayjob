# Dayjob

Try a career for a day, before you pay for the degree.

**Live:** https://dayjob-game.vercel.app

Pick a building in a small 3D city and work one shift. Three real problems per job, about five minutes. After each one the game asks a single question: would you do that every week? At the end you see what you liked, the hard parts of the job, the pay, and three questions to send to someone who does it for real.

**Why:** 39% of 15-year-olds do not know what job they want ([OECD, 2025](https://www.oecd.org/content/dam/oecd/en/publications/reports/2025/05/the-state-of-global-teenage-career-preparation_d07f17f8/d5f8e3f2-en.pdf)).

## Shifts

| Job | What you do |
| --- | --- |
| Nurse | Decide who goes first, calm an angry parent, hand over a patient |
| Digital designer | Find why people leave an app, fix it, test it, defend it |
| Chef | Run a Friday rush, improvise when the fish runs out, close the kitchen |

Three more buildings are on the map and not open yet.

## Built with

React 19, TypeScript, three.js and Vite. Every building, room and person is geometry written in code, with no downloaded models. The clock moves the sun: a morning shift looks like a morning.

```
src/kit.ts      people, trees, cars and basic shapes
src/city.ts     the city
src/rooms.ts    the three interiors and their acting
src/stage.ts    camera, light and time of day
src/shifts.ts   all the content
src/tasks.tsx   the mini games
```

## Run it

```
npm install
npm run dev
```

Pay and job outlook come from the US Bureau of Labor Statistics. This is a concept project and has not been tested with students yet.

Designed and built by [Juan José Holguín](https://holguin.vercel.app). Made with the help of AI tools.
