import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

/** 봄이콩이 개인정보 안내 — 일반 서비스 기준 (법률 자문 문서 아님) */
export default function PrivacyPage() {
  return (
    <SiteShell title="개인정보 안내">
      <section className="panel">
        <h1 className="section-title">개인정보 처리 안내</h1>
        <p className="muted tiny">시행일: 2026년 12월 10일 · 봄이콩이</p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">1. 수집하는 정보</h2>
        <p className="muted">
          서비스는 부모(보호자) 계정 운영을 위해 아래 정보를 받을 수 있습니다.
        </p>
        <ul className="muted legal-list">
          <li>이메일 주소, 비밀번호(암호화되어 저장)</li>
          <li>전화번호(전화 로그인·문자 확인 시)</li>
          <li>구글 로그인 시 구글이 제공하는 기본 계정 정보(이메일 등)</li>
          <li>결제·구독 관련 정보(결제 대행사가 처리하는 카드 정보 등)</li>
          <li>서비스 이용 기록(접속·시청·기기 환경 등, 서비스 개선용)</li>
        </ul>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">2. 이용 목적</h2>
        <ul className="muted legal-list">
          <li>회원 가입·로그인·본인 확인</li>
          <li>구독·상품 결제와 이용 제공</li>
          <li>고객 문의 응대, 중요한 안내</li>
          <li>부정 이용 방지, 서비스 안정·개선</li>
        </ul>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">3. 보관과 파기</h2>
        <p className="muted">
          정보는 목적 달성까지 보관하며, 관련 법령에 따라 더 보관해야 하면 그
          기간 동안 보관합니다. 탈퇴·목적 달성 후에는 지체 없이 파기하거나
          알아볼 수 없게 처리합니다. 다만 분쟁·법령상 보관이 필요하면 필요한
          범위만 남길 수 있습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">4. 제3자·처리 위탁</h2>
        <p className="muted">
          서비스 운영을 위해 아래와 같은 외부 도움을 받을 수 있습니다.
        </p>
        <ul className="muted legal-list">
          <li>회원·데이터 저장: Supabase 등 클라우드 저장</li>
          <li>결제: Stripe 등 결제 대행</li>
          <li>구글 로그인: Google</li>
          <li>전화 문자 확인: 문자 발송 사업자(예: Twilio)</li>
          <li>사이트 호스팅: Vercel 등</li>
        </ul>
        <p className="muted">
          위탁·연동 시에도 목적 범위 안에서만 처리되도록 관리합니다. 법령상
          요구가 있거나 이용자 동의가 있는 경우를 제외하고, 마음대로 다른
          곳에 팔거나 넘기지 않습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">5. 국외 이전</h2>
        <p className="muted">
          클라우드·결제·로그인 등 해외 사업자 서버에 정보가 저장·처리될 수
          있습니다. 이 경우에도 서비스 제공에 필요한 범위로 제한합니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">6. 아동 관련</h2>
        <p className="muted">
          서비스는 어린이 콘텐츠를 보여 주지만, <strong>계정은 부모·보호자</strong>
          것입니다. 아이의 개인정보를 직접 받아 아이 계정을 만들지 않습니다.
          보호자가 아이와 함께 이용할 때는 보호자 책임으로 관리해 주세요.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">7. 이용자 권리</h2>
        <p className="muted">
          이용자는 자기 정보의 열람·수정·삭제·처리 정지를 요청할 수 있습니다.
          계정 탈퇴를 원하면 문의 메일로 알려 주세요. 법령상 보관이 필요한
          정보는 그 범위에서 남을 수 있습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">8. 안전 조치</h2>
        <p className="muted">
          비밀번호 암호화, 접근 제한, 전송 구간 보호 등 합리적인 안전 조치를
          합니다. 다만 인터넷 특성상 완전한 안전을 보장할 수는 없습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">9. 안내 변경</h2>
        <p className="muted">
          이 안내를 바꿀 때는 서비스에 공지합니다. 중요한 변경은 시행 전에
          안내하도록 노력합니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">10. 문의</h2>
        <p className="muted">
          개인정보 문의:{" "}
          <a href="mailto:harryyoo59@gmail.com">harryyoo59@gmail.com</a>
          <br />
          사이트:{" "}
          <a href="https://www.bom-kong.com">https://www.bom-kong.com</a>
        </p>
      </section>

      <div className="vault-nav-row">
        <Link className="btn btn-soft" href="/terms">
          이용약관
        </Link>
        <Link className="btn btn-soft" href="/parent-login">
          로그인으로
        </Link>
      </div>
    </SiteShell>
  );
}
