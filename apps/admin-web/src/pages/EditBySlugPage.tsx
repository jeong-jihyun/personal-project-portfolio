/** 공개 화면의 '수정' 버튼이 오는 곳: 주소(slug)로 프로젝트를 찾아 관리자 프로젝트 상세 화면(스크린샷·게시 설정)으로 보낸다. */
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { api, ApiRequestError } from '../api';

export function EditBySlugPage() {
  const { slug = '' } = useParams();
  const [id, setId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ id: string }>(`/admin/projects/by-slug/${encodeURIComponent(slug)}`)
      .then((r) => setId(r.id))
      .catch((e) => setError(e instanceof ApiRequestError && e.status === 404 ? '프로젝트를 찾을 수 없습니다.' : '프로젝트를 불러오지 못했습니다.'));
  }, [slug]);

  if (id) return <Navigate to={`/projects/${id}`} replace />;
  return (
    <div className="state">
      {error ? (
        <>
          <h3>{error}</h3>
          <Link to="/projects" className="btn btn-secondary">
            프로젝트 관리로
          </Link>
        </>
      ) : (
        <p className="muted">프로젝트 관리 화면으로 이동하는 중…</p>
      )}
    </div>
  );
}
