import Image from "next/image";
import images from "@/content/images.generated.json";

export type ImageName = keyof typeof images;

/**
 * A photo inside an arch, the shape of the building's windows. The picture is a little
 * taller than its frame and drifts inside it while it crosses the screen (data-parallax).
 */
export function ArchImage({
  name,
  alt,
  sizes,
  className = "",
  parallax = 8,
  position = "50% 50%",
  eager = false,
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
}) {
  const image = images[name];
  return (
    <div data-focus className={`arch relative bg-sand ${className}`}>
      <div data-parallax={parallax || undefined} className="absolute inset-x-0 -inset-y-[10%]">
        <Image
          src={image.src}
          alt={alt}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          placeholder="blur"
          blurDataURL={image.blurDataURL}
          className="object-cover"
          style={{ objectPosition: position }}
        />
      </div>
    </div>
  );
}
