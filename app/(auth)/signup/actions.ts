"use server";

// 회원가입 Server Action — option α (닉네임 + dummy email 매핑).
// Plan SC: FR-01.

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { nicknameToEmail, validateNickname } from "@/lib/auth/nickname";

const SignUpSchema = z
  .object({
    nickname: z.string().min(1, "닉네임을 입력하세요."),
    password: z.string().min(8, "비밀번호는 최소 8자 이상이어야 합니다."),
    passwordConfirm: z.string().min(1, "비밀번호 확인을 입력하세요."),
  })
  .refine((d) => d.password === d.passwordConfirm, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["passwordConfirm"],
  });

export type SignUpFormState = {
  errors?: {
    nickname?: string;
    password?: string;
    passwordConfirm?: string;
    form?: string;
  };
};

export async function signUpAction(
  _prev: SignUpFormState,
  formData: FormData
): Promise<SignUpFormState> {
  const raw = {
    nickname: String(formData.get("nickname") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    passwordConfirm: String(formData.get("passwordConfirm") ?? ""),
  };

  // 1) nickname 형식 validation (영문·숫자·_ 3~20자)
  const nickValidation = validateNickname(raw.nickname);
  if (!nickValidation.ok) {
    return { errors: { nickname: nickValidation.reason } };
  }

  // 2) zod schema validation (비밀번호 길이·일치 등)
  const parsed = SignUpSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: SignUpFormState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<SignUpFormState["errors"]>;
      if (key && !errors[key]) errors[key] = issue.message;
    }
    return { errors };
  }

  // 3) Supabase signUp — dummy email 매핑 + nickname을 metadata에 담아 trigger가 public.users 생성
  const supabase = await createSupabaseServerClient();
  const { error: signUpError } = await supabase.auth.signUp({
    email: nicknameToEmail(raw.nickname),
    password: raw.password,
    options: { data: { nickname: raw.nickname } },
  });

  if (signUpError) {
    const msg = signUpError.message.toLowerCase();
    if (msg.includes("already") || msg.includes("exists")) {
      return { errors: { nickname: "이미 사용 중인 닉네임입니다." } };
    }
    return { errors: { form: signUpError.message } };
  }

  // 4) 회원가입 직후 자동 로그인 (Confirm OFF 환경 가정)
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: nicknameToEmail(raw.nickname),
    password: raw.password,
  });

  if (signInError) {
    return {
      errors: {
        form: "회원가입은 완료됐지만 자동 로그인에 실패했습니다. 로그인 페이지에서 다시 시도해주세요.",
      },
    };
  }

  redirect("/keep");
}
