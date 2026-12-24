# 교사 당직 앱 학교 계정 인수인계

현재 운영 주소는 [school-duty-app-alpha.vercel.app](https://school-duty-app-alpha.vercel.app)이고 Vercel은 무료 Hobby 플랜입니다. **학교 담당자의 GitHub 계정에 비공개 저장소를 이전하고 학교 담당자의 Vercel Hobby에 연결하는 방식**을 우선 검토합니다. Firebase는 기존 `school-duty-app` 프로젝트의 관리 권한과 결제를 학교에 넘깁니다. 기존 웹 주소와 Firebase 프로젝트를 유지하면 교직원은 당직 이력, 교환 기록, 푸시 등록을 이어서 사용할 수 있습니다. 공휴일 API 키는 학교 관리 계정으로 새로 발급합니다.

## 학교에 보낼 준비 요청문

**제목 — 교사 당직 앱 학교 계정 이전을 위한 준비 요청**

제가 관리해 온 교사 당직 앱을 퇴사 전에 학교 관리로 이전하려고 합니다. 교직원이 지금처럼 같은 주소에서 당직표와 알림을 사용할 수 있도록, 아래 항목을 준비해 주시면 제가 이전과 확인을 진행하겠습니다.

| 준비할 항목 | 학교에서 회신할 내용 |
| --- | --- |
| **GitHub 계정** | 학교 담당자가 관리할 GitHub 사용자 이름. 담당자의 학교 이메일을 계정에 등록하고 비공개 저장소 이전을 수락해 주세요. 초기 등록 스크립트에도 교직원 명단이 들어 있습니다. |
| **Vercel 계정** | 학교 담당자가 학교 이메일로 사용할 Vercel 계정과 Hobby 팀 이름. 위 GitHub 계정을 Vercel 로그인 연결에 등록할 수 있게 준비해 주세요. |
| **Google Cloud/Firebase** | 학교 관리 Google 계정의 이메일, 학교 Cloud Billing 관리자 또는 결제계정 ID, 기존 Firebase 프로젝트를 인수할 수 있는지 여부. 학교 Google Cloud 조직이나 지정 폴더에 편입해야 한다면 조직 관리자도 알려 주세요. |
| **공공데이터포털** | 학교가 관리하는 계정 또는 부서 담당자로 **한국천문연구원_특일 정보** Open API 활용 신청 후 발급 완료 여부. 인증키는 학교가 승인한 비밀 공유 수단으로 전달하거나 작업 시 직접 입력해 주세요. [활용 신청 페이지](https://www.data.go.kr/data/15012690/openapi.do) |
| **인수 후 연락처** | `/admin`에서 명단과 일정을 관리할 담당 부서, 결제·장애 알림을 받을 학교 메일, 계정 복구를 담당할 학교 관리자. 개발 후임자 없이도 일상 운영은 웹 화면에서 할 수 있습니다. |

계정 사용자 이름과 담당자 연락처를 회신해 주세요. 학교 담당자가 본인 계정으로 이전을 수락하고, Google Cloud 결제는 학교 관리자가 콘솔에서 직접 연결하면 됩니다. 이전 후 학교 계정으로 접속과 주요 기능을 확인한 뒤 제 개인 권한을 정리하겠습니다.

## Vercel 무료 플랜 조건

- Hobby에서 비공개 GitHub 저장소를 자동 배포하려면 **학교 담당자의 GitHub 사용자 계정이 저장소를 소유**하고, **같은 담당자가 Vercel Hobby의 소유자**여야 합니다. 이 담당자의 GitHub 계정을 Vercel에 연결하고, 학교 담당자가 작성한 커밋으로 자동 배포를 확인합니다. 학교 명의로 표시하더라도 저장소 소유자가 GitHub **Organization**이면 비공개 저장소의 Vercel 자동 배포에는 Pro 이상이 필요합니다. [Vercel Git 연결](https://vercel.com/docs/git#using-hobby-teams)
- Hobby 약관은 개인 또는 비상업적 사용을 허용합니다. 교내 당직 앱의 이용 형태가 이 조건에 해당하면 Hobby를 계속 사용할 수 있습니다. GitHub와 Vercel은 사용자별 로그인으로 관리합니다. [Vercel 이용약관](https://vercel.com/legal/terms), [GitHub 이용약관](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)
- Firebase Cloud Functions의 Blaze 결제 연동은 Vercel 플랜과 별개입니다. 예약 알림과 연간 일정 자동 생성을 유지하려면 학교 Google Cloud 결제 계정을 연결합니다. [Firebase 예약 함수](https://firebase.google.com/docs/functions/schedule-functions)

## 현재 연결과 변경 지점

| 항목 | 확인된 구성 | 기존 프로젝트를 인수할 때 할 일 |
| --- | --- | --- |
| 소스 | [moodang-teacher/school-duty-app](https://github.com/moodang-teacher/school-duty-app), `main` | 저장소를 학교 담당자의 GitHub 사용자 계정으로 이전하고 로컬 `origin`을 새 주소로 변경합니다. 학교 담당자가 Vercel GitHub App에 이 저장소 접근을 허용합니다. [GitHub 이전 안내](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository) |
| 웹 호스팅 | Vercel `school-duty-app`, 현재 Hobby. 운영 도메인 `school-duty-app-alpha.vercel.app`, 운영 배포 `main`의 `cd00ba2` 확인 | 학교 담당자의 Hobby 팀을 대상으로 이전을 확인합니다. 대상 팀에 가입할 수 있으면 프로젝트 이전, 계정 소유자가 다르면 `Claim Deployments` 절차를 확인합니다. 이전 후 `main` 운영 배포, 환경변수 범위, 기존 도메인을 확인합니다. [프로젝트 이전](https://vercel.com/docs/projects/transferring-projects), [계정 간 이전](https://vercel.com/docs/deployments/claim-deployments) |
| DB·인증·푸시 | Firebase 프로젝트 ID `school-duty-app`이 `.firebaserc`와 푸시 서비스 워커에 지정되어 있습니다. 앱은 Firestore 기본 DB, Firebase 익명 인증, FCM 웹 푸시를 사용합니다. | 학교 IAM 권한 및 결제를 연결합니다. 학교 조직 편입이 필요하면 조직 정책과 권한을 확인한 뒤 기존 프로젝트를 편입합니다. 같은 Firebase 프로젝트를 계속 쓰는 경우 기존 웹 설정과 FCM 웹 푸시 키를 사용합니다. [Firebase IAM](https://firebase.google.com/docs/projects/iam/overview), [Google Cloud 프로젝트 편입](https://docs.cloud.google.com/resource-manager/docs/perform-migration), [결제 계정 변경](https://docs.cloud.google.com/billing/docs/how-to/modify-project) |
| 자동 작업 | `functions/index.js`의 Firebase Cloud Functions v2. Node.js 22, 함수 리전 `asia-northeast3` | Firebase 콘솔에서 운영 함수와 Cloud Scheduler를 확인합니다. Functions와 예약 작업 운영을 위해 학교 Cloud Billing에 연결된 Blaze를 유지하고 비용 알림을 학교 메일에 연결합니다. [Firebase 예약 함수](https://firebase.google.com/docs/functions/schedule-functions) |
| 공휴일 API | 공공데이터포털 특일 정보 `getRestDeInfo`, Firebase Secret `HOLIDAY_API_KEY` | 학교 키를 Firebase Secret에 입력하고 `fetchNextYearHolidays`, `manualFetchHolidays`를 재배포합니다. `NEXT_PUBLIC_HOLIDAY_API_KEY`는 예제 파일에만 남아 있습니다. [특일 정보 API](https://www.data.go.kr/data/15012690/openapi.do), [Firebase Secret 변경 절차](https://firebase.google.com/docs/functions/config-env#managing_secrets) |
| 관리자 PIN | Firebase Secret `ADMIN_PIN`. `/admin`에서 교사 명단을 변경할 때 `manageTeacher`가 확인합니다. | 학교에서 새 PIN을 정해 Firebase Secret에 입력하고 `manageTeacher`를 재배포합니다. 새 PIN은 학교 비밀번호 관리 도구에 보관합니다. |
| 버전 API | Vercel에서 앱과 함께 배포되는 `/api/version` | 별도 API 계정이나 발급 키는 필요 없습니다. 운영 배포가 새 커밋을 반영하는지 확인할 때 함께 점검합니다. |

Vercel의 운영 주소·플랜·배포 커밋은 조회로 확인했습니다. Firebase의 라이브 IAM·결제·배포 함수·Secret은 기존 CLI 인증이 만료되어 확인하지 못했습니다. 위 Firebase 구성과 예약 시간은 저장소 기준이며, 이전 시작 시 학교 계정과 기존 관리 계정에서 대조해야 합니다.

## 퇴사 전에 진행할 순서

1. **접근과 백업 확보.** 이전을 수락할 학교 GitHub·Vercel 계정을 확인합니다. 학교 계정이 Firebase 및 Google Cloud 콘솔에서 프로젝트를 관리할 수 있게 하고 학교 계정으로 직접 접속해 확인합니다. 운영 설정과 Firestore 백업을 학교 관리 위치에 보관합니다. 백업은 교사 정보와 푸시 토큰을 포함할 수 있으므로 학교 관리자만 접근할 수 있게 합니다.
2. **Firebase 결제 이전.** 기존 프로젝트의 결제 연결을 학교 Cloud Billing 계정으로 변경하고 Blaze 및 예약 작업 상태를 확인합니다. 학교 조직 편입이 필요하면 정책과 서비스 계정 권한을 함께 점검합니다. 기존 개인 결제는 학교 결제 연결이 확인된 뒤 정리합니다.
3. **GitHub·Vercel 이전.** 학교 담당자가 GitHub 저장소 이전과 Vercel 프로젝트 이전을 수락합니다. Vercel에서 학교 계정이 소유한 GitHub 저장소와 `main`을 연결합니다. 학교 담당자가 작성한 커밋으로 배포가 되는지 확인하고 기존 URL을 교직원 기기에서 엽니다. Vercel의 직접 이전이 어려워 새 프로젝트를 만들 경우 기존 주소를 새 프로젝트에 연결할 수 있는지 먼저 확인합니다.
4. **학교 키와 PIN 적용.** 저장소 루트에서 아래 예처럼 프로젝트 ID를 지정합니다. 배포 전에 콘솔에서 실제 함수 이름과 운영 설정을 대조합니다. Secret 값은 CLI 입력이나 학교 승인 보관 수단으로 취급합니다. [Firebase 공식 절차](https://firebase.google.com/docs/functions/config-env#managing_secrets)

   ```powershell
   firebase functions:secrets:set HOLIDAY_API_KEY --project school-duty-app
   firebase deploy --only "functions:fetchNextYearHolidays,functions:manualFetchHolidays" --project school-duty-app
   firebase functions:secrets:set ADMIN_PIN --project school-duty-app
   firebase deploy --only functions:manageTeacher --project school-duty-app
   ```

5. **학교 계정으로 인수 확인.** 운영 주소에서 명단·당직표·통계·인쇄를 확인하고, 일정 이력과 교환 기록이 보존됐는지 대조합니다. 테스트 계정이나 담당자가 승인한 경우로 교환 요청과 17:40 푸시 수신을 확인합니다. 학교 PIN으로 명단 관리가 가능한지, `/admin`에서 다음 해 공휴일 및 일정 미리보기가 정상인지 확인합니다. 공휴일을 수동으로 가져오는 기능은 해당 연도 DB 문서를 갱신하므로, 먼저 테스트 환경에서 학교 API 키가 유효한지 확인합니다.
6. **개인 권한 정리.** 학교에서 GitHub·Vercel·Google Cloud 관리 및 결제 접근을 확인한 뒤 개인 사용자 권한과 쓰던 배포 토큰을 정리합니다. 기존 서비스 계정 JSON이나 개인 API 키가 발급되어 있었다면 사용처가 전환되었는지 확인한 뒤 폐기합니다. 계속 실행 중인 Cloud Functions의 런타임 서비스 계정과 Google 관리 서비스 계정은 학교 관리자가 용도를 확인합니다.

### Firebase를 새로 만들어야 하는 경우

학교 정책상 기존 프로젝트 인수가 불가능할 때 적용합니다. 이 경우 웹 배포에 설정한 Firebase 환경변수만 바꾸면 운영을 이어갈 수 없으므로 아래 항목을 함께 옮깁니다.

- 학교 Firebase에서 기본 Firestore DB, 익명 인증, 웹 앱, FCM 웹 푸시 키, Blaze 결제를 설정합니다. 운영과 같은 함수 리전에서 배포할 수 있도록 Firestore 위치와 트리거 호환성을 확인합니다. Firestore의 운영 규칙과 인덱스를 확인하고 새 프로젝트에 별도로 적용합니다. `HOLIDAY_API_KEY`와 `ADMIN_PIN`을 등록하고 Functions 및 Scheduler를 구성합니다.
- 기존 Firestore에서 `teachers`, `assignments`, `swapRequests`, `holidays`, `noDutyRanges`, `teacherExcludeRanges`를 백업·복원하고 문서 ID를 보존합니다. 이전 직전 일정·교환 변경을 잠시 중단하고 최종 데이터를 복원한 뒤 문서 건수와 대표 기록을 대조합니다. 새 프로젝트에서 교직원이 쓰기 시작한 뒤 원래 프로젝트로 전환하려면 그동안의 변경을 먼저 대조해야 합니다. [Firestore 프로젝트 간 이동](https://firebase.google.com/docs/firestore/manage-data/move-data)
- Vercel 환경변수 `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_VAPID_KEY`를 학교 프로젝트 값으로 설정합니다. `public/firebase-messaging-sw.js`의 직접 입력된 Firebase 웹 설정과 `.firebaserc`도 바꾸고 다시 배포합니다. 운영 도메인과 Firebase 인증·API 키 도메인 설정을 함께 확인합니다.
- 기존 FCM `tokens`는 새 프로젝트에서 재사용하지 않고, 교직원이 새 배포를 열어 알림을 다시 등록하도록 안내합니다. 운영 주소까지 바뀌면 새 주소 공유, 홈 화면 앱 재설치, 교사 선택과 알림 권한을 함께 안내합니다. 전환 시 구 프로젝트의 예약 알림과 새 프로젝트 알림이 동시에 나가지 않도록 전환 시점을 맞춥니다. [FCM 토큰과 발신 프로젝트](https://firebase.google.com/docs/cloud-messaging/error-codes)

## 인수 후 학교에서 하는 일

| 언제 | 학교 담당자가 할 일 |
| --- | --- |
| 평소 | 교직원은 기존 주소에서 당직표 확인과 교환을 합니다. 명단 변경, 퇴직 교사 비활성화, 당직 비적용일·교사별 제외 기간 등록은 `/admin`에서 처리합니다. 필요한 경우 `일정 미리보기`를 확인한 뒤 적용합니다. 퇴직 교사는 비활성화해 과거 배정을 보존합니다. |
| 매년 12월 | 코드상 12월 1일 03:00에 다음 해 공휴일을 가져오고, 12월 15일 03:00에 다음 해 일정을 생성합니다. 모두 한국 시간입니다. 12월 15일 이후 다음 해 1월 일정이 보이는지 확인합니다. 비어 있으면 `/admin`에서 해당 연도의 `공휴일 가져오기` → `일정 미리보기` → `미리보기 일정 적용` 순으로 처리합니다. 공휴일 데이터가 비어 있으면 서버 일정 생성이 중단됩니다. |
| 알림이나 자동 작업에 문제가 생길 때 | 교직원은 설정에서 알림 권한을 확인합니다. 학교 관리자는 Firebase의 함수 로그와 Cloud Scheduler에서 실패를 확인하고, 키나 결제 관련 오류는 학교 계정에서 해결합니다. 코드상 매일 17:40 당직 알림과 교환 요청 시 알림을 보냅니다. |

## 퇴사 전에 확인하면 남는 운영 부담이 줄어드는 항목

- **인쇄 연도.** `app/print/page.tsx`의 연도 선택은 현재 2025~2028년으로 고정되어 있습니다. 2029년 이후에도 인쇄가 필요하므로 이전 작업 때 연도 목록을 동적으로 바꿔 두면 해마다 배포할 필요가 없습니다.
- **학교 접근 정책.** 저장소의 Firestore 규칙은 익명 인증 이용자에게 명단·일정 조회와 일부 일정·교환·제외 기간 변경을 허용합니다. 관리자 PIN은 교사 명단 변경 함수에만 적용됩니다. 학교에서 교직원만 접근하도록 요구하면, 학교 인증과 DB 권한 규칙을 함께 조정할 범위로 잡습니다. 운영 규칙은 Firebase 콘솔에서 별도로 확인합니다.
- **기존 배포 문서.** [DEPLOY.md](../DEPLOY.md)에는 초기 설치용 명단 등록, 매년 일정 삭제, 첫 접속 자동 생성 안내가 남아 있습니다. 기존 운영을 인수할 때는 이 문서와 [일정 생성 정책](./schedule-policy.md)을 따릅니다. 현행 앱은 첫 접속 시 일정을 생성하지 않으므로 기존 당직 기록과 DB 컬렉션을 보존합니다.
