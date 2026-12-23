# 이게 왜 SSR

모르는 사람 셋이 60초씩 나눠 만든 카드를 뽑는 놀이터. https://harusal2.github.io/why-ssr/
빌드 과정 없이 브라우저가 바로 읽는 ES 모듈이고, 서버는 Supabase(Postgres 함수) 하나입니다.

## 구조

```
index.html        화면 틀과 글        css/style.css   모양
js/app.js         화면: 뽑기·만들기·도감·창
js/api.js         서버 창구, 오류 문구   js/demo.js      서버가 없을 때 혼자 도는 가짜 서버
js/card.js        카드 그리기(화면과 저장 이미지가 같은 함수)
js/config.js      Supabase 주소와 공개 키
js/samples.js     견본 카드 (tools/seed.mjs 가 만듦)
admin.html        신고된 카드 보기, 숨기기, 사람 막기, 사이트 닫기 (js/admin.js)
sql/01_server.sql 표·규칙·함수 전부    sql/02_samples.sql 견본 넣기
test/             진짜 Postgres 로 서버 규칙 시험
```

## 처음 연결하기

1. Supabase 프로젝트를 만들고 SQL 편집기에서 `sql/01_server.sql`, `sql/02_samples.sql` 을 차례로 실행합니다.
2. 관리자 열쇠를 정합니다. 12자 이상, 다른 곳에 안 쓰는 긴 값으로. 저장소에는 적지 않습니다.
   `update ssr.config set admin = sha256(convert_to('여기에 열쇠', 'UTF8')) where one;`
3. `js/config.js` 에 프로젝트 주소와 **공개 키**(`sb_publishable_…`)를 적습니다. `sb_secret_…`, `service_role` 키는 넣지 않습니다.

## 자주 고칠 일

- **확률**: `sql/01_server.sql` 의 `ssr.roll` (맛보기는 `js/demo.js` 의 `ODDS`)
- **처음 주는 뽑기권**: `ssr.players.tickets` 기본값. 이미 만든 뒤에는 `alter table ssr.players alter tickets set default 10;`
- **막을 말**: 관리 화면에서 추가
- **1분에 몇 번까지**: 각 함수의 `limit_rate`
- **그림 주제**: `js/app.js` 의 `TOPIC`
- **글자 수**: `index.html` 의 `maxlength` 와 SQL 의 `clean(…, 길이)` 를 함께

고친 뒤 올리기 전에 `npm run stamp` 를 한 번 돌립니다. 파일 주소에 새 버전이 붙어서 손님 브라우저가 옛 파일을 섞어 쓰지 않습니다.

`npm i` 뒤에 `npm test` 로 서버 규칙을, `npm run dev` 로 시험용 DB가 붙은 사이트를 볼 수 있습니다.
