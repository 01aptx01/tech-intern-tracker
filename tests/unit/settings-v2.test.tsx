// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/frontend/components/providers/theme-provider';
import {
  escapeCsvCell,
  ExcelSettingsView,
} from '@/frontend/components/settings/excel-settings-view';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('escapeCsvCell formula injection protection', () => {
  it.each([
    ['=1+1', '"\'=1+1"'],
    ['+cmd|\' /C calc\'!A0', '"\'+cmd|\' /C calc\'!A0"'],
    ['-2+3', '"\'-2+3"'],
    ['@SUM(1+1)', '"\'@SUM(1+1)"'],
    ['\t=1+1', '"\'\t=1+1"'],
    ['\r+1', '"\'\r+1"'],
    ['  =HYPERLINK("https://evil.test")', '"\'  =HYPERLINK(""https://evil.test"")"'],
  ])('neutralizes dangerous CSV value %j', (input, expected) => {
    expect(escapeCsvCell(input)).toBe(expected);
  });

  it('escapes quotes and formats normal values safely', () => {
    expect(escapeCsvCell('Agoda "Bangkok"')).toBe('"Agoda ""Bangkok"""');
    expect(escapeCsvCell(['Frontend', 'Backend'])).toBe('"Frontend; Backend"');
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell('Safe note')).toBe('"Safe note"');
  });
});

describe('ExcelSettingsView v2', () => {
  it('displays connection metadata, triggers sync, and switches theme cards', async () => {
    const user = userEvent.setup();
    const onSync = vi.fn();

    render(
      <ThemeProvider>
        <ExcelSettingsView
          sourceFileName="internships.xlsx"
          sourceType="excel"
          recordCount={12}
          records={[]}
          lastSyncedAt="2026-12-25T09:00:00.000Z"
          lastBackupAt={null}
          syncStatus="synced"
          locked={false}
          busy={false}
          syncing={false}
          conflict={null}
          onSync={onSync}
          onRetryLock={vi.fn()}
          onResolveConflict={vi.fn(async () => undefined)}
          onDismissConflict={vi.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText(/internships\.xlsx/)).toBeInTheDocument();
    expect(screen.getByText(/12 บริษัท/)).toBeInTheDocument();
    expect(screen.getByText('● ซิงก์ปกติ')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /ซิงก์ตอนนี้/ }));
    expect(onSync).toHaveBeenCalledOnce();

    const darkRadio = screen.getByRole('radio', { name: /ธีมมืด/ });
    const lightRadio = screen.getByRole('radio', { name: /ธีมสว่าง/ });
    await user.click(darkRadio);
    expect(darkRadio).toBeChecked();
    expect(localStorage.getItem('tracker-theme')).toBe('dark');

    await user.click(lightRadio);
    expect(lightRadio).toBeChecked();
    expect(localStorage.getItem('tracker-theme')).toBe('light');
  });
});
