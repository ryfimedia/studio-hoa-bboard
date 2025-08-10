
import { Button } from '@/components/ui/button';
import { Building2, LogIn } from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="p-4 flex justify-between items-center border-b">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Building2 className="h-7 w-7 text-primary" />
          <span>HOA Portal</span>
        </Link>
        <div className="flex gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Get Started</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="relative">
            <div className="absolute -inset-2 bg-primary/10 rounded-full blur-3xl"></div>
            <div className="relative">
                <h1 className="text-5xl md:text-6xl font-bold font-headline tracking-tight">
                    Modernize Your Community Management
                </h1>
                <p className="mt-6 text-lg md:text-xl max-w-2xl mx-auto text-muted-foreground">
                    The all-in-one platform for HOAs. Streamline announcements, documents, maintenance, and resident communication with ease.
                </p>
                <div className="mt-8 flex justify-center gap-4">
                    <Button size="lg" asChild>
                        <Link href="/register">
                            <LogIn className="mr-2 h-5 w-5" />
                            Sign Up for Free
                        </Link>
                    </Button>
                    <Button size="lg" variant="outline" asChild>
                        <Link href="/login">
                            Member Login
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
      </main>

      <footer className="p-4 text-center text-sm text-muted-foreground border-t">
        <p>&copy; {new Date().getFullYear()} HOA Portal. All Rights Reserved.</p>
      </footer>
    </div>
  );
}
