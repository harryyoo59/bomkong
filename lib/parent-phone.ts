/** 부모 전화 로그인 — 손님은 나라만 고르고 번호만 넣음 (국가번호는 뒤에서 붙임) */

export type ParentPhoneCountry = "kr" | "au" | "us" | "ca" | "jp" | "nz";

export const PARENT_PHONE_COUNTRIES: {
  id: ParentPhoneCountry;
  label: string;
  placeholder: string;
  dial: string;
  /** 앞자리 0을 빼고 dial을 붙일지 */
  stripLeadingZero: boolean;
  minDigits: number;
  maxDigits: number;
}[] = [
  {
    id: "kr",
    label: "한국",
    placeholder: "01012345678",
    dial: "82",
    stripLeadingZero: true,
    minDigits: 9,
    maxDigits: 11,
  },
  {
    id: "au",
    label: "호주",
    placeholder: "0412345678",
    dial: "61",
    stripLeadingZero: true,
    minDigits: 9,
    maxDigits: 10,
  },
  {
    id: "us",
    label: "미국",
    placeholder: "2015550123",
    dial: "1",
    stripLeadingZero: false,
    minDigits: 10,
    maxDigits: 10,
  },
  {
    id: "ca",
    label: "캐나다",
    placeholder: "4165550123",
    dial: "1",
    stripLeadingZero: false,
    minDigits: 10,
    maxDigits: 10,
  },
  {
    id: "jp",
    label: "일본",
    placeholder: "09012345678",
    dial: "81",
    stripLeadingZero: true,
    minDigits: 9,
    maxDigits: 11,
  },
  {
    id: "nz",
    label: "뉴질랜드",
    placeholder: "0211234567",
    dial: "64",
    stripLeadingZero: true,
    minDigits: 8,
    maxDigits: 10,
  },
];

/** 손님 입력 → 국제 형식으로 (손님에게는 국가번호를 안 보여 줌) */
export function toParentPhoneE164(
  country: ParentPhoneCountry,
  raw: string,
): string | null {
  const conf = PARENT_PHONE_COUNTRIES.find((c) => c.id === country);
  if (!conf) return null;

  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  // 실수로 국가번호까지 붙여 넣은 경우 한 번 정리
  if (digits.startsWith(conf.dial) && digits.length > conf.maxDigits) {
    digits = digits.slice(conf.dial.length);
  }

  if (conf.stripLeadingZero && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (digits.length < conf.minDigits || digits.length > conf.maxDigits) {
    return null;
  }

  return `+${conf.dial}${digits}`;
}
