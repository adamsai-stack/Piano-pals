# Piano Pals

A free, offline piano-learning web app for kids aged 4–8, played on an iPad on a real piano, guided by Pip the songbird.

- **Spec:** [SPEC.md](SPEC.md)
- **Plan:** [docs/PLAN.md](docs/PLAN.md) · **Backlog:** [docs/BACKLOG.md](docs/BACKLOG.md) · **Setup:** [docs/SETUP.md](docs/SETUP.md)
- **Phase 0 iPad checks:** open `/phase0/` on the deployed site

```sh
npm install
npm run serve        # http://localhost:8080/phase0/
npm test && npm run songs:check && npm run e2e
```

## Credits

- Piano sound: [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, CC-BY 3.0, via the Tone.js audio repository.
- [Tone.js](https://tonejs.github.io/) (MIT), vendored in `vendor/`.
