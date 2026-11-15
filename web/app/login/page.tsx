import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, KeyRound, MailCheck, Undo2 } from "lucide-react";
import { Brand } from "@/components/header";
import { AuthSubmit } from "@/components/auth-submit";
import { authConfigured, currentUser, safeReturnPath } from "@/lib/auth";
export const metadata = { title: "로그인" };
export const dynamic = "force-dynamic";

function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; logged_out?: string }>;
}) {
  const ready = authConfigured();
  const params = await searchParams;
  const next = safeReturnPath(params.next ?? null);
  if (await currentUser()) redirect(next);
  const message =
    params.error === "cancelled"
      ? "Google 로그인이 취소되었습니다. 원하실 때 다시 시작해 주세요."
      : "로그인을 완료하지 못했습니다. Google로 계속하기를 눌러 다시 시도해 주세요.";
  return (
    <section className="login-section">
      <div className="login-shell">
        <div className="login-card">
          <h1>로그인</h1>
          <p className="login-lead">
            Google 계정으로 시작하세요. Gmail과 Google Workspace 계정을 사용할
            수 있습니다.
          </p>
          {params.logged_out === "1" && (
            <div className="login-alert" role="status">
              이 브라우저에서 로그아웃했습니다.
            </div>
          )}
          {params.error && (
            <div className="login-alert warn" role="alert">
              {message}
            </div>
          )}
          <form action="/auth/google" method="post">
            <input type="hidden" name="next" value={next} />
            <AuthSubmit
              className="google-button"
              disabled={!ready}
              pendingLabel="Google로 이동 중…"
            >
              <GoogleMark />
              Google로 계속하기
            </AuthSubmit>
          </form>
          {!ready && (
            <div className="login-alert">
              Google 로그인을 준비 중입니다. 공개 자료 소개는 로그인 없이 살펴볼
              수 있습니다.
            </div>
          )}
          <div className="login-divider" aria-hidden="true">
            <span>또는</span>
          </div>
          <Link href="/datasets" className="login-browse">
            로그인 없이 데이터 둘러보기 <ArrowRight size={16} />
          </Link>
        </div>
        <aside className="login-aside" aria-label="로그인 안내">
          <Brand />
          <p className="login-tagline">
            열린 데이터로 연결하는
            <br />더 안전한 일의 미래.
          </p>
          <ul className="login-points">
            <li>
              <KeyRound size={18} aria-hidden="true" />
              <span>
                <strong>비밀번호를 받지 않습니다</strong>
                계정 선택과 인증은 Google 화면에서 진행됩니다.
              </span>
            </li>
            <li>
              <MailCheck size={18} aria-hidden="true" />
              <span>
                <strong>기본 프로필과 이메일만 사용합니다</strong>
                메일함이나 Drive 파일 접근 권한은 요청하지 않습니다.
              </span>
            </li>
            <li>
              <Undo2 size={18} aria-hidden="true" />
              <span>
                <strong>보던 화면으로 돌아갑니다</strong>
                로그인 후 요청하던 사이트 내부 화면으로 이동합니다.
              </span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
