import Image from "next/image";

export function Logo({
  className = "h-auto w-full",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/winners-team-logo.png"
      alt="Winner's Team"
      width={1024}
      height={512}
      priority={priority}
      className={className}
    />
  );
}
