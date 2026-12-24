import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="display text-5xl">There's no palette here</h1>
      <Link href="/" className="bg-ink px-4 py-2 text-sm font-medium text-page hover:opacity-85">
        Open Palettes
      </Link>
    </main>
  );
}
