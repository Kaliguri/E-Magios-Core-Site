# -*- coding: utf-8 -*-
"""
Rebuild the rule chapters of the Player's Handbook from the Obsidian Vault.

Only the text between the chapter heading and the chapter navigation is replaced,
so the page frame stays as it was.

Usage (from the repository root):
    python scripts/parsing/build_phb.py ["path to the E'Magios Core folder"]
"""
import re
import sys
from pathlib import Path

VAULT = Path(sys.argv[1] if len(sys.argv) > 1 else "../Obsidian-Vault/E'Magios Core")
BOOK = VAULT / "E'Magios Core - 01. Player's Handbook"
PAGES = Path('apps/web/public/phb')

# The combat chapter: name of the note -> anchor on the page.
COMBAT = {
    'Уровень': 'level',
    'Аркана': 'arcana',
    'Здоровье': 'health',
    'Воля': 'will',
    'Уклонение': 'evasion',
    'Уровни Повреждений': 'damage-levels',
    'Стойкость': 'fortitude',
    'Защита': 'protection',
    'Бонус к Попаданию': 'hit-bonus',
    'Спасбросок': 'saving-throw',
    'Бонус к Наложению': 'effect-bonus',
    'Критический Успех': 'critical-success',
    'Сопротивление': 'resistance',
    'Уязвимость': 'vulnerability',
    'Действие': 'actions-per-turn',
    'Реакция': 'reactions',
    'Концентрация': 'concentration',
    'Серия Атак': 'attacking-actions',
    'Командная Атака': 'team-attack',
    'Правило Наибольшего Значения': 'highest-value',
}

CHAPTERS = {
    'creation': '02. Создание Персонажа',
    'stats': '03. Характеристики',
    'study-spells': '04. Учебные Заклинания',
    'metamagic': '07. Метамагия',
    'abstract-categories': '08. Абстрактные Категории',
    'critical-success': '12. Критический Успех',
    'leveling': '15. Повышение уровня',
}

# Start of a heading -> anchor other pages link to.
ANCHORS = {
    'Таблица 1.': 'magic-art',
    'Таблица 2.': 'combat-stats',
    'Таблица 3.': 'magic-mastery',
    'Таблица 4.': 'personality-skills',
    'Масштаб': 'scale',
    'Повышение магического мастерства': 'leveling-rules',
}

# Start of the link target -> page.
LINKS = [
    ('03. Характеристики#Таблица 1', 'stats.html#magic-art'),
    ('03. Характеристики#Таблица 2', 'stats.html#combat-stats'),
    ('02. Характеристики#Таблица 2', 'stats.html#combat-stats'),
    ('03. Характеристики#Таблица 3', 'stats.html#magic-mastery'),
    ('03. Характеристики#Таблица 5', 'stats.html#personality-skills'),
    ('03. Характеристики', 'stats.html'),
    ('02. Школы Магии', '../spellbook/schools.html'),
    ('044. Создание Заклинания', '../spellbook/spell-creation.html'),
    ('04. Учебные Заклинания', 'study-spells.html'),
    ('08. Учебные заклинания', 'study-spells.html'),
    ('05. Фирменные Заклинания', 'signature-spells.html'),
    ('09. Фирменные заклинания', 'signature-spells.html'),
    ('10. Спонтанные заклинания', 'spontaneous-spells.html'),
    ('07. Метамагия', 'metamagic.html'),
    ('08. Абстрактные Категории#Масштаб', 'abstract-categories.html#scale'),
    ('08. Абстрактные Категории', 'abstract-categories.html'),
    ('10. Компоненты Боевой Системы', 'combat.html'),
    ('11 Базовые действия', 'actions.html'),
    ('14. Архетипы', 'archetypes.html'),
    ('15. Повышение уровня', 'leveling.html'),
    ('00. Содержание', '../craftbook/intro.html'),
    ('Базовое Действие - Создание Метамагии', 'metamagic.html'),
]
ENTITIES = {
    'Тип Действия - ': 'action-types',
    'Навык Магии - ': 'skills',
    'Навык Личности - ': 'skills',
}


def href(target):
    if target.startswith("E'Magios Core - "):
        target = target.split('/', 1)[1]
    name = target.removeprefix('Компонент Боевой Системы - ')
    if name != target:
        return f'combat.html#{COMBAT[name]}'
    for prefix, tab in ENTITIES.items():
        if target.startswith(prefix):
            slug = target[len(prefix):].lower().replace(' ', '-')
            return f'../db.html?tab={tab}&amp;detail={slug}'
    for prefix, page in LINKS:
        if target.startswith(prefix):
            return page
    raise SystemExit(f'No page for the link: {target}')


def inline(text):
    text = text.replace('\\|', '|')
    text = re.sub(
        r'\[\[([^\]|]+)\|([^\]]+)\]\]', lambda m: f'<a href="{href(m[1])}">{m[2]}</a>', text
    )
    text = re.sub(r' \[Spellbook\]', '', text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    return text.replace('**', '')


def cells(line):
    return [c.strip() for c in re.split(r'(?<!\\)\|', line.strip())[1:-1]]


def heading(level, text):
    text = text.replace('**', '').strip()
    anchor = next((a for start, a in ANCHORS.items() if text.startswith(start)), None)
    return f'<h{level}{f" id={chr(34)}{anchor}{chr(34)}" if anchor else ""}>{text}</h{level}>'


def convert(md, title):
    """Markdown of one note as HTML lines; the heading that repeats the title is dropped."""
    out, para, items, kind = [], [], [], 'ul'

    def flush():
        nonlocal para, items
        if para:
            out.append(f'<p>{"<br>".join(inline(p) for p in para)}</p>')
        if items:
            out.append(f'<{kind}>')
            out.extend(f'  <li>{inline(i)}</li>' for i in items)
            out.append(f'</{kind}>')
        para, items = [], []

    lines = md.replace('\r\n', '\n').split('\n')
    n, gap = 0, False
    while n < len(lines):
        line = lines[n].strip()
        n += 1
        head = re.match(r'(#+) (.+)', line)
        item = re.match(r'(?:-|\d+\.) (.+)', line)
        if line.startswith('___'):
            break
        if not line:
            # A blank line between two items does not end the list.
            gap = bool(items)
            if para:
                flush()
            continue
        elif line == '---':
            flush()
        elif head:
            flush()
            if head[2].strip() != title:
                out.append(heading(max(2, len(head[1]) if len(head[1]) < 4 else 2), head[2]))
        elif line.startswith('|'):
            flush()
            rows = [cells(line)]
            while n < len(lines) and lines[n].startswith('|'):
                rows.append(cells(lines[n]))
                n += 1
            out.append('<table>')
            names = ''.join(f'<th>{inline(c.replace("**", ""))}</th>' for c in rows[0])
            out.append(f'  <thead><tr>{names}</tr></thead>')
            out.append('  <tbody>')
            out.extend(
                '    <tr>' + ''.join(f'<td>{inline(c)}</td>' for c in row) + '</tr>'
                for row in rows[2:]
            )
            out.extend(['  </tbody>', '</table>'])
        elif item:
            if para:
                flush()
            kind = 'ul' if line.startswith('-') else 'ol'
            items.append(item[1])
        elif items and not gap:
            items[-1] += ' ' + line
        elif not line.startswith('**Кратко:**'):
            if items:
                flush()
            para.append(line)
        gap = False
    flush()
    return out


def combat():
    out = []
    for name, anchor in COMBAT.items():
        md = (BOOK / f'Компонент Боевой Системы - {name}.md').read_text(encoding='utf-8')
        title = re.search(r'^## (.+)$', md, re.M)[1].strip()
        out += [f'<h2 id="{anchor}">{title}</h2>', *convert(md, title), '']
    return out


def write(page, body):
    path = PAGES / f'{page}.html'
    old = path.read_bytes().decode('utf-8')
    text = '\n'.join(('        ' + line).rstrip() for line in body).rstrip()
    new, count = re.subn(
        r'(</h1>).*?(\s*(?:<!-- Chapter Navigation -->\s*)?<div class="chapter-navigation">)',
        lambda m: f'{m[1]}\n\n{text}\n{m[2].replace(chr(13), "")}',
        old.replace('\r\n', '\n'),
        count=1,
        flags=re.S,
    )
    if count != 1:
        raise SystemExit(f'No chapter body in {path}')
    path.write_bytes((new.replace('\n', '\r\n') if '\r\n' in old else new).encode('utf-8'))
    print(f'{page}: {len(text)} characters')


write('combat', combat())
for page, note in CHAPTERS.items():
    title = re.search(r'<h1>(.+?)</h1>', (PAGES / f'{page}.html').read_text(encoding='utf-8-sig'))[1]
    write(page, convert((BOOK / f'{note}.md').read_text(encoding='utf-8'), title))
