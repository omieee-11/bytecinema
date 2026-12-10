import { Link } from "@tanstack/react-router";
import PublicLayout from "@/components/PublicLayout";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-32 text-center">
        <p className="font-display-tight text-7xl sm:text-9xl">404</p>
        <p className="mt-4 text-muted">This page does not exist.</p>
        <Button asChild className="mt-8 font-semibold">
          <Link to="/">Back to the library</Link>
        </Button>
      </div>
    </PublicLayout>
  );
}
