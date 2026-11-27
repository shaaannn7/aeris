-- ==============================================================================
-- AERIS Database Schema Migration (Phase 14)
-- Designed for Supabase PostgreSQL with Row Level Security (RLS)
-- ==============================================================================

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  lifestyle TEXT DEFAULT 'Moderate',
  household_size INTEGER DEFAULT 3,
  commute_type TEXT DEFAULT 'Metro / Train',
  preferred_aqi_standard TEXT DEFAULT 'US' CHECK (preferred_aqi_standard IN ('US', 'EU')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Locations Table
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  city_name TEXT NOT NULL,
  region TEXT,
  country TEXT NOT NULL,
  country_code TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timezone TEXT DEFAULT 'Asia/Kolkata',
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Environmental Snapshots Cache
CREATE TABLE IF NOT EXISTS public.environmental_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  aqi_value INTEGER NOT NULL,
  aqi_standard TEXT NOT NULL,
  category TEXT NOT NULL,
  dominant_pollutant TEXT NOT NULL,
  pollutants_json JSONB NOT NULL,
  weather_json JSONB NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL,
  provider TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Recommendation Plans
CREATE TABLE IF NOT EXISTS public.recommendation_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  city TEXT NOT NULL,
  general_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Recommendation Plan Actions
CREATE TABLE IF NOT EXISTS public.recommendation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID REFERENCES public.recommendation_plans(id) ON DELETE CASCADE,
  period TEXT NOT NULL CHECK (period IN ('Morning', 'Afternoon', 'Evening', 'Night')),
  activity TEXT NOT NULL,
  suggested_timing TEXT NOT NULL,
  explanation TEXT NOT NULL,
  environmental_context TEXT,
  difficulty TEXT DEFAULT 'Easy',
  estimated_cost TEXT DEFAULT 'Free',
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Completed Actions & Impact Records
CREATE TABLE IF NOT EXISTS public.impact_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Transportation', 'Energy', 'Household')),
  quantity DOUBLE PRECISION NOT NULL,
  unit TEXT NOT NULL,
  saved_kg_co2e DOUBLE PRECISION NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Air Quality Consultation',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  source TEXT DEFAULT 'Gemini-1.5-Flash',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.environmental_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Sample RLS Policies ensuring strict user isolation
CREATE POLICY "Users can view and update their own profile"
  ON public.profiles FOR ALL
  USING (auth.uid() = id);

CREATE POLICY "Users can manage their own locations"
  ON public.locations FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own recommendation plans"
  ON public.recommendation_plans FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own impact records"
  ON public.impact_records FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view and manage their conversations"
  ON public.conversations FOR ALL
  USING (auth.uid() = user_id);
