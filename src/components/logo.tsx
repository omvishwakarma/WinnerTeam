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
      src="/gracelands-logo.png"
      alt="Gracelands"
      width={300}
      height={117}
      priority={priority}
      className={className}
    />
  );
}
