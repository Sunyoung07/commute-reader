import { SignUpForm } from "@/components/app/auth/SignUpForm";

export const metadata = {
  title: "회원가입 — commute reader",
};

export default function SignUpPage() {
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">회원가입</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        닉네임과 비밀번호로 가입하세요.
      </p>
      <SignUpForm />
    </main>
  );
}
