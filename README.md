<p align="center">
  <a href="https://piratejl.github.io">
    <img src="public/img/banner.png" height="300px" alt="Portfolio banner">
  </a>
</p>

An original, Caribbean-pirate-themed portfolio that presents my projects. It is a static, bilingual (English / French) site built with [Astro](https://astro.build) and TypeScript.

## Live

Portfolio is live here: https://piratejl.github.io

## Development

Requirements: Node.js 22.23.4 or later (Astro 7).

```sh
npm install
npm run dev       # dev server on http://127.0.0.1:8000
npm run build     # type check, then build into dist/
npm run preview   # serve dist/ on http://127.0.0.1:8000
npm run lint      # ESLint + Prettier check
npm test          # build, then run the Playwright tests
./deploy.sh       # build and push dist/ to the gh-pages branch
```

Before the first `npm test`, install the test browser once: `npx playwright install chromium`.

## Acknowledgement

The first design of the site was heavily influenced by <a href="https://jacekjeznach.com/">Jacek Jeznach</a>.

The 3D tag sphere uses [TagCanvas](https://www.goat1000.com/tagcanvas.php) by Graham Breach (LGPL-3.0). Fonts: [Pirata One](https://fonts.google.com/specimen/Pirata+One) and [Alegreya](https://fonts.google.com/specimen/Alegreya) (SIL Open Font License). Social icons: [Bootstrap Icons](https://icons.getbootstrap.com) (MIT).

## Permissions

I'm cool with anyone using the code or parts of the code for their own site, it is open source so people can learn from it and adapt it.
I do not give permission to present any of my projects as your own (this is being actively used as my portfolio site and these are my real projects I've worked on).

Made with :heart: by [Jean-Laurent DUZANT ©](https://github.com/PirateJL)
