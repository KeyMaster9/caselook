# Third-party notices

## OLL and PLL case data

The OLL numbering, PLL names, family classifications and default algorithm sequences were adapted from `src/js/core/cases-oll.js` and `src/js/core/cases-pll.js` in [SpacedCube](https://github.com/neoflex/SpacedCube), which credits J Perm's OLL reference. Caselook has its own interface, persistence and training implementation. Diagrams are generated from the algorithms using cubing.js, not copied images.

The following license applies to the adapted case data:

MIT License

Copyright (c) 2026 Valentin Grouès

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### OLL and PLL alternatives

The alternative move sequences were selected from the community listings at [SpeedCubeDB](https://www.speedcubedb.com/a/3x3/OLL) and the OLL/PLL data in [@moishy/algsets 0.3.3](https://jsr.io/@moishy/algsets@0.3.3). Caselook normalises notation, removes redundant alignment turns where appropriate, deduplicates, and verifies the sequences against its existing cases.

MIT License

Copyright (c) 2026 Moshe Rosenberg

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## F2L cases and move sequences

[SpeedCubeDB](https://www.speedcubedb.com/a/3x3/F2L), by Gil Zussman and its contributors, is the reference for the standard 41 F2L case numbers and community move sequences. Caselook selects ten sequences per case, normalises notation and aligns them to one front-right starting pose. Some alternatives use a regrip or were adapted from another slot. Defaults favour short sequences and fewer awkward turns or rotations, with community votes used as an additional signal. Diagrams, selection order, and practice setups are Caselook's own; no source artwork, site code, or live service is used in the app.

## cubing.js

[cubing.js](https://github.com/cubing/cubing.js) is used as a library for cube-state mathematics, notation validation and the local 3×3 solver. Its package is licensed under MPL-2.0 OR GPL-3.0-or-later. Caselook uses it under MPL-2.0 and does not modify its source.

## Other packages

React, Lucide and the remaining dependencies retain their respective package licenses. DM Sans and JetBrains Mono are bundled locally under the SIL Open Font License included with their Fontsource packages.
