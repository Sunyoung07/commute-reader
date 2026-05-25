-- v0.8: 압축 strip ("8,400자 → 2,100자") 시안 wedge 시각화.
-- curation_items에 원본 본문 자수(original_chars) 컬럼 추가.
-- 큐레이션 시점에 Jina/YouTube fetcher가 받은 본문 길이를 저장 (BODY_CLIP_CHARS=8000 cap 후).
-- summary_markdown.length는 LLM 출력으로 별도 계산.

ALTER TABLE curation_items
  ADD COLUMN IF NOT EXISTS original_chars int;

COMMENT ON COLUMN curation_items.original_chars IS
  '큐레이션 시점 원본 본문 자수 (Jina markdown 또는 YouTube transcript). reader 압축 strip 시각화용.';
