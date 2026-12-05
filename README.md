# Kabum

A pass-the-phone party game for 2–8 players. There's a bomb, a hidden fuse and one phone going round the table.

**▶ Play: https://arasarkan.github.io/kabum-web/**

![Kabum screens](docs/screens.png)

## How it works

1. Pick your characters in seating order.
2. Whoever holds the phone gets a quick job: cut the right wire, shake it, shout, draw a circle, pop the balloons…
3. Finish it and hand the phone to the next person. Nobody knows when the fuse runs out.
4. If it goes off in your hands, you lose a life. Last one standing wins.

There are 26 mini-games. Some use the phone's motion sensors or microphone; both can be turned off. The microphone only measures loudness and nothing is recorded. It runs in the browser in Turkish or English, with no install, no account and no ads.

## Running it locally

```
npm install
npm run dev     # on your computer
npm run phone   # on a phone on the same Wi-Fi (HTTPS, needed for sensors)
npm test
```

Every push to `main` is deployed to GitHub Pages.

Made by [@arasarkan](https://github.com/arasarkan). Fonts: Titan One and Baloo 2 (SIL Open Font License).
