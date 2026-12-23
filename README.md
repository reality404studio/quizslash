# 퀴즈슬래시

둘 중 **정답 하나를 베는** 퀴즈 게임. 내 문제를 넣어서 웹, VR, MR로 할 수 있습니다.

**[게임 하기](https://quizslash.reality404studio.workers.dev/)** · **[내 문제 넣는 법](https://quizslash.reality404studio.workers.dev/guide.html)** · **[문제 만들기 스킬](https://quizslash.reality404studio.workers.dev/downloads/quizslash-skill.zip)**

| 스터드 랜드 | 하늘 섬 | 슬래시 아레나 |
| --- | --- | --- |
| ![](assets/guide/studs.jpg) | ![](assets/guide/sky.jpg) | ![](assets/guide/arena.jpg) |

## 내 문제로 바꾸기

```json
{
  "title": "우리 반 역사 퀴즈",
  "questions": [
    { "q": "거북선을 이끈 장군은?", "answer": "이순신", "wrong": "강감찬", "tip": "없어도 돼요" }
  ]
}
```

이런 파일을 게임의 **문제 바꾸기**에 올리면 됩니다. 코드를 고칠 필요가 없고, 파일은 브라우저 안에서만 읽습니다.

직접 쓰기 귀찮다면 `skills/quizslash`를 AI 에이전트의 스킬 폴더에 넣고 "초등학교 4학년 수준 연산 문제 만들어줘"라고 하세요. 파일을 만들어 주면 게임에 올리면 됩니다.

## 하는 법

- **웹**: 마우스나 손가락으로 긋거나, ←/→ 키로 고릅니다.
- **VR / MR**: 맨손이나 컨트롤러로 벱니다. 방아쇠나 손가락 집기로 시작합니다.
- **속도**: 기본, 약간 빠르게, 매우 빠르게. 시작 전에 웹 화면이나 헤드셋 왼쪽 표지판에서 고릅니다.
- **나가기**: 웹은 오른쪽 위 "그만하기"나 Esc. 헤드셋은 오른쪽 표지판에 칼을 1초쯤 대고 있으면 됩니다.
- 연습 2문제 뒤 최대 2분. 문제판 아래 막대가 다 줄면 끝납니다. 연속으로 맞히면 점수가 커지고, 막판에는 1.3배 빨라집니다.

## 내 컴퓨터에서 돌리기

Node 22 이상만 있으면 됩니다. 설치할 패키지는 없습니다. three.js는 CDN에서 불러옵니다.

```sh
npm run dev    # http://localhost:8090/
npm test
```

빌드가 없는 정적 사이트라 폴더를 그대로 HTTPS 주소에 올리면 됩니다. VR과 MR은 HTTPS(또는 localhost)에서만 열립니다.

## 코드 지도

| 파일 | 맡은 일 |
| --- | --- |
| `src/pack.js` | 문제 파일 읽기와 검사, 링크로 보내기 |
| `src/rules.js` | 점수, 시간, 칼날 판정. three.js를 모른다 |
| `src/main.js` | 화면, 헤드셋, 입력 |
| `src/blocks.js` | 선택지 블록, 잘린 조각, 칼 |
| `src/maps/` | 맵. 파일을 만들고 `index.js`에 더하면 고를 수 있다 |
| `src/bricks.js`, `src/soft.js` | 맵을 쌓는 도구: 돌기 블록, 둥근 섬과 구름 |
| `src/finish.js` | 마감 셰이더 |
| `skills/quizslash/` | 문제 만들기 스킬. 고친 뒤 `npm run skill` |

맵을 만들 때 지키는 것 하나: **배경은 문제보다 튀지 않습니다.** 먼 것은 흐리게 두고, 문제판 앞으로 아무것도 지나가지 않게 합니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 함께 든 것은 원래 라이선스를 따릅니다.

- 글꼴 나눔고딕 Bold: [SIL OFL 1.1](assets/fonts/OFL.txt)
- 나무, 버섯, 꽃, 바위 모델: [Kenney Nature Kit](assets/kenney-nature/README.md), CC0

로블록스와 관계없는 독립 작품이며 로블록스의 에셋을 쓰지 않았습니다.
