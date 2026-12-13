interface ProjectLike {
  img: string;
  imgs?: string[];
}

// cv-redesign-AC-9
describe('projects images', () => {
  for (const lang of ['en', 'es']) {
    describe(lang, () => {
      let paths: string[] = [];

      beforeAll(async () => {
        const res = await fetch(`/assets/data/${lang}/projects.json`);
        const projects: ProjectLike[] = await res.json();
        paths = [...new Set(projects.flatMap((p) => [p.img, ...(p.imgs ?? [])]).filter(Boolean))];
      });

      it('references only .webp or .svg files', () => {
        expect(paths.length).toBeGreaterThan(0);
        expect(paths.filter((p) => !/\.(webp|svg)$/.test(p))).toEqual([]);
      });

      it('serves every image (and its -sm variant for webp) with HTTP 200', async () => {
        const urls = paths.flatMap((p) => {
          const abs = p.startsWith('/') ? p : `/${p}`;
          return p.endsWith('.webp') ? [abs, abs.replace(/\.webp$/, '-sm.webp')] : [abs];
        });
        const statuses = await Promise.all(
          urls.map(async (u) => ({ u, s: (await fetch(u, { method: 'HEAD' })).status })),
        );
        expect(statuses.filter((x) => x.s !== 200)).toEqual([]);
      });
    });
  }
});
