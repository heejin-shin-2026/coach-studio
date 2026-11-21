#!/usr/bin/env python3
"""최신 coach.html / client.html 업로드본을 프로젝트로 동기화한다.

2026-11-21부터 두 페이지는 단일 파일에서 나누는 방식이 아니라,
각자 PAGE_ROLE('coach' / 'client')로 역할이 고정된 별도 파일로 유지된다.
코치 페이지의 "고객 화면" 버튼은 client.html을 새 탭으로 연다.

사용법: 새 파일을 ~/workspace/user/files/ 에 올린 뒤
    python3 build.py
를 실행하면 이 디렉터리의 coach.html / client.html이 교체되고
index.html(안내 페이지)이 다시 만들어진다.
"""
import hashlib
import pathlib
import sys

UPLOADS = pathlib.Path.home() / "workspace/user/files"
OUT = pathlib.Path(__file__).resolve().parent

FILES = (("coach.html", "coach"), ("client.html", "client"))


def sha256(path: pathlib.Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def index_page() -> str:
    return """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>stride — 코칭 스튜디오</title>
<style>
body{margin:0;background:#f6f7f3;color:#263b31;font-family:Pretendard,"Noto Sans KR",-apple-system,"Segoe UI","Malgun Gothic",sans-serif}
.wrap{max-width:720px;margin:0 auto;padding:64px 20px}
h1{font-size:30px;letter-spacing:-1px;margin:0 0 8px}
p{color:#7d8976;line-height:1.8;font-size:14px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:28px}
a.card{display:block;background:#fff;border:1px solid #e3e8dd;border-radius:17px;padding:24px;text-decoration:none;color:#263b31}
a.card:hover{border-color:#bdcdb0;background:#f1f5ec}
a.card b{display:block;font-size:17px;margin-bottom:6px}
a.card span{font-size:12px;color:#7d8976;line-height:1.7}
.note{margin-top:22px;font-size:12px;color:#8d9c7b;line-height:1.9}
@media(max-width:640px){.cards{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
<h1>stride. 코칭 스튜디오</h1>
<p>코치와 고객이 같은 데이터를 보며 코칭 여정을 이어가는 페이지입니다.</p>
<div class="cards">
<a class="card" href="./coach.html"><b>코치 콘솔</b><span>오늘 할 일, 고객 관리, 일정, 문의·FAQ, 문자·이력을 확인합니다.</span></a>
<a class="card" href="./client.html"><b>고객 페이지</b><span>예약, 사전 설문, 버크만 검사 완료 알림, 문의를 진행합니다.</span></a>
</div>
<p class="note">지금은 시연 단계입니다. 입력한 내용은 이 브라우저에만 저장되고, 다른 기기와는 공유되지 않습니다. 실제 고객 데이터가 들어가기 전에는 백엔드 연결 단계에서 접근 방식을 다시 정합니다.</p>
</div>
</body>
</html>
"""


def main() -> int:
    keys = set()
    for name, role in FILES:
        src = UPLOADS / name
        assert src.exists(), f"missing upload: {src}"
        text = src.read_text(encoding="utf-8")
        assert f"PAGE_ROLE='{role}'" in text, f"{name}: PAGE_ROLE='{role}' not found"
        for line in text.splitlines():
            if "STORAGE_KEY=" in line:
                keys.add(line.strip())
        dest = OUT / name
        dest.write_text(text, encoding="utf-8")
        print(name, dest.stat().st_size, "bytes", sha256(dest)[:12])
    assert len(keys) == 1, f"storage keys differ between pages: {keys}"
    print("shared storage key:", next(iter(keys)))
    (OUT / "index.html").write_text(index_page(), encoding="utf-8")
    print("index.html", (OUT / "index.html").stat().st_size, "bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
