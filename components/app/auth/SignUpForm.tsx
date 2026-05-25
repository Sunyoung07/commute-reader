"use client";

// 회원가입 폼 — Server Action + useActionState (React 19 / Next 16).

import { useActionState } from "react";
import Link from "next/link";
import { signUpAction, type SignUpFormState } from "@/app/(auth)/signup/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: SignUpFormState = {};

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="nickname">닉네임</Label>
        <Input
          id="nickname"
          name="nickname"
          autoComplete="username"
          placeholder="영문 / 숫자 / _ , 3~20자"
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
          autoComplete="new-password"
          placeholder="최소 8자"
          required
        />
        {state.errors?.password && (
          <p className="text-meta" style={{ color: "var(--destructive)" }}>
            {state.errors.password}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="passwordConfirm">비밀번호 확인</Label>
        <Input
          id="passwordConfirm"
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          required
        />
        {state.errors?.passwordConfirm && (
          <p className="text-meta" style={{ color: "var(--destructive)" }}>
            {state.errors.passwordConfirm}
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
        {pending ? "가입 중..." : "흐름 시작하기 →"}
      </Button>

      <p className="text-center text-meta text-text-muted">
        이미 계정이 있나요?{" "}
        <Link
          href="/signin"
          className="font-semibold text-accent-fg underline underline-offset-2 hover:opacity-85"
        >
          로그인
        </Link>
      </p>
    </form>
  );
}
