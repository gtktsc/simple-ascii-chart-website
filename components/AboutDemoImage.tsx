type AboutDemoImageProps = {
  alt: string;
};

const VARIANTS = ["light", "dark"] as const;

/** Visitors who ask for reduced motion get the recording's first frame instead. */
export const REDUCED_MOTION_MEDIA = "(prefers-reduced-motion: reduce)";

/**
 * The hero recording (2x animated WebP from scripts/record-home-demo.mjs), one per theme. It
 * plays three times (4.5 s) and stops; under `prefers-reduced-motion: reduce` the `<picture>`
 * serves the still first frame instead.
 *
 * Both themes are in the markup and site.css shows the one that matches the resolved theme,
 * which ThemeScript sets on <html> before first paint, so the image never swaps after
 * hydration. They load lazily: the hidden variant is `display: none`, so the browser never
 * fetches it (until the visitor switches theme), while the visible one is in the first viewport
 * and loads straight away.
 */
export default function AboutDemoImage({ alt }: AboutDemoImageProps) {
  return (
    <>
      {VARIANTS.map((variant) => (
        <picture className="site-demo-image" data-theme-variant={variant} key={variant}>
          <source media={REDUCED_MOTION_MEDIA} srcSet={`/about-demo-${variant}-still.webp`} />
          <img
            alt={alt}
            decoding="async"
            height={720}
            loading="lazy"
            src={`/about-demo-${variant}.webp`}
            width={1280}
          />
        </picture>
      ))}
    </>
  );
}
