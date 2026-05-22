"use server";

// 로그인 / 로그아웃 Server Action.
// Plan SC: FR-01.

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { nicknameToEmail, validateNickname } from "@/lib/auth/nickname";

export type SignInFormState = {
  errors?: { nickname?: string; password?: string; form?: string };
};

export async function signInAction(
  _prev: SignInFormState,
  formData: FormData
): Promise<SignInFormState> {
  const nickname = String(formData.get("nickname") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const nickValidation = validateNickname(nickname);
  if (!nickValidation.ok) {
    return { errors: { nickname: nickValidation.reason } };
  }
  if (!password) {
    return { errors: { password: "비밀번호를 입력하세요." } };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: nicknameToEmail(nickname),
    password,
  });

  if (error) {
    return { errors: { form: "닉네임 또는 비밀번호가 일치하지 않습니다." } };
  }

  redirect("/keep");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/signin");
}
