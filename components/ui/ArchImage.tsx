import Image from "next/image";
import images from "@/content/images.generated.json";
import { ParticleImage } from "@/components/ui/ParticleImage";

export type ImageName = keyof typeof images;

/**
 * A photo inside an arch, the shape of the building's windows. The picture is a little
 * taller than its frame and drifts inside it while it crosses the screen (data-parallax).
 *
 * With `particles`, the photo is not uncovered: it forms out of thousands of tiles that fly
 * in from all round it as it is scrolled into view (see ParticleImage).
 */
export function ArchImage({
  name,
  alt,
  sizes,
  className = "",
  parallax = 8,
  position = "50% 50%",
  eager = false,
  particles = false,
}: {
  name: ImageName;
  alt: string;
  sizes: string;
  /** Sets the frame's size and proportions, e.g. "aspect-[3/4] w-full". */
  className?: string;
  parallax?: number;
  /** object-position, for photos whose subject is off-centre. */
  position?: string;
  eager?: boolean;
  particles?: boolean;
}) {
  const image = images[name];
  const picture = (
    <div data-parallax={parallax || undefined} className="absolute inset-x-0 -inset-y-[10%]">
      <Image
        src={image.src}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        // The tiles are made from the photo itself, so there is no blurred stand-in to read instead.
        placeholder={particles ? "empty" : "blur"}
        blurDataURL={particles ? undefined : image.blurDataURL}
        className="object-cover"
        style={{ objectPosition: position }}
      />
    </div>
  );

  if (particles) {
    return (
      <div className={`relative ${className}`}>
        <div data-particle-arch className="arch absolute inset-0">
          {picture}
        </div>
        <ParticleImage />
      </div>
    );
  }

  return (
    <div data-focus className={`arch relative bg-sand ${className}`}>
      {picture}
    </div>
  );
}
