# Where the data and fonts come from

No outside recording is in this folder. The recordings named here were used to set and test the rule. `bench/saarland.ts` fetches the test set again.

| What | Source | Terms |
|---|---|---|
| Recordings for setting the limits | Politecnico di Torino rolling bearing test rig, [10.5281/zenodo.3559553](https://doi.org/10.5281/zenodo.3559553) | CC BY 4.0. Not copied here |
| Recordings for setting the limits | Soto-Ocampo, Mera, Cano-Moreno and Garcia-Bernardo, Madrid, [10.5281/zenodo.3898942](https://doi.org/10.5281/zenodo.3898942) | CC BY 4.0. Not copied here |
| Recordings for the test | Schnur, Robin, Goodarzi, Schneider, Schuetze and others, Lab for Measurement Technology, Saarland University, [10.5281/zenodo.15376390](https://doi.org/10.5281/zenodo.15376390) | CC BY 4.0. Not copied here. `bench/saarland-files.json` lists the file names we used |
| Everything in the sample, on the home page and in the automated tests | Made by `src/engine/made.ts` from simple physics, with invented firms and people | Ours |
| B612 | @fontsource/b612 package | SIL Open Font License 1.1 |
| pdf-lib | npm | MIT |
| pdf.js (pdfjs-dist) | npm, Mozilla | Apache-2.0 |

The formulas for how often a bearing part is hit are textbook geometry. The limits of ISO 20816 and ISO/TR 17243 are not used or copied. The fixed limit of 1.8 mm/s in the test is only something to compare with.

The rest of the packages are listed in `package.json` with their own licences.
