import { SignInForm } from "@/components/app/auth/SignInForm";

export const metadata = {
  title: "로그인 — commute reader",
};

export default function SignInPage() {
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="mb-2 text-2xl font-bold">로그인</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        닉네임과 비밀번호를 입력하세요.
      </p>
      <SignInForm />
    </main>
  );
}
