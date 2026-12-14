import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mt-20 space-y-3 text-center">
      <p className="text-zinc-400">Not found.</p>
      <Link href="/" className="btn-ghost">
        Go home
      </Link>
    </div>
  );
}
