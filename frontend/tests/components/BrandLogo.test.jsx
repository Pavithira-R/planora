import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import BrandLogo from '../../src/components/BrandLogo';
import { APP_NAME } from '../../src/config/brand';

describe('BrandLogo', () => {
  it('shows the app name', () => {
    render(<BrandLogo />);

    expect(APP_NAME).toBe('Planora');
    expect(screen.getByText('Planora')).toBeInTheDocument();
  });

  it('uses the same name as the browser tab title', () => {
    const html = readFileSync(resolve(cwd(), 'index.html'), 'utf8');

    expect(html).toContain(`<title>${APP_NAME}</title>`);
  });
});
