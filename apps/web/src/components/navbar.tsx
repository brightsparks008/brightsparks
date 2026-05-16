import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-stone-200 bg-white/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/icon.png"
              alt="BrightSparks Icon"
              width={42}
              height={42}
              className="shrink-0 object-contain"
              priority
            />
            <span className="hidden truncate text-xl font-bold tracking-tight text-stone-900 sm:block">
              BrightSparks
            </span>
          </Link>
          <Button
            asChild
            size="sm"
            className="h-9 rounded-lg bg-orange-600 px-3 text-sm font-semibold text-white hover:bg-orange-700"
          >
            <a
              href="https://brightsparks-web.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Play Now
            </a>
          </Button>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 md:flex">
          <Link href="/learn" className="transition-colors hover:text-stone-950">
            Learning
          </Link>
          <Link href="/lessons" className="transition-colors hover:text-stone-950">
            Lessons
          </Link>
          <Link href="/parents" className="transition-colors hover:text-stone-950">
            For Parents
          </Link>
          <Link href="/contact" className="transition-colors hover:text-stone-950">
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}
