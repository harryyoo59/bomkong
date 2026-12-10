import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

/** 봄이콩이 이용약관 — 일반 서비스 기준 안내 (법률 자문 문서 아님) */
export default function TermsPage() {
  return (
    <SiteShell title="이용약관">
      <section className="panel">
        <h1 className="section-title">이용약관</h1>
        <p className="muted tiny">시행일: 2026년 12월 10일 · 봄이콩이</p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">1. 약관의 목적</h2>
        <p className="muted">
          이 약관은 봄이콩이(이하 「서비스」)가 제공하는 웹 서비스와 관련해,
          서비스와 이용자(부모·보호자) 사이의 권리·의무·책임과 이용 조건을
          정합니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">2. 계정과 이용 자격</h2>
        <p className="muted">
          서비스 계정은 <strong>부모(보호자)</strong>만 만들 수 있습니다. 아이
          전용 계정은 만들지 않습니다. 만 14세 미만은 보호자 동의 없이 가입할
          수 없습니다. 가입·로그인·결제·구독은 보호자 책임으로 합니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">3. 서비스 내용</h2>
        <p className="muted">
          서비스는 어린이 영상·이모티콘·관련 안내와 구독·상품 결제 등을 웹에서
          제공합니다. 내용은 운영 상황에 따라 바뀌거나 잠시 멈출 수 있습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">4. 가입과 로그인</h2>
        <p className="muted">
          이메일·비밀번호, 구글, 전화(문자 확인) 등으로 가입·로그인할 수
          있습니다. 계정 정보(비밀번호·전화 등) 관리 책임은 이용자에게 있습니다.
          다른 사람이 계정을 쓰게 해서는 안 됩니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">5. 결제·구독</h2>
        <p className="muted">
          유료 구독·상품 결제는 안내된 금액과 주기에 따릅니다. 결제는 결제
          대행(예: Stripe)을 통해 이뤄질 수 있습니다. 해지·환불은 각 상품
          안내와 관련 법령이 정한 범위에서 처리합니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">6. 금지 행위</h2>
        <p className="muted">
          서비스 무단 복제·배포, 비정상 접속, 결제 부정, 타인 명의 도용, 서비스
          방해, 법령 위반 행위는 금지됩니다. 위반 시 이용 제한·계정 해지 등
          필요한 조치를 할 수 있습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">7. 지적재산권</h2>
        <p className="muted">
          서비스에 있는 영상·그림·글·로고 등의 권리는 봄이콩이 또는 정당한
          권리자에게 있습니다. 허락 없이 가져다 쓰거나 팔면 안 됩니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">8. 책임의 한계</h2>
        <p className="muted">
          서비스는 안정적으로 제공하도록 노력합니다. 다만 천재지변, 통신 장애,
          외부 서비스(구글·결제사 등) 사정 등 불가피한 사유로 생긴 손해에
          대해서는, 법령이 허용하는 범위에서 책임이 제한될 수 있습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">9. 약관 변경</h2>
        <p className="muted">
          약관을 바꿀 때는 서비스 안에 공지합니다. 중요한 변경은 시행 전에
          안내하도록 노력합니다. 변경 후에도 서비스를 계속 쓰면 바뀐 약관에
          동의한 것으로 볼 수 있습니다.
        </p>
      </section>

      <section className="panel legal-doc">
        <h2 className="section-title">10. 문의</h2>
        <p className="muted">
          이용약관·서비스 문의:{" "}
          <a href="mailto:harryyoo59@gmail.com">harryyoo59@gmail.com</a>
          <br />
          사이트:{" "}
          <a href="https://www.bom-kong.com">https://www.bom-kong.com</a>
        </p>
      </section>

      <div className="vault-nav-row">
        <Link className="btn btn-soft" href="/privacy">
          개인정보 안내
        </Link>
        <Link className="btn btn-soft" href="/parent-login">
          로그인으로
        </Link>
      </div>
    </SiteShell>
  );
}
