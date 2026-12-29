import { ContentImage } from "@/components/content-image";
import { mediaUrl } from "@/components/devotional/media";
import { Logo } from "@/components/logo";
import { PlaceholderText } from "@/components/placeholder-text";
import { sectionHeading } from "@/components/sections/styles";
import { founder } from "@/content/landing";

type Photo = { file: string; alt: string };

/** Who writes this. Shows the logo mark in the photo frame if there is no photo. */
export function Founder({
  photo = founder.photo,
  className = "",
}: {
  photo?: Photo | null;
  className?: string;
}) {
  return (
    <div id="founder" className={`grid content-start gap-3 ${className}`}>
      <h2 className={sectionHeading}>{founder.heading}</h2>
      <div className="mt-3 grid gap-5">
        <div
          data-testid="founder-photo"
          className="relative grid aspect-[4/5] w-full max-w-[420px] place-items-center overflow-hidden rounded-[28px] border border-line bg-surface"
        >
          {photo ? (
            <ContentImage
              src={mediaUrl("site", "founder", photo.file)}
              alt={photo.alt}
              width={640}
              height={800}
              sizes="(min-width: 1024px) 420px, calc(100vw - 2rem)"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <Logo className="w-1/3" />
          )}
        </div>
        <div className="grid gap-3">
          <span className="font-display text-xl font-semibold uppercase tracking-[.1em]">
            <PlaceholderText>{founder.name}</PlaceholderText>
          </span>
          <p>
            <PlaceholderText>{founder.bio}</PlaceholderText>
          </p>
          <p>
            <PlaceholderText>{founder.church}</PlaceholderText>
          </p>
        </div>
      </div>
    </div>
  );
}
