import { SignInForm } from "@/components/app/auth/SignInForm";

export const metadata = {
  title: "로그인 — 흐름",
};

export default function SignInPage() {
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1
        className="mb-2 font-bold tracking-tight text-text-primary"
        style={{ fontSize: "var(--text-display)", letterSpacing: "-0.5px" }}
      >
        닉네임으로 로그인
      </h1>
      <p className="mb-6 text-meta text-text-muted">
        닉네임으로 로그인하면 바로 이어서 비울 수 있어요.
      </p>
      <SignInForm />
    </main>
  );
}
