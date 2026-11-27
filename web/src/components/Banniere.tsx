import Image from "next/image";
import Link from "next/link";

export default function Banniere() {
  return (
    <div className="relative h-56 w-full overflow-hidden sm:h-80 lg:h-[28rem]">
      <Image
        src="/images/banniere/navbar-image.jpeg"
        alt=""
        fill
        preload
        sizes="100vw"
        className="object-cover object-right-top"
      />
      <Link
        href="/"
        aria-label="Studio Pirouette, accueil"
        className="absolute inset-y-0 left-0 flex w-3/5 max-w-[44rem] items-center sm:w-1/2"
      >
        <Image
          src="/images/logo/logo.png"
          alt="Studio Pirouette"
          width={1536}
          height={1024}
          preload
          sizes="(min-width: 640px) 50vw, 60vw"
          className="h-auto w-full"
        />
      </Link>
    </div>
  );
}
