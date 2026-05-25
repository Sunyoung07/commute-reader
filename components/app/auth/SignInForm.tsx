"use client";

// 로그인 폼 — Server Action + useActionState.

import { useActionState } from "react";
import Link from "next/link";
import { signInAction, type SignInFormState } from "@/app/(auth)/signin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: SignInFormState = {};

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="nickname">닉네임</Label>
        <Input
          id="nickname"
          name="nickname"
          autoComplete="username"
          required
        />
        {state.errors?.nickname && (
          <p className="text-meta" style={{ color: "var(--destructive)" }}>
            {state.errors.nickname}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        {state.errors?.password && (
          <p className="text-meta" style={{ color: "var(--destructive)" }}>
            {state.errors.password}
          </p>
        )}
      </div>

      {state.errors?.form && (
        <p
          className="text-meta"
          style={{ color: "var(--destructive)" }}
          role="alert"
        >
          {state.errors.form}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={pending}
        style={{ boxShadow: "var(--shadow-strong)" }}
      >
        {pending ? "로그인 중..." : "로그인 →"}
      </Button>

      <p className="text-center text-meta text-text-muted">
        흐름이 처음이세요?{" "}
        <Link
          href="/signup"
          className="font-semibold text-accent-fg underline underline-offset-2 hover:opacity-85"
        >
          가입하기
        </Link>
      </p>
    </form>
  );
}
