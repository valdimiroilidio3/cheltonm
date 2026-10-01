// Prefer local captures; missing files fall back to screenshots of the live sites.
const localShots = import.meta.glob<string>("./*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});

function projectShots(name: string, url: string) {
  const cover = `https://image.thum.io/get/width/1600/crop/1000/wait/6/noanimate/${url}`;
  const fullpage = `https://image.thum.io/get/fullpage/width/1440/wait/6/noanimate/${url}`;

  return {
    cover: localShots[`./${name}-cover.jpg`] ?? cover,
    shots: ["01", "02", "03"].map(
      (index) => localShots[`./${name}-${index}.jpg`] ?? fullpage,
    ),
  };
}

export const shots = {
  orbita: projectShots("orbita", "https://v0-orbita-site.vercel.app/"),
  sidmissabeauty: projectShots("sidmissa", "https://sidmissa-beauty.vercel.app/"),
  lumera: projectShots("lumera", "https://v0-lumera-solar.vercel.app/"),
  walk: projectShots("walk", "https://walkfashion.runable.site/"),
} as const;
