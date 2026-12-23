"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { markShopButtonVisit } from "@/app/room-visit-action";
import type { ShopButtonKey } from "@/lib/shop-button-visits";

type Props = {
  button: ShopButtonKey;
  href: string;
  className: string;
  children: ReactNode;
  external?: boolean;
};

/** 상품 방 단추를 누르면 그 단추를 한 번 적고, 원래 가던 곳으로 보낸다. */
export function ShopButtonLink({
  button,
  href,
  className,
  children,
  external = false,
}: Props) {
  const note = () => {
    void markShopButtonVisit(button);
  };

  if (external) {
    return (
      <a
        className={className}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={note}
      >
        {children}
      </a>
    );
  }

  return (
    <Link className={className} href={href} onClick={note}>
      {children}
    </Link>
  );
}
