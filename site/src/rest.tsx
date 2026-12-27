// The sections after the feature row, in their own chunk (Godwin 2026-11-10: on a phone the page showed nothing until
// one script with every section had loaded and run). main.tsx loads it once the feature row's code is in.
import { BrandTheme } from './brand/BrandTheme';
import { WhatYouGet } from './what-you-get/WhatYouGet';
import { Showcase } from './showcase/Showcase';
import { FigmaKit } from './figma-kit/FigmaKit';
import { Faq } from './faq/Faq';
import { Footer } from './footer/Footer';

/** The sections inside `<main>`, after the hero and the feature row. */
export function Sections() {
  return (
    <>
      <BrandTheme />
      <WhatYouGet />
      <Showcase />
      <FigmaKit />
      <Faq />
    </>
  );
}

export { Footer };
