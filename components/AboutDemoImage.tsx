import Image from "next/image";

type AboutDemoImageProps = {
  alt: string;
};

const VARIANTS = ["light", "dark"] as const;

/**
 * The hero recording (2x animated WebP from scripts/record-home-demo.mjs), one per theme.
 * Both are in the markup and site.css shows the one that matches the resolved theme, which
 * ThemeScript sets on <html> before first paint, so the image never swaps after hydration.
 * They load lazily: the hidden variant is `display: none`, so the browser never fetches it
 * (until the visitor switches theme), while the visible one is in the first viewport and loads
 * straight away.
 */
export default function AboutDemoImage({ alt }: AboutDemoImageProps) {
  return (
    <>
      {VARIANTS.map((variant) => (
        <Image
          alt={alt}
          className="site-demo-image"
          data-theme-variant={variant}
          height={720}
          key={variant}
          loading="lazy"
          src={`/about-demo-${variant}.webp`}
          unoptimized
          width={1280}
        />
      ))}
    </>
  );
}
