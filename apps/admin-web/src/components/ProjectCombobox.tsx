/** 프로젝트 고르기 자동완성. 570개가 넘는 드롭다운 대신 몇 글자를 치면 맞는 프로젝트만 보여 준다. */
import { useEffect, useId, useMemo, useRef, useState, type Ref } from 'react';
import type { Paginated, ProjectSummaryDto } from '@ppp/shared';
import { api } from '../api';

export type ProjectOption = Pick<ProjectSummaryDto, 'id' | 'title' | 'slug'>;

/** 프로젝트 전체를 100개씩 나눠 불러와 이름순으로 정렬한다. */
export async function loadAllProjects(): Promise<ProjectSummaryDto[]> {
  const all: ProjectSummaryDto[] = [];
  for (let page = 1; page <= 30; page++) {
    const r = await api<Paginated<ProjectSummaryDto>>(`/admin/projects?pageSize=100&page=${page}`).catch(() => null);
    if (!r) break;
    all.push(...r.items);
    if (r.items.length === 0 || all.length >= r.total) break;
  }
  return all.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const MAX_SHOWN = 50;

export function ProjectCombobox(props: {
  id: string;
  projects: ProjectOption[];
  /** 선택값 (valueKey 기준) */
  value: string;
  valueKey?: 'id' | 'slug';
  onChange(value: string): void;
  placeholder?: string;
  /** 주면 맨 위에 '전체' 항목(빈 값)을 둔다 — 필터용 */
  allLabel?: string;
  loading?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'aria-label'?: string;
}) {
  const key = props.valueKey ?? 'id';
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const selected = props.projects.find((p) => p[key] === props.value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const matches = useMemo(() => {
    // 띄어쓰기로 나눈 단어가 모두 들어 있으면 맞는 것으로 본다 (예: '오디오북 247')
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return props.projects;
    return props.projects.filter((p) => {
      const hay = norm(`${p.title} ${p.slug}`);
      return words.every((w) => hay.includes(w));
    });
  }, [props.projects, query]);

  type Row = { value: string; label: string; sub?: string };
  const rows: Row[] = [
    ...(props.allLabel && !query ? [{ value: '', label: props.allLabel }] : []),
    ...matches.slice(0, MAX_SHOWN).map((p) => ({ value: p[key], label: p.title, sub: p.slug })),
  ];

  useEffect(() => setActive(0), [query, open]);

  // 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !boxRef.current?.contains(e.target as Node) && close();
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // 고른 항목이 보이게 스크롤
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, listId]);

  function close() {
    setOpen(false);
    setQuery('');
  }
  function pick(v: string) {
    props.onChange(v);
    close();
  }

  const shownText = open ? query : (selected?.title ?? (props.value ? props.value : ''));

  return (
    <div className="combo" ref={boxRef}>
      <input
        id={props.id}
        ref={props.inputRef}
        className="input combo-input"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && rows[active] ? `${listId}-${active}` : undefined}
        aria-invalid={props['aria-invalid']}
        aria-describedby={props['aria-describedby']}
        aria-label={props['aria-label']}
        autoComplete="off"
        spellCheck={false}
        value={shownText}
        placeholder={props.loading ? '프로젝트 불러오는 중…' : open && selected ? selected.title : (props.placeholder ?? props.allLabel ?? '프로젝트 이름 입력')}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) setOpen(true);
            else setActive((a) => Math.min(a + 1, rows.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter' && open) {
            e.preventDefault();
            if (rows[active]) pick(rows[active]!.value);
          } else if (e.key === 'Escape' && open) {
            e.stopPropagation(); // 대화상자까지 닫히지 않게
            close();
          } else if (e.key === 'Tab') {
            close();
          }
        }}
      />
      {props.value && !open && (
        <button type="button" className="combo-clear" aria-label="선택 지우기" onClick={() => props.onChange('')}>
          ×
        </button>
      )}
      {open && (
        <ul id={listId} className="combo-list" role="listbox">
          {rows.length === 0 ? (
            <li className="combo-empty">‘{query}’에 맞는 프로젝트가 없습니다</li>
          ) : (
            rows.map((r, i) => (
              <li
                key={r.value || '__all'}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={r.value === props.value}
                className={`combo-opt${i === active ? ' is-active' : ''}${r.value === props.value ? ' is-selected' : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(r.value)}
              >
                <span className="combo-title">{r.label}</span>
                {r.sub && <span className="combo-sub">{r.sub}</span>}
              </li>
            ))
          )}
          {matches.length > MAX_SHOWN && (
            <li className="combo-more">
              {matches.length - MAX_SHOWN}개 더 있음 — 이름을 더 입력하세요
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
