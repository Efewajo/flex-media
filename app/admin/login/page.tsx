import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/auth";
import { Logo } from "@/components/site/logo";
import { SignInForm } from "./sign-in-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="drift-bg grid min-h-svh place-items-center px-4 py-12">
      <div className="w-full max-w-[420px] rounded-[28px] bg-white p-7 shadow-[var(--shadow-panel)] sm:p-9">
        <Logo height={44} />
        <h1 className="mt-6 text-2xl">Sign in to manage Flex Media</h1>
        <p className="mt-2 text-sm text-muted">Galleries, portfolio photos, reviews and booking requests.</p>
        <Suspense fallback={<SignInForm />}>
          <AlreadySignedIn />
        </Suspense>
      </div>
    </main>
  );
}

async function AlreadySignedIn() {
  if (await getAdmin()) redirect("/admin");
  return <SignInForm />;
}
