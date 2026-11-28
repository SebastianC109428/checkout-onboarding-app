import { formatCOP } from './format';

describe('formatCOP', () => {
  it('formats cents as Colombian pesos without decimals', () => {
    const text = formatCOP(18_990_000).replace(/\s/g, ' ');
    expect(text).toMatch(/189\.900/);
    expect(text).toContain('$');
  });

  it('rounds partial pesos', () => {
    expect(formatCOP(150)).toMatch(/2/);
  });
});
