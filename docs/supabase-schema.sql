CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, display_name text NOT NULL DEFAULT '', avatar_url text, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated USING (id=(select auth.uid()));
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (id=(select auth.uid()));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (id=(select auth.uid())) WITH CHECK (id=(select auth.uid()));
CREATE FUNCTION public.create_loxai_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.profiles(id,display_name,avatar_url) VALUES(NEW.id,coalesce(NEW.raw_user_meta_data->>'full_name',NEW.raw_user_meta_data->>'name',''),coalesce(NEW.raw_user_meta_data->>'avatar_url',NEW.raw_user_meta_data->>'picture')); RETURN NEW; END; $$;
REVOKE EXECUTE ON FUNCTION public.create_loxai_profile() FROM public,anon,authenticated;
CREATE TRIGGER loxai_signup_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_loxai_profile();
CREATE TABLE public.conversations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, title text NOT NULL DEFAULT 'Yeni sohbet', pinned boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY conversations_select ON public.conversations FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE POLICY conversations_insert ON public.conversations FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()));
CREATE POLICY conversations_update ON public.conversations FOR UPDATE TO authenticated USING (user_id=(select auth.uid())) WITH CHECK (user_id=(select auth.uid()));
CREATE POLICY conversations_delete ON public.conversations FOR DELETE TO authenticated USING (user_id=(select auth.uid()));
CREATE INDEX conversations_owner_updated ON public.conversations(user_id,updated_at DESC);
CREATE TABLE public.messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE, role text NOT NULL CHECK(role IN ('user','assistant')), parts jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated USING (conversation_id IN (SELECT id FROM public.conversations WHERE user_id=(select auth.uid())));
CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated WITH CHECK (conversation_id IN (SELECT id FROM public.conversations WHERE user_id=(select auth.uid())));
CREATE INDEX messages_conversation_created ON public.messages(conversation_id,created_at);
CREATE FUNCTION public.touch_loxai_conversation() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END; $$;
CREATE TRIGGER loxai_conversation_updated BEFORE UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.touch_loxai_conversation();

-- Opsiyonel: Tüm kullanıcıların ortak kullanacağı merkezi Öğrenme Belleği tablosu
CREATE TABLE public.learning_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  topic_key text NOT NULL,
  query text NOT NULL DEFAULT '',
  related_to text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  content text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  source_type text NOT NULL CHECK (source_type IN ('conversation', 'background', 'manual')) DEFAULT 'conversation',
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  lang text NOT NULL DEFAULT 'tr',
  hit_count integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX learning_memories_topic_key_idx ON public.learning_memories(topic_key);
CREATE INDEX learning_memories_source_type_idx ON public.learning_memories(source_type, updated_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.learning_memories TO authenticated;
GRANT ALL ON public.learning_memories TO service_role;
ALTER TABLE public.learning_memories ENABLE ROW LEVEL SECURITY;
CREATE POLICY learning_memories_read_all ON public.learning_memories FOR SELECT TO authenticated USING (true);
CREATE POLICY learning_memories_insert ON public.learning_memories FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY learning_memories_update ON public.learning_memories FOR UPDATE TO authenticated USING (true);