'use client';

import { useState, useEffect, useRef } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  collection,
  getDocs,
  doc,
  query,
  where,
} from 'firebase/firestore';
import { effectiveStart, historyStart } from '../../functions/schedule';
import { saveSchedulePreview } from '@/lib/saveSchedule';
import {
  Teacher,
  DutyAssignment,
  generateSchedule,
} from '@/lib/schedule';
import { loadHolidays } from '@/lib/holidays';
import {
  NoDutyRange,
  loadNoDutyRanges,
  addNoDutyRange,
  deleteNoDutyRange,
} from '@/lib/noDutyRanges';
import {
  TeacherExcludeRange,
  loadTeacherExcludeRanges,
  addTeacherExcludeRange,
  deleteTeacherExcludeRange,
} from '@/lib/teacherExcludeRanges';
import SplashScreen from '@/components/SplashScreen';

const koreanDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export default function AdminPage() {
  const [ready, setReady] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');
  const [holidayList, setHolidayList] = useState<{ year: string; count: number }[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [noDutyRangeList, setNoDutyRangeList] = useState<NoDutyRange[]>([]);
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [rangeReason, setRangeReason] = useState('');
  const [teacherExcludeRangeList, setTeacherExcludeRangeList] = useState<TeacherExcludeRange[]>([]);
  const [excludeTeacherId, setExcludeTeacherId] = useState('');
  const [excludeStart, setExcludeStart] = useState('');
  const [excludeEnd, setExcludeEnd] = useState('');
  const [excludeReason, setExcludeReason] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [editingTeacherId, setEditingTeacherId] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [dutyStartDate, setDutyStartDate] = useState('');
  const [preview, setPreview] = useState<{start: string; end: string; before: DutyAssignment[]; after: DutyAssignment[]} | null>(null);
  const [teacherWeekdays, setTeacherWeekdays] = useState<number[]>([]);
  const [regenerateAfterTeacherChange, setRegenerateAfterTeacherChange] = useState(true);
  const pinInput = useRef<HTMLInputElement>(null);
  const [teacherNotice, setTeacherNotice] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) await signInAnonymously(auth);
      else {
        setReady(true);
        await Promise.all([
          loadHolidayList(),
          loadTeachers(),
          loadNoDutyRangeList(),
          loadTeacherExcludeRangeList(),
        ]);
      }
    });
    return () => unsub();
  }, []);

  async function loadHolidayList() {
    const snap = await getDocs(collection(db, 'holidays'));
    const list = snap.docs.map((d) => ({
      year: d.id,
      count: Object.keys(d.data().data || {}).length,
    }));
    setHolidayList(list.sort((a, b) => a.year.localeCompare(b.year)));
  }

  async function loadNoDutyRangeList() {
    const snap = await getDocs(collection(db, 'noDutyRanges'));
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NoDutyRange, 'id'>),
    }));
    setNoDutyRangeList(list.sort((a, b) => a.startDate.localeCompare(b.startDate)));
  }

  async function handleAddNoDutyRange() {
    if (!rangeStart || !rangeEnd || !rangeReason.trim()) {
      setResult('✗ 실패: 시작일, 종료일, 사유를 모두 입력하세요.');
      return;
    }
    const [s, e] = rangeStart <= rangeEnd ? [rangeStart, rangeEnd] : [rangeEnd, rangeStart];
    setLoading(true);
    setResult('');
    try {
      await addNoDutyRange(s, e, rangeReason.trim());
      setRangeStart('');
      setRangeEnd('');
      setRangeReason('');
      await loadNoDutyRangeList();
      setResult('✓ 당직 비적용 기간이 추가되었습니다. 아래 "일정 미리보기"에서 확인 후 적용하세요.');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setResult(`✗ 실패: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteNoDutyRange(id: string) {
    if (!confirm('이 기간을 삭제할까요?\n\n기존에 생성된 일정은 자동으로 되돌아가지 않습니다. 반영하려면 재생성이 필요합니다.'))
      return;
    setLoading(true);
    setResult('');
    try {
      await deleteNoDutyRange(id);
      await loadNoDutyRangeList();
      setResult('✓ 삭제되었습니다. 반영하려면 일정을 재생성하세요.');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setResult(`✗ 실패: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function loadTeachers() {
    const snap = await getDocs(collection(db, 'teachers'));
    const list: Teacher[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Teacher, 'id'>),
    }));
    setTeachers(
      list.sort((a, b) => {
        if ((a.active !== false) !== (b.active !== false)) return a.active === false ? 1 : -1;
        return a.name.localeCompare(b.name, 'ko');
      })
    );
  }

  function resetTeacherForm() {
    setEditingTeacherId('');
    setTeacherName('');
    setDutyStartDate('');
    setTeacherWeekdays([]);
  }

  function startEditingTeacher(teacher: Teacher) {
    setEditingTeacherId(teacher.id);
    setTeacherName(teacher.name);
    setDutyStartDate(teacher.dutyStartDate || '');
    setTeacherWeekdays(teacher.excludeWeekdays || []);
  }

  function toggleTeacherWeekday(day: number) {
    setTeacherWeekdays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day]
    );
  }

  async function callManageTeacher(data: Record<string, unknown>) {
    const functions = getFunctions(undefined, 'asia-northeast3');
    const call = httpsCallable(functions, 'manageTeacher');
    return call({ ...data, adminPin });
  }

  function requireTeacherPin() {
    if (adminPin.trim()) return true;
    setTeacherNotice('관리자 PIN을 입력한 뒤 다시 눌러 주세요.');
    pinInput.current?.focus();
    return false;
  }

  async function handleSaveTeacher() {
    const name = teacherName.trim();
    if (!requireTeacherPin()) return;
    if (!name) {
      setTeacherNotice('선생님 이름을 입력하세요.');
      return;
    }
    const actionLabel = editingTeacherId ? '수정' : '추가';
    const scheduleLabel = regenerateAfterTeacherChange
      ? '내일부터의 당직 일정을 다시 배정합니다.'
      : '현재 일정은 변경하지 않습니다.';
    if (!confirm(`${name} 선생님을 ${actionLabel}할까요?\n\n${scheduleLabel}`)) return;

    setLoading(true);
    setTeacherNotice('');
    setResult('');
    try {
      const response = await callManageTeacher({
        action: 'upsert',
        teacherId: editingTeacherId || undefined,
        name,
        excludeWeekdays: teacherWeekdays,
        dutyStartDate: dutyStartDate || undefined,
        regenerate: regenerateAfterTeacherChange,
      });
      const data = response.data as { regenerated: boolean; generatedCount: number };
      await loadTeachers();
      resetTeacherForm();
      setTeacherNotice(
        `✓ 선생님 명단을 ${actionLabel}했습니다.` +
          (data.regenerated
            ? `\n오늘 일정은 유지하고 내일부터 ${data.generatedCount}개 일정을 재생성했습니다.`
            : '\n기존 일정은 변경하지 않았습니다.')
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setTeacherNotice(`❌ 실패: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleSetTeacherActive(teacher: Teacher) {
    if (!requireTeacherPin()) return;
    const nextActive = teacher.active === false;
    const actionLabel = nextActive ? '활성화' : '비활성화';
    const scheduleLabel = regenerateAfterTeacherChange
      ? '내일부터의 당직 일정을 다시 배정합니다.'
      : '현재 일정은 변경하지 않습니다.';
    if (!confirm(`${teacher.name} 선생님을 ${actionLabel}할까요?\n\n${scheduleLabel}`)) return;

    setLoading(true);
    setTeacherNotice(`${teacher.name} 선생님을 ${actionLabel}하는 중입니다…`);
    setResult('');
    try {
      const response = await callManageTeacher({
        action: 'setActive',
        teacherId: teacher.id,
        active: nextActive,
        regenerate: regenerateAfterTeacherChange,
      });
      const data = response.data as { regenerated: boolean; generatedCount: number };
      await loadTeachers();
      if (editingTeacherId === teacher.id) resetTeacherForm();
      setTeacherNotice(
        `✓ ${teacher.name} 선생님을 ${actionLabel}했습니다.` +
          (data.regenerated
            ? `\n오늘 일정은 유지하고 내일부터 ${data.generatedCount}개 일정을 재생성했습니다.`
            : '\n기존 일정은 변경하지 않았습니다.')
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setTeacherNotice(`❌ ${actionLabel} 처리 중 오류: ${msg}`);
      // 서버에서 명단 저장 이후 일정 재배정만 실패할 수도 있다.
      try {
        await loadTeachers();
      } catch {
        setTeacherNotice(`❌ ${msg}\n명단을 새로고침해 상태를 확인하세요.`);
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadTeacherExcludeRangeList() {
    const snap = await getDocs(collection(db, 'teacherExcludeRanges'));
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TeacherExcludeRange, 'id'>),
    }));
    setTeacherExcludeRangeList(list.sort((a, b) => a.startDate.localeCompare(b.startDate)));
  }

  async function handleAddTeacherExcludeRange() {
    if (!excludeTeacherId || !excludeStart || !excludeEnd) {
      setResult('✗ 실패: 선생님, 시작일, 종료일을 모두 입력하세요.');
      return;
    }
    const [s, e] =
      excludeStart <= excludeEnd ? [excludeStart, excludeEnd] : [excludeEnd, excludeStart];
    setLoading(true);
    setResult('');
    try {
      await addTeacherExcludeRange(excludeTeacherId, s, e, excludeReason.trim());
      setExcludeTeacherId('');
      setExcludeStart('');
      setExcludeEnd('');
      setExcludeReason('');
      await loadTeacherExcludeRangeList();
      setResult('✓ 선생님별 제외 기간이 추가되었습니다. 아래 "일정 미리보기"에서 확인 후 적용하세요.');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setResult(`✗ 실패: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteTeacherExcludeRange(range: TeacherExcludeRange) {
    if (range.endDate < koreanDate.format(new Date())) {
      setResult('종료된 제외 기간은 지난 제외 내역에서 확인할 수 있습니다.');
      return;
    }
    if (!confirm('이 제외 기간을 삭제할까요?\n\n반영하려면 일정 재생성이 필요합니다.')) return;
    setLoading(true);
    setResult('');
    try {
      await deleteTeacherExcludeRange(range.id);
      await loadTeacherExcludeRangeList();
      setResult('✓ 삭제되었습니다. 반영하려면 일정을 재생성하세요.');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setResult(`✗ 실패: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function fetchHolidays() {
    setLoading(true);
    setResult('');
    try {
      const functions = getFunctions(undefined, 'asia-northeast3');
      const call = httpsCallable(functions, 'manualFetchHolidays');
      const res = await call({ year });
      const data = res.data as { success: boolean; count: number; year: number };
      setResult(`✓ ${data.year}년 공휴일 ${data.count}개를 가져왔습니다.`);
      await loadHolidayList();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setResult(`✗ 실패: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function regenerateFutureSchedule() {
    setLoading(true);
    setPreview(null);
    setResult('');
    try {
      const today = koreanDate.format(new Date());
      const start = effectiveStart(year + '-01-01', today);
      const end = year + '-12-31';
      if (start > end) throw new Error('지난 연도의 일정은 변경할 수 없습니다.');
      await Promise.all([loadHolidays(year, true), loadNoDutyRanges(true), loadTeacherExcludeRanges(true)]);
      const [teacherSnap, assignmentSnap] = await Promise.all([
        getDocs(collection(db, 'teachers')),
        getDocs(query(collection(db, 'assignments'), where('date', '>=', historyStart(start)), where('date', '<=', end))),
      ]);
      const roster = teacherSnap.docs.map(d => ({ id: d.id, ...d.data() } as Teacher));
      const before = assignmentSnap.docs.map(d => d.data() as DutyAssignment);
      const after = generateSchedule(roster, start, end, before);
      setPreview({ start, end, before, after });
      setResult('✓ 미리보기 생성 완료. 아직 운영 일정은 변경되지 않았습니다.');
    } catch (e: unknown) {
      setResult('✗ 실패: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setLoading(false);
    }
  }

  async function applyPreview() {
    if (!preview || !confirm(preview.start + '부터의 미리보기 일정을 적용할까요? 이전 일정과 확정 교환은 보존됩니다.')) return;
    setLoading(true);
    try {
      const previewYear = Number(preview.start.slice(0, 4));
      await Promise.all([loadHolidays(previewYear, true), loadNoDutyRanges(true), loadTeacherExcludeRanges(true)]);
      const teacherSnap = await getDocs(collection(db, 'teachers'));
      const roster = teacherSnap.docs.map(d => ({ id: d.id, ...d.data() } as Teacher));
      const checked = generateSchedule(roster, preview.start, preview.end, preview.before);
      if (JSON.stringify(checked) !== JSON.stringify(preview.after)) {
        setPreview(null);
        throw new Error('미리보기 이후 명단이나 제외 조건이 변경되었습니다. 다시 미리보기를 실행하세요.');
      }
      await saveSchedulePreview(preview.start, preview.end, preview.before, preview.after);
      setResult('✓ ' + preview.start + '부터 ' + preview.after.length + '개 일정을 적용했습니다.');
      setPreview(null);
    } catch (e: unknown) {
      setResult('✗ 실패: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setLoading(false);
    }
  }

  if (!ready) {
    return <SplashScreen />;
  }

  const today = koreanDate.format(new Date());
  const currentExcludeRanges = teacherExcludeRangeList.filter((range) => range.endDate >= today);
  const pastExcludeRanges = teacherExcludeRangeList
    .filter((range) => range.endDate < today)
    .sort((a, b) => b.endDate.localeCompare(a.endDate));

  function renderExcludeRange(range: TeacherExcludeRange, canDelete: boolean) {
    return (
      <li key={range.id} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 text-xs lg:text-sm">
        <span className="min-w-0 break-words">
          {teachers.find((teacher) => teacher.id === range.teacherId)?.name ?? '(알 수 없음)'}:{' '}
          {range.startDate} ~ {range.endDate}
          {range.reason && <span className="text-slate-500"> ({range.reason})</span>}
        </span>
        {canDelete && (
          <button
            type="button"
            onClick={() => handleDeleteTeacherExcludeRange(range)}
            disabled={loading}
            className="shrink-0 text-red-600 disabled:text-slate-300"
          >
            삭제
          </button>
        )}
      </li>
    );
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-md content-start gap-4 bg-slate-50 p-4 sm:max-w-xl lg:max-w-6xl lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-5 lg:p-8">
      <header className="lg:col-span-2 lg:pb-1">
        <h1 className="text-xl font-semibold lg:text-2xl">관리자 도구</h1>
        <p className="mt-1 text-xs text-slate-500 lg:text-sm">공휴일 갱신 및 일정 재생성</p>
      </header>

      <section className="min-w-0 rounded-xl border-2 border-blue-200 bg-white p-4 lg:row-span-4 lg:p-5">
        <div className="text-sm lg:text-base font-medium mb-1">선생님 명단 관리</div>

        <label className="block text-xs lg:text-sm text-slate-500 mb-1" htmlFor="admin-pin">
          관리자 PIN
        </label>
        <input
          id="admin-pin"
          ref={pinInput}
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          value={adminPin}
          onChange={(e) => {
            setAdminPin(e.target.value);
            setTeacherNotice('');
          }}
          placeholder="명단 추가·수정·활성화·비활성화 시 필요"
          className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm lg:text-base mb-3"
        />

        <label className="block text-xs lg:text-sm text-slate-500 mb-1" htmlFor="duty-start-date">최초 당직 참여일 (교환 전 기준, 신규 등록 시 미입력하면 등록일)</label>
        <input id="duty-start-date" type="date" value={dutyStartDate} onChange={e => setDutyStartDate(e.target.value)} className="w-full border rounded-md p-2 mb-3" />

        {teacherNotice && (
          <div
            role="status"
            className={`sticky top-2 z-10 mb-3 whitespace-pre-line rounded-md border p-3 text-sm lg:text-base ${
              teacherNotice.startsWith('✓')
                ? 'border-green-200 bg-green-50 text-green-800'
                : loading ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {teacherNotice}
          </div>
        )}
        <div className="mb-4 space-y-2 lg:max-h-96 lg:overflow-y-auto lg:overscroll-contain">
          {teachers.map((teacher) => (
            <div
              key={teacher.id}
              className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm lg:text-base ${
                teacher.active === false ? 'bg-slate-100 text-slate-400' : 'bg-slate-50'
              }`}
            >
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {teacher.name}
                  {teacher.active === false && (
                    <span className="ml-2 text-xs lg:text-sm font-normal">비활성</span>
                  )}
                </div>
                <div className="text-xs lg:text-sm text-slate-400">
                  제외 요일:{' '}
                  {(teacher.excludeWeekdays || []).length === 0
                    ? '없음'
                    : (teacher.excludeWeekdays || [])
                        .map((day) => ['일', '월', '화', '수', '목', '금', '토'][day])
                        .join(', ')}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditingTeacher(teacher)}
                  disabled={loading || teacher.active === false}
                  className="text-blue-600 disabled:text-slate-300"
                >
                  수정
                </button>
                <button
                  type="button"
                  onClick={() => handleSetTeacherActive(teacher)}
                  disabled={loading}
                  className={`rounded-md px-2 py-2 disabled:opacity-50 ${teacher.active === false ? 'text-emerald-600' : 'text-amber-700'}`}
                >
                  {teacher.active === false ? '활성화' : '비활성화'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm lg:text-base font-medium">
              {editingTeacherId ? '선생님 정보 수정' : '새 선생님 추가'}
            </span>
            {editingTeacherId && (
              <button type="button" onClick={resetTeacherForm} className="text-xs lg:text-sm text-slate-500">
                취소
              </button>
            )}
          </div>
          <input
            type="text"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            placeholder="선생님 이름"
            maxLength={30}
            className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm lg:text-base mb-2"
          />
          <div className="text-xs lg:text-sm text-slate-500 mb-1">매주 당직 제외 요일</div>
          <div className="flex gap-1 mb-3">
            {['월', '화', '수', '목', '금'].map((label, index) => {
              const day = index + 1;
              const selected = teacherWeekdays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleTeacherWeekday(day)}
                  className={`flex-1 rounded-md border py-1.5 text-xs lg:text-sm ${
                    selected
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <label className="flex items-start gap-2 text-xs lg:text-sm text-slate-600 mb-3">
            <input
              type="checkbox"
              checked={regenerateAfterTeacherChange}
              onChange={(e) => setRegenerateAfterTeacherChange(e.target.checked)}
              className="mt-0.5"
            />
            <span>저장 후 내일부터의 당직 일정 다시 배정</span>
          </label>
          <button
            type="button"
            onClick={handleSaveTeacher}
            disabled={loading}
            className="w-full px-4 py-2 bg-blue-600 text-white text-sm lg:text-base rounded-md disabled:bg-slate-300"
          >
            {loading ? '처리중...' : editingTeacherId ? '수정 저장' : '선생님 추가'}
          </button>
        </div>
      </section>

      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 lg:p-5">
        <div className="text-sm lg:text-base font-medium mb-3">현황</div>
        <div className="space-y-2 text-sm lg:text-base">
          <div className="flex justify-between gap-3">
            <span className="shrink-0 text-slate-500">등록된 선생님</span>
            <span className="text-right font-medium">
              {teachers.filter((teacher) => teacher.active !== false).length}명
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="shrink-0 text-slate-500">공휴일 데이터</span>
            <span className="text-right font-medium">
              {holidayList.length === 0
                ? '없음'
                : holidayList.map((h) => `${h.year}년(${h.count}개)`).join(', ')}
            </span>
          </div>
        </div>
      </section>

      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 lg:p-5">
        <div className="text-sm lg:text-base font-medium mb-2">공휴일 가져오기</div>
        <p className="text-xs lg:text-sm text-slate-500 mb-3">
          공공데이터포털에서 해당 연도의 공휴일을 받아옵니다.
        </p>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            value={year}
            onChange={(e) => { setYear(Number(e.target.value)); setPreview(null); }}
            className="min-w-0 flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm lg:text-base"
            min={2024}
            max={2030}
          />
          <button
            onClick={fetchHolidays}
            disabled={loading}
            className="shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm lg:text-base text-white disabled:bg-slate-300"
          >
            {loading ? '처리중...' : '가져오기'}
          </button>
        </div>
      </section>

      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 lg:p-5">
        <div className="text-sm lg:text-base font-medium mb-2">당직 비적용 기간</div>
        <p className="text-xs lg:text-sm text-slate-500 mb-3">
          방학 등 당직이 필요 없는 기간을 등록합니다. 이 기간의 날짜는 당직 배정에서
          제외됩니다.
          <br />
          추가/삭제 후 아래에서 일정을 재생성해야 실제 일정에 반영됩니다.
        </p>

        {noDutyRangeList.length === 0 ? (
          <div className="text-xs lg:text-sm text-slate-400 mb-3">등록된 기간 없음</div>
        ) : (
          <div className="space-y-1 mb-3">
            {noDutyRangeList.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-xs lg:text-sm bg-slate-50 rounded-md px-2 py-1.5"
              >
                <span>
                  {r.startDate} ~ {r.endDate}{' '}
                  <span className="text-slate-500">({r.reason})</span>
                </span>
                <button
                  onClick={() => handleDeleteNoDutyRange(r.id)}
                  disabled={loading}
                  className="text-red-600 disabled:text-slate-300"
                >
                  삭제
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mb-2 grid grid-cols-2 gap-2">
          <input
            type="date"
            value={rangeStart}
            onChange={(e) => setRangeStart(e.target.value)}
            className="w-full min-w-0 rounded-md border border-slate-200 px-2 py-2 text-sm lg:text-base"
          />
          <input
            type="date"
            value={rangeEnd}
            onChange={(e) => setRangeEnd(e.target.value)}
            className="w-full min-w-0 rounded-md border border-slate-200 px-2 py-2 text-sm lg:text-base"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={rangeReason}
            onChange={(e) => setRangeReason(e.target.value)}
            placeholder="예: 여름방학"
            className="min-w-0 flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm lg:text-base"
          />
          <button
            onClick={handleAddNoDutyRange}
            disabled={loading}
            className="shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm lg:text-base text-white disabled:bg-slate-300"
          >
            추가
          </button>
        </div>
      </section>

      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 lg:p-5">
        <div className="text-sm lg:text-base font-medium mb-2">선생님별 당직 제외</div>
        <p className="text-xs lg:text-sm text-slate-500 mb-3">
          특정 선생님이 특정 기간(예: 개인 사정으로 미출근) 동안 당직에서 제외됩니다.
          다른 선생님들은 이 기간에도 평소대로 순환 배정됩니다.
          <br />
          추가/삭제 후 아래에서 일정을 재생성해야 실제 일정에 반영됩니다.
        </p>

        {currentExcludeRanges.length === 0 ? (
          <div className="mb-3 text-xs text-slate-500 lg:text-sm">진행 중이거나 예정된 제외 기간이 없습니다.</div>
        ) : (
          <ul className="mb-3 space-y-1">
            {currentExcludeRanges.map((range) => renderExcludeRange(range, true))}
          </ul>
        )}

        {pastExcludeRanges.length > 0 && (
          <details className="mb-3 rounded-md border border-slate-200 px-2">
            <summary className="cursor-pointer py-2 text-xs font-medium text-slate-700 lg:text-sm">
              지난 제외 내역 ({pastExcludeRanges.length}건)
            </summary>
            <ul className="space-y-1 pb-2">
              {pastExcludeRanges.map((range) => renderExcludeRange(range, false))}
            </ul>
          </details>
        )}

        <div className="mb-2">
          <select
            value={excludeTeacherId}
            onChange={(e) => setExcludeTeacherId(e.target.value)}
            className="w-full px-2 py-2 border border-slate-200 rounded-md text-sm lg:text-base"
          >
            <option value="">선생님 선택</option>
            {teachers.filter((t) => t.active !== false).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-2 grid grid-cols-2 gap-2">
          <input
            type="date"
            value={excludeStart}
            onChange={(e) => setExcludeStart(e.target.value)}
            className="w-full min-w-0 rounded-md border border-slate-200 px-2 py-2 text-sm lg:text-base"
          />
          <input
            type="date"
            value={excludeEnd}
            onChange={(e) => setExcludeEnd(e.target.value)}
            className="w-full min-w-0 rounded-md border border-slate-200 px-2 py-2 text-sm lg:text-base"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={excludeReason}
            onChange={(e) => setExcludeReason(e.target.value)}
            placeholder="사유 (선택, 예: 개인 사정)"
            className="min-w-0 flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm lg:text-base"
          />
          <button
            onClick={handleAddTeacherExcludeRange}
            disabled={loading}
            className="shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm lg:text-base text-white disabled:bg-slate-300"
          >
            추가
          </button>
        </div>
      </section>

      <section className="rounded-xl border-2 border-blue-200 bg-white p-4 lg:col-span-2 lg:flex lg:items-center lg:justify-between lg:gap-6 lg:p-5">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="text-sm lg:text-base font-medium">당직 일정 재배정</span>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs lg:text-sm text-blue-700">추천</span>
          </div>
          <p className="mb-3 text-xs lg:text-sm text-slate-500 lg:mb-0">
            전입·전출로 명단이 바뀌면 새 배정표를 미리 보고 적용할 수 있습니다.
          </p>
        </div>
        <button
          onClick={regenerateFutureSchedule}
          disabled={loading}
          className="w-full shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm lg:text-base text-white disabled:bg-slate-300 lg:w-auto"
        >
          {loading ? '처리중...' : '일정 미리보기'}
        </button>
      </section>

      {preview && (
        <section className="min-w-0 rounded-xl border border-blue-200 bg-white p-4 lg:col-span-2 lg:p-5">
          <h2 className="font-medium lg:text-lg">{preview.start} ~ {preview.end} 미리보기</h2>
          <div className="mt-2 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-6">
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full text-xs lg:text-sm">
                <caption className="py-2 text-left">선생님별 횟수와 요일 분포</caption>
                <thead><tr><th scope="col">선생님</th><th scope="col">횟수</th>{['월', '화', '수', '목', '금'].map(d => <th scope="col" key={d}>{d}</th>)}</tr></thead>
                <tbody>{Array.from(new Set(preview.after.map(a => a.teacherId))).map(id => {
                  const own = preview.after.filter(a => a.teacherId === id);
                  return <tr key={id} className="border-t border-slate-100"><th scope="row" className="break-all px-1 py-1.5 text-left font-medium">{own[0].teacherName}</th><td className="text-center">{own.length}</td>{[1, 2, 3, 4, 5].map(day => <td className="text-center" key={day}>{own.filter(a => new Date(a.date).getUTCDay() === day).length}</td>)}</tr>;
                })}</tbody>
              </table>
            </div>
            <div>
              <h3 className="py-2 text-xs lg:text-sm">날짜별 배정</h3>
              <div className="max-h-80 overflow-auto text-sm lg:text-base">
                {preview.after.map(a => <div key={a.date} className="flex justify-between gap-3 border-b py-1.5"><span className="shrink-0">{a.date}{a.swappedFrom ? ' (확정 교환)' : ''}</span><span className="min-w-0 break-all text-right">{a.teacherName}</span></div>)}
              </div>
            </div>
          </div>
          <button onClick={applyPreview} disabled={loading} className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-md disabled:bg-slate-300 lg:text-lg">미리보기 일정 적용</button>
        </section>
      )}

      {result && (
        <div
          className={`whitespace-pre-line rounded-md p-3 text-sm lg:text-base lg:col-span-2 ${
            result.startsWith('✓')
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {result}
        </div>
      )}

      <a
        href="/"
        className="block py-2 text-center text-sm lg:text-base text-blue-600 underline lg:col-span-2"
      >
        ← 메인 페이지로 돌아가기
      </a>
    </main>
  );
}
