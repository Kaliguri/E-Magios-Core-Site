import { describe, expect, it } from 'vitest';
import { renderLegacyTextHtml } from './LegacyText';

describe('renderLegacyTextHtml', () => {
  it('adds no line breaks between table tags', () => {
    const table = '<table>\n<tbody>\n<tr>\n<td>1</td>\n</tr>\n</tbody></table>';
    expect(renderLegacyTextHtml(`a\nb\n${table}`)).toBe(
      'a<br>b<br><table><tbody><tr><td>1</td></tr></tbody></table>',
    );
  });
});
