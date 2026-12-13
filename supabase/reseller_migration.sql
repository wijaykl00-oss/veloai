-- ============================================================================
-- BuyBitsOfficial — Cloud Auth Users & Reseller System Migration (Supabase)
-- Jalankan file SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Tabel Users (Menyimpan akun user, role, dan status persetujuan reseller)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  avatar TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  is_verified_buyer BOOLEAN NOT NULL DEFAULT TRUE,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'reseller')),
  is_reseller_approved BOOLEAN NOT NULL DEFAULT FALSE,
  reseller_approved_at TIMESTAMPTZ,
  reseller_revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pencarian cepat case-insensitive email & reseller aktif
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON public.users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_is_reseller_approved ON public.users (is_reseller_approved);

-- 2. Tabel Reseller Applications (Menyimpan pengajuan reseller & tiket RSL-XXXXXX)
CREATE TABLE IF NOT EXISTS public.reseller_applications (
  id TEXT PRIMARY KEY,
  ticket_code TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  email TEXT NOT NULL,
  nama_bank_ewallet TEXT NOT NULL,
  nama_rekening TEXT NOT NULL,
  alamat_usdt_bep20 TEXT,
  url_sosmed TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index untuk riwayat user & filter panel admin
CREATE INDEX IF NOT EXISTS idx_reseller_apps_user_id ON public.reseller_applications (user_id);
CREATE INDEX IF NOT EXISTS idx_reseller_apps_status ON public.reseller_applications (status);
CREATE INDEX IF NOT EXISTS idx_reseller_apps_created_at ON public.reseller_applications (created_at DESC);

-- 3. Trigger otomatis memperbarui updated_at pada tabel users
CREATE OR REPLACE FUNCTION public.set_users_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_users_updated_at();

-- 4. Row Level Security (RLS)
-- Backend BuyBits mengakses tabel ini via SUPABASE_SERVICE_ROLE_KEY (bypass RLS secara aman di server).
-- Akses publik (anon / authenticated client langsung) dikunci ketat agar password_hash & data rekening tidak bocor.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reseller_applications ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama jika re-run migration
DROP POLICY IF EXISTS "Deny direct anon access to users" ON public.users;
DROP POLICY IF EXISTS "Service role full access on users" ON public.users;
DROP POLICY IF EXISTS "Deny direct anon access to reseller_applications" ON public.reseller_applications;
DROP POLICY IF EXISTS "Service role full access on reseller_applications" ON public.reseller_applications;

-- Policy tabel users: hanya service_role backend yang boleh membaca/menulis
CREATE POLICY "Service role full access on users"
  ON public.users
  FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

-- Policy tabel reseller_applications: hanya service_role backend yang boleh membaca/menulis
CREATE POLICY "Service role full access on reseller_applications"
  ON public.reseller_applications
  FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

-- Pastikan role anon/authenticated tidak memiliki privilege langsung pada kolom sensitif
REVOKE ALL ON public.users FROM anon, authenticated;
REVOKE ALL ON public.reseller_applications FROM anon, authenticated;
GRANT ALL ON public.users TO service_role;
GRANT ALL ON public.reseller_applications TO service_role;
