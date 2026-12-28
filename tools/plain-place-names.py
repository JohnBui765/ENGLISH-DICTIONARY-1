"""Writes Vietnamese place names in plain English spelling in entry files (STYLE rule 6).

  python3 -I tools/plain-place-names.py data-src/entries/*.json
Prints any word with Vietnamese letters left over.
"""
import re, sys
MAP = {'Hà Nội': 'Hanoi', 'Hồ Chí Minh': 'Ho Chi Minh', 'Đà Nẵng': 'Da Nang', 'Hội An': 'Hoi An', 'Đà Lạt': 'Da Lat',
       'Huế': 'Hue', 'Tết': 'Tet', 'Cần Thơ': 'Can Tho', 'Vũng Tàu': 'Vung Tau', 'Phú Quốc': 'Phu Quoc', 'Sài Gòn': 'Saigon',
       'Hạ Long': 'Ha Long', 'Hải Phòng': 'Hai Phong', 'Nha Trang': 'Nha Trang', 'Mũi Né': 'Mui Ne', 'Sa Pa': 'Sapa',
       'phở': 'pho', 'bánh mì': 'banh mi', 'áo dài': 'ao dai', 'đồng': 'dong', 'Bến Thành': 'Ben Thanh', 'Côn Đảo': 'Con Dao'}
VI = re.compile('[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹĐ]', re.I)
for path in sys.argv[1:]:
    s = open(path, encoding='utf-8').read()
    n = 0
    for a, b in MAP.items():
        n += s.count(a)
        s = s.replace(a, b)
    open(path, 'w', encoding='utf-8').write(s)
    left = sorted({w for w in re.findall(r'[\w’\']+', s) if VI.search(w)})
    print(f'{path}: {n} replaced' + (f'; left: {", ".join(left)}' if left else ''))
