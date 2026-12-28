/**
 * Deterministic fixed-point decimal arithmetic (scale 10^6 internally)
 * Avoids IEEE-754 floating-point drift in official admission index calculations.
 */
const INTERNAL_SCALE = 1_000_000n;

export class DecimalMath {
  static toScaled(value: number | string): bigint {
    const str = typeof value === 'number' ? value.toFixed(6) : value.trim();
    if (!/^-?\d+(\.\d+)?$/.test(str)) {
      throw new Error(`Invalid numeric value for decimal calculation: ${str}`);
    }
    const negative = str.startsWith('-');
    const unsigned = negative ? str.slice(1) : str;
    const [wholePart, fracPart = ''] = unsigned.split('.');
    const paddedFrac = (fracPart + '000000').slice(0, 6);
    const scaled = BigInt(wholePart) * INTERNAL_SCALE + BigInt(paddedFrac);
    return negative ? -scaled : scaled;
  }

  static add(a: number | string, b: number | string): number {
    return DecimalMath.fromScaled(DecimalMath.toScaled(a) + DecimalMath.toScaled(b));
  }

  static sub(a: number | string, b: number | string): number {
    return DecimalMath.fromScaled(DecimalMath.toScaled(a) - DecimalMath.toScaled(b));
  }

  static mul(a: number | string, b: number | string): number {
    const res = (DecimalMath.toScaled(a) * DecimalMath.toScaled(b)) / INTERNAL_SCALE;
    return DecimalMath.fromScaled(res);
  }

  static div(a: number | string, b: number | string): number {
    const denom = DecimalMath.toScaled(b);
    if (denom === 0n) {
      throw new Error('Division by zero in decimal calculation.');
    }
    const res = (DecimalMath.toScaled(a) * INTERNAL_SCALE) / denom;
    return DecimalMath.fromScaled(res);
  }

  static normalize(obtained: number, maximum: number, target: number): number {
    if (maximum <= 0) {
      throw new Error('Maximum marks must be positive for normalization.');
    }
    const scaled =
      (DecimalMath.toScaled(obtained) * DecimalMath.toScaled(target)) /
      DecimalMath.toScaled(maximum);
    return DecimalMath.fromScaled(scaled);
  }

  static round(value: number, scale = 4, mode: 'NONE' | 'HALF_UP' | 'HALF_EVEN' = 'HALF_UP'): number {
    if (mode === 'NONE') {
      return Number(value.toFixed(Math.min(scale, 6)));
    }
    const factor = Math.pow(10, scale);
    const shifted = value * factor;
    if (mode === 'HALF_EVEN') {
      const floor = Math.floor(shifted);
      const diff = shifted - floor;
      if (Math.abs(diff - 0.5) < 1e-9) {
        return (floor % 2 === 0 ? floor : floor + 1) / factor;
      }
      return Math.round(shifted) / factor;
    }
    return Math.round(shifted + Number.EPSILON) / factor;
  }

  private static fromScaled(scaled: bigint): number {
    const negative = scaled < 0n;
    const abs = negative ? -scaled : scaled;
    const whole = abs / INTERNAL_SCALE;
    const frac = (abs % INTERNAL_SCALE).toString().padStart(6, '0');
    const num = Number(`${negative ? '-' : ''}${whole}.${frac}`);
    return num;
  }
}
