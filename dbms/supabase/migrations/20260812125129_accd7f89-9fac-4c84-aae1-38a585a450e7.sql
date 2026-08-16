
CREATE TYPE public.app_role AS ENUM ('admin','user');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "own profile write" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid());
CREATE POLICY "roles read" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', split_part(COALESCE(NEW.raw_user_meta_data->>'full_name',''),' ',1), ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.email, '')
  ) ON CONFLICT (id) DO NOTHING;

  IF NEW.email = 'allen@admin.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  timer_seconds integer NOT NULL DEFAULT 15,
  is_public boolean NOT NULL DEFAULT true,
  topic text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quizzes TO authenticated;
GRANT SELECT ON public.quizzes TO anon;
GRANT ALL ON public.quizzes TO service_role;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public quizzes readable" ON public.quizzes FOR SELECT TO anon, authenticated
  USING (is_public OR owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "owners insert quizzes" ON public.quizzes FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());
CREATE POLICY "owners update quizzes" ON public.quizzes FOR UPDATE TO authenticated
  USING (owner_id = auth.uid());
CREATE POLICY "owners delete quizzes" ON public.quizzes FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 1,
  prompt text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text NOT NULL,
  option_d text NOT NULL,
  correct_option text NOT NULL DEFAULT 'A',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questions TO authenticated;
GRANT SELECT ON public.questions TO anon;
GRANT ALL ON public.questions TO service_role;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "questions readable" ON public.questions FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = quiz_id AND (q.is_public OR q.owner_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));
CREATE POLICY "questions insert" ON public.questions FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = quiz_id AND q.owner_id = auth.uid()));
CREATE POLICY "questions update" ON public.questions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = quiz_id AND q.owner_id = auth.uid()));
CREATE POLICY "questions delete" ON public.questions FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = quiz_id AND q.owner_id = auth.uid()));

CREATE TABLE public.game_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pin text NOT NULL UNIQUE,
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  host_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  max_players integer NOT NULL DEFAULT 10,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_rooms TO authenticated;
GRANT SELECT ON public.game_rooms TO anon;
GRANT ALL ON public.game_rooms TO service_role;
ALTER TABLE public.game_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rooms readable" ON public.game_rooms FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "rooms insert" ON public.game_rooms FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());
CREATE POLICY "rooms update" ON public.game_rooms FOR UPDATE TO authenticated USING (host_id = auth.uid());
CREATE POLICY "rooms delete" ON public.game_rooms FOR DELETE TO authenticated USING (host_id = auth.uid());

CREATE TABLE public.game_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  name text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  correct_count integer NOT NULL DEFAULT 0,
  incorrect_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.game_players TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_players TO authenticated;
GRANT ALL ON public.game_players TO service_role;
ALTER TABLE public.game_players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "players readable" ON public.game_players FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "players join" ON public.game_players FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.game_rooms r WHERE r.id = room_id AND r.is_active));
CREATE POLICY "players update score" ON public.game_players FOR UPDATE TO anon, authenticated USING (true);

CREATE TABLE public.site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'visit',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.site_visits TO anon, authenticated;
GRANT SELECT ON public.site_visits TO authenticated;
GRANT ALL ON public.site_visits TO service_role;
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "visits insert" ON public.site_visits FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "visits admin read" ON public.site_visits FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Seed public starter quizzes
INSERT INTO public.quizzes (id, owner_id, title, description, timer_seconds, is_public, topic) VALUES
 ('11111111-1111-1111-1111-111111111111', NULL, 'World Geography Basics', 'Capitals, continents and oceans.', 15, true, 'Geography'),
 ('22222222-2222-2222-2222-222222222222', NULL, 'Science Quick Fire', 'Physics, chemistry and biology basics.', 10, true, 'Science'),
 ('33333333-3333-3333-3333-333333333333', NULL, 'Movie Trivia Night', 'Blockbusters and classics.', 30, true, 'Movies'),
 ('44444444-4444-4444-4444-444444444444', NULL, 'Tech & Coding', 'Programming and computer history.', 15, true, 'Technology');

INSERT INTO public.questions (quiz_id, position, prompt, option_a, option_b, option_c, option_d, correct_option) VALUES
 ('11111111-1111-1111-1111-111111111111',1,'What is the capital of Japan?','Osaka','Tokyo','Kyoto','Nagoya','B'),
 ('11111111-1111-1111-1111-111111111111',2,'Which is the largest ocean?','Atlantic','Indian','Pacific','Arctic','C'),
 ('11111111-1111-1111-1111-111111111111',3,'Which country has the most people?','India','USA','China','Indonesia','A'),
 ('22222222-2222-2222-2222-222222222222',1,'What gas do plants absorb?','Oxygen','Carbon dioxide','Nitrogen','Helium','B'),
 ('22222222-2222-2222-2222-222222222222',2,'H2O is the formula for?','Salt','Sugar','Water','Acid','C'),
 ('22222222-2222-2222-2222-222222222222',3,'How many bones in the adult human body?','206','195','230','180','A'),
 ('33333333-3333-3333-3333-333333333333',1,'Who directed Inception?','James Cameron','Christopher Nolan','Steven Spielberg','Ridley Scott','B'),
 ('33333333-3333-3333-3333-333333333333',2,'Which movie features Jack and Rose?','Titanic','Avatar','Notebook','Casablanca','A'),
 ('44444444-4444-4444-4444-444444444444',1,'What does HTML stand for?','Hyper Trainer Marking Language','HyperText Markup Language','High Text Machine Language','Hyperlink Text Mark Language','B'),
 ('44444444-4444-4444-4444-444444444444',2,'Which company created React?','Google','Microsoft','Meta','Twitter','C');
