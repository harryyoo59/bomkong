"use client";

import { useEffect, useState } from "react";
import { restoreEmoticonGiftCookieAction } from "@/app/emoticons/actions";
import {
  readStoredEmoticonGiftToken,
  rememberEmoticonGiftToken,
} from "@/lib/emoticon-gift-client";

/**
 * 로그인은 됐는데 선물 이용이 안 보일 때:
 * 폰에 남은 선물 기억을 계정에 다시 붙이거나,
 * 없으면 「선물 링크를 한 번만 다시 열기」를 안내합니다.
 * (로그아웃은 필요 없음)
 */
export function EmoticonGiftLoggedInReclaim() {
  const [status, setStatus] = useState<"checking" | "need_link" | "done">(
    "checking",
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = readStoredEmoticonGiftToken();
      if (!stored) {
        if (!cancelled) setStatus("need_link");
        return;
      }
      rememberEmoticonGiftToken(stored);
      const result = await restoreEmoticonGiftCookieAction(stored);
      if (cancelled) return;
      if (result.ok) {
        setStatus("done");
        window.location.replace("/emoticons?gift=ok");
        return;
      }
      setStatus("need_link");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "done" || status === "checking") {
    return (
      <p className="status-box status-box-info tiny" role="status">
        선물 이용을 다시 붙이는 중이에요…
      </p>
    );
  }

  return (
    <p className="status-box status-box-warn tiny" role="status">
      선물이 안 보이면, <strong>지인이 보낸 선물 주소를 한 번만 다시 열어</strong>{" "}
      주세요. 지금 로그인 그대로 두면 되고, 로그아웃은 안 해도 돼요. 한 번만
      다시 열면 다음부터는 이 계정으로 계속 열려요.
    </p>
  );
}
