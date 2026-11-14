// Local, optimised captures (WebP) preferred; external screenshots are only a
// fallback for assets missing from the bundle.
const localShots = import.meta.glob<string>("./*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

function projectShots(name: string, url: string) {
  const fallbackCover = `https://image.thum.io/get/width/1600/crop/1000/wait/6/noanimate/${url}`;
  const fallbackFull = `https://image.thum.io/get/fullpage/width/1440/wait/6/noanimate/${url}`;
  const cover = localShots[`./${name}-cover.webp`] ?? fallbackCover;

  return {
    cover,
    shots: ["01", "02", "03"].map(
      (index) => localShots[`./${name}-${index}.webp`] ?? fallbackFull,
    ),
  };
}

export const shots = {
  orbita: projectShots("orbita", "https://v0-orbita-site.vercel.app/"),
  sidmissabeauty: projectShots("sidmissa", "https://sidmissa-beauty.vercel.app/"),
  lumera: projectShots("lumera", "https://v0-lumera-solar.vercel.app/"),
  walk: projectShots("walk", "https://walkfashion.runable.site/"),
} as const;
