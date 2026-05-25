-- v1.12: 자주 가는 역 chip UI 도입.
-- 사용자가 큐레이션 실행 시 origin/destination 좌표가 자동 누적 (use_count++, last_used_at 갱신).
-- /curate 진입 시 최근 5개를 chip으로 노출 → 1탭으로 출발/도착 input에 채움.

CREATE TABLE IF NOT EXISTS public.saved_stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  station_name text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  use_count int NOT NULL DEFAULT 1,
  last_used_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 같은 user + 같은 station_name은 1행만 (upsert 키)
CREATE UNIQUE INDEX IF NOT EXISTS saved_stations_user_station_uniq
  ON public.saved_stations (user_id, station_name);

-- 최근 사용 순 정렬 효율
CREATE INDEX IF NOT EXISTS saved_stations_user_last_used_idx
  ON public.saved_stations (user_id, last_used_at DESC);

-- RLS — 본인 row만 access
ALTER TABLE public.saved_stations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_stations: select own"
  ON public.saved_stations FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "saved_stations: insert own"
  ON public.saved_stations FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "saved_stations: update own"
  ON public.saved_stations FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "saved_stations: delete own"
  ON public.saved_stations FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

COMMENT ON TABLE public.saved_stations IS
  '자주 가는 지하철 역. /curate 진입 시 chip으로 노출 (최근 5개). 큐레이션 실행 시 자동 upsert.';
