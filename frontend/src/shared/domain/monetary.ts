export interface SignedScaled4 {
  negative: boolean;
  /** Unsigned base-10 digits scaled by 10^4 (matching MySQL DECIMAL(19,4)). */
  digits: string;
}

function stripLeadingZeros(digits: string): string {
  return digits.replace(/^0+(?=\d)/, '') || '0';
}

export function addUnsignedDigitStrings(a: string, b: string): string {
  let i = a.length - 1;
  let j = b.length - 1;
  let carry = 0;
  const digits: number[] = [];

  while (i >= 0 || j >= 0 || carry > 0) {
    const da = i >= 0 ? a.charCodeAt(i) - 48 : 0;
    const db = j >= 0 ? b.charCodeAt(j) - 48 : 0;
    const sum = da + db + carry;
    digits.push(sum % 10);
    carry = Math.floor(sum / 10);
    i -= 1;
    j -= 1;
  }

  return stripLeadingZeros(digits.reverse().join(''));
}

export function compareUnsignedDigitStrings(a: string, b: string): number {
  const normA = stripLeadingZeros(a);
  const normB = stripLeadingZeros(b);
  if (normA.length !== normB.length) {
    return normA.length < normB.length ? -1 : 1;
  }
  if (normA === normB) {
    return 0;
  }
  return normA < normB ? -1 : 1;
}

/**
 * Parses an API monetary value into an exact signed base-10 integer scaled by 10^4
 * without floating-point arithmetic.
 */
export function parseSignedScaled4(value: number | string | null | undefined): SignedScaled4 | null {
  if (value === null || value === undefined) {
    return null;
  }
  const raw =
    typeof value === 'number'
      ? Number.isFinite(value)
        ? value.toFixed(4)
        : ''
      : value.trim();
  if (!raw) {
    return null;
  }
  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) {
    return null;
  }
  const rawInt = match[2];
  if (!rawInt) {
    return null;
  }
  const intPart = stripLeadingZeros(rawInt);
  const fracPart = (match[3] ?? '').padEnd(4, '0').slice(0, 4);
  const digits = stripLeadingZeros(`${intPart}${fracPart}`);
  return {
    negative: match[1] === '-' && digits !== '0',
    digits,
  };
}

/**
 * Parses a user-entered monetary filter string (supporting es-AR and ISO decimal formats)
 * into a signed scaled-4 representation.
 */
export function parseMonetaryFilterInput(raw: string): SignedScaled4 | null {
  const stripped = raw
    .trim()
    .replace(/^(?:AR\$|ARS|\$)\s*/i, '')
    .replace(/\s*ARS$/i, '')
    .replace(/\s+/g, '');
  if (!stripped) {
    return null;
  }

  let sign = '';
  let body = stripped;
  if (body.startsWith('+') || body.startsWith('-')) {
    sign = body.slice(0, 1);
    body = body.slice(1);
  }
  if (!body) {
    return null;
  }

  const hasDot = body.includes('.');
  const hasComma = body.includes(',');

  let normalized = body;
  if (hasDot && hasComma) {
    if (body.lastIndexOf(',') > body.lastIndexOf('.')) {
      normalized = body.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = body.replace(/,/g, '');
    }
  } else if (hasComma) {
    const commaCount = body.split(',').length - 1;
    normalized = commaCount === 1 ? body.replace(',', '.') : body.replace(/,/g, '');
  } else if (hasDot) {
    const dotCount = body.split('.').length - 1;
    if (dotCount > 1) {
      normalized = body.replace(/\./g, '');
    }
  }

  return parseSignedScaled4(`${sign}${normalized}`);
}

export function compareSignedScaled4(
  a: SignedScaled4 | null,
  b: SignedScaled4 | null,
): number {
  if (a === null && b === null) {
    return 0;
  }
  if (a === null) {
    return -1;
  }
  if (b === null) {
    return 1;
  }
  if (a.negative !== b.negative) {
    return a.negative ? -1 : 1;
  }
  const magnitude = compareUnsignedDigitStrings(a.digits, b.digits);
  return a.negative ? -magnitude : magnitude;
}

export function formatScaled4AsCurrency(
  scaled: SignedScaled4,
  currencyPrefix = '$\u00A0',
): string {
  const rounded = addUnsignedDigitStrings(scaled.digits, '50');
  const centsStr = rounded.length > 2 ? rounded.slice(0, -2) : '0';
  const padded = centsStr.padStart(3, '0');
  const whole = stripLeadingZeros(padded.slice(0, -2));
  const cents = padded.slice(-2);
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const isZero = whole === '0' && cents === '00';
  const sign = scaled.negative && !isZero ? '-' : '';
  return `${sign}${currencyPrefix}${groupedWhole},${cents}`;
}

export function formatExactCurrencyArs(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  const parsed = parseSignedScaled4(value);
  if (!parsed) {
    return String(value);
  }
  return formatScaled4AsCurrency(parsed);
}
