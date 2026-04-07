import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-secondary/30 p-8 text-center">
      <div className="mb-8 p-4 rounded-2xl bg-white/50 dark:bg-black/20 backdrop-blur-sm border border-white/20">
        <Image
          src="/final-logo.png"
          alt="Edge Recruiter Logo"
          width={250}
          height={250}
          className="mix-blend-multiply"
          priority
        />
      </div>

      <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600 dark:from-blue-400 dark:to-primary">
        Welcome to Edge Recruiter
      </h1>

      <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl font-light">
        Your AI-Powered Hiring Assistant. Streamline your recruitment process today.
      </p>

      <div className="flex flex-col sm:flex-row gap-6 w-full max-w-md">
        <Link
          href="/login"
          className="flex-1 px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-lg hover:opacity-90 transition-all duration-300 shadow-lg hover:shadow-primary/25 text-center flex items-center justify-center"
        >
          Log In
        </Link>
        <Link
          href="/signup"
          className="flex-1 px-8 py-4 rounded-xl bg-card text-card-foreground border border-border font-semibold text-lg hover:bg-secondary/80 transition-all duration-300 shadow-sm hover:shadow-md text-center flex items-center justify-center"
        >
          Create Account
        </Link>
      </div>

      <div className="mt-16 text-sm text-muted-foreground/60">
        &copy; {new Date().getFullYear()} Edge Recruiter. All rights reserved.
      </div>
    </div>
  );
}
