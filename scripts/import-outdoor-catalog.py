"""Extract the supplied table-based PDF into the versioned outdoor catalogue."""
import json
import re
import sys
from pathlib import Path
import pdfplumber


def clean(value):
    value = re.sub(r'(?<=-)\n(?=\w)', '', value or '')
    return re.sub(r'\s+', ' ', value).strip().replace(' ,', ',')


def extract(path):
    families, records = [], []
    family = None
    with pdfplumber.open(path) as pdf:
        for number, page in enumerate(pdf.pages, 1):
            if number > 72:
                break  # Remaining pages contain games and the source bibliography.
            for table in page.find_tables():
                rows = table.extract()
                if not rows or [clean(c) for c in rows[0][:2]] != ['ID', 'Mechanic']:
                    continue
                above = page.crop((0, 0, page.width, table.bbox[1])).extract_text() or ''
                headings = re.findall(r'^(.+?) \((\d+)\)$', above, re.M)
                if headings:
                    name, expected = headings[-1]
                    identifier = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
                    family = {'id': identifier, 'name': name, 'expected': int(expected)}
                    if not any(f['id'] == identifier for f in families):
                        families.append(family)
                assert family, f'No family on page {number}'
                for index, cells in enumerate(rows[1:], 1):
                    values = list(map(clean, cells))
                    if not values[0]:
                        continue
                    assert len(values) == 9 and re.fullmatch(r'[A-Z]+\d+', values[0]), (number, values)
                    code, name, action, props, tests, difficulty, safety, games, source = values
                    source_cell = table.rows[index].cells[-1]
                    links = []
                    for link in page.hyperlinks:
                        if source_cell and link.get('uri') and source_cell[0] <= (link['x0'] + link['x1']) / 2 <= source_cell[2] and source_cell[1] <= (link['top'] + link['bottom']) / 2 <= source_cell[3]:
                            if link['uri'] not in links:
                                links.append(link['uri'])
                    records.append({'id': code, 'name': name, 'categoryId': family['id'], 'description': action, 'props': props, 'tests': tests.split(','), 'difficulty': difficulty, 'safety': safety, 'games': games, 'sourceLabel': source, 'sourceLinks': links, 'page': number})
    assert len(families) == 22, len(families)
    assert len(records) == 575 and len({r['id'] for r in records}) == 575, len(records)
    for family in families:
        actual = sum(r['categoryId'] == family['id'] for r in records)
        assert actual == family['expected'], (family, actual)
    assert all(r['name'] and r['description'] for r in records)
    return {'title': 'Outdoor Game Mechanics Catalog', 'version': '2026-11-12', 'categories': families, 'actions': records}


if __name__ == '__main__':
    result = extract(sys.argv[1])
    target = Path(sys.argv[2])
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"Extracted {len(result['actions'])} mechanics in {len(result['categories'])} families; {sum(bool(r['sourceLinks']) for r in result['actions'])} with source URLs")
