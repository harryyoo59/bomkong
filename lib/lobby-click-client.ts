import type { LobbyClickButton } from "@/lib/lobby-click-counts";

/** 로비 단추 클릭을 화면 이동과 상관없이 가볍게 적는다. 실패해도 원래 동작은 그대로. */
export function noteLobbyButtonClick(button: LobbyClickButton): void {
  try {
    const body = JSON.stringify({ button });
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/activity/lobby-click", blob)) return;
    }
    void fetch("/api/activity/lobby-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      /* 기록 실패해도 알리기·회사 사이트 이동은 그대로 */
    });
  } catch {
    /* 기록 실패해도 알리기·회사 사이트 이동은 그대로 */
  }
}
