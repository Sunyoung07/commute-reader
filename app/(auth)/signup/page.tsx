import { SignUpForm } from "@/components/app/auth/SignUpForm";

export const metadata = {
  title: "회원가입 — 흐름",
};

export default function SignUpPage() {
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1
        className="mb-2 font-bold tracking-tight text-text-primary"
        style={{ fontSize: "var(--text-display)", letterSpacing: "-0.5px" }}
      >
        흐름에 합류하기
      </h1>
      <p className="mb-6 text-meta text-text-muted">
        닉네임만 정하면 시작이에요. 이메일·소셜 가입 X.
      </p>
      <SignUpForm />
    </main>
  );
}
