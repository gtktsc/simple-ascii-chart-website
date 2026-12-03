import Image from "next/image";

type AboutDemoImageProps = {
  alt: string;
};

/**
 * Both recordings are in the markup; site.css shows the one that matches
 * the resolved theme, which ThemeScript sets on <html> before first paint,
 * so the image never swaps after hydration.
 */
export default function AboutDemoImage({ alt }: AboutDemoImageProps) {
  return (
    <>
      <Image
        alt={alt}
        className="site-demo-image"
        data-theme-variant="light"
        height={360}
        loading="eager"
        src="/about-demo-light.gif"
        unoptimized
        width={640}
      />
      <Image
        alt={alt}
        className="site-demo-image"
        data-theme-variant="dark"
        height={360}
        loading="eager"
        src="/about-demo-dark.gif"
        unoptimized
        width={640}
      />
    </>
  );
}
