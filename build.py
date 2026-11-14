#!/usr/bin/env python3
"""coach-studio.html (단일 시연 파일) -> 코치용 / 고객용 두 페이지 + 안내 페이지.

- coach.html : 코치 콘솔 기본. 역할 전환 버튼 숨김.
- client.html: 고객 페이지 기본. 역할 전환 버튼 숨김.
- index.html: 두 페이지로 가는 안내 페이지.

원본 파일은 건드리지 않는다. 같은 origin이면 localStorage가 공유돼
두 페이지가 같은 데이터를 본다(같은 브라우저 기준).
"""
import pathlib
import sys

SRC = pathlib.Path.home() / "workspace/user/files/coach-studio.html"
OUT = pathlib.Path(__file__).resolve().parent

HIDE_SWITCH = "<style>.role-switch{display:none!important}</style>\n</head>"


def build(source: str, *, role: str, page: str, title: str) -> str:
    out = source
    # 1) 제목
    old_title = "<title>stride — 연결되는 코칭 스튜디오</title>"
    assert out.count(old_title) == 1, "title anchor not found exactly once"
    out = out.replace(old_title, f"<title>{title}</title>")
    # 2) 역할 전환 버튼 숨김 (두 페이지로 분리했다는 것을 UI로 고정)
    assert out.count("</head>") == 1
    out = out.replace("</head>", HIDE_SWITCH, 1)
    # 3) 기본 역할/페이지
    old_ui = "const ui={role:'coach',page:'dashboard',"
    assert out.count(old_ui) == 1, "ui anchor not found exactly once"
    out = out.replace(old_ui, f"const ui={{role:'{role}',page:'{page}',", 1)
    return out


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
    source = SRC.read_text(encoding="utf-8")
    coach = build(source, role="coach", page="dashboard", title="stride — 코치 콘솔")
    client = build(source, role="client", page="home", title="stride — 고객 페이지")
    (OUT / "coach.html").write_text(coach, encoding="utf-8")
    (OUT / "client.html").write_text(client, encoding="utf-8")
    (OUT / "index.html").write_text(index_page(), encoding="utf-8")
    for name in ("coach.html", "client.html", "index.html"):
        p = OUT / name
        print(name, p.stat().st_size, "bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
