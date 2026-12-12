CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  venue text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Uganda',
  image_url text,
  registration_enabled boolean NOT NULL DEFAULT true,
  registration_deadline timestamptz,
  capacity integer CHECK (capacity IS NULL OR capacity > 0),
  organizer_name text NOT NULL DEFAULT '',
  organizer_email text NOT NULL DEFAULT '',
  organizer_phone text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','postponed','cancelled','completed')),
  published boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);
GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read published events" ON public.events FOR SELECT TO anon USING (published AND NOT archived);
CREATE POLICY "read events" ON public.events FOR SELECT TO authenticated USING ((published AND NOT archived) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "staff insert events" ON public.events FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff update events" ON public.events FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff delete events" ON public.events FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE INDEX events_date_idx ON public.events (event_date);
CREATE TRIGGER events_touch BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  organisation text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  consent boolean NOT NULL DEFAULT false,
  attended boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.event_registrations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public register" ON public.event_registrations FOR INSERT TO anon WITH CHECK (consent AND NOT attended);
CREATE POLICY "register or staff insert" ON public.event_registrations FOR INSERT TO authenticated WITH CHECK ((consent AND NOT attended) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "staff read registrations" ON public.event_registrations FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff update registrations" ON public.event_registrations FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff delete registrations" ON public.event_registrations FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE INDEX event_registrations_event_idx ON public.event_registrations (event_id, created_at);
CREATE UNIQUE INDEX event_registrations_unique_email ON public.event_registrations (event_id, lower(email));

CREATE OR REPLACE FUNCTION public.validate_event_registration() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ev public.events%ROWTYPE; taken integer;
BEGIN
  SELECT * INTO ev FROM public.events WHERE id = NEW.event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found'; END IF;
  IF public.is_staff(auth.uid()) THEN RETURN NEW; END IF;
  IF NOT ev.published OR ev.archived OR NOT ev.registration_enabled OR ev.status <> 'scheduled' THEN
    RAISE EXCEPTION 'Registration is closed for this event';
  END IF;
  IF ev.registration_deadline IS NOT NULL AND now() > ev.registration_deadline THEN
    RAISE EXCEPTION 'The registration deadline has passed';
  END IF;
  IF ev.capacity IS NOT NULL THEN
    SELECT count(*) INTO taken FROM public.event_registrations WHERE event_id = NEW.event_id;
    IF taken >= ev.capacity THEN RAISE EXCEPTION 'This event is fully booked'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER event_registrations_validate BEFORE INSERT ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.validate_event_registration();

CREATE OR REPLACE FUNCTION public.event_registration_count(_event_id uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM public.event_registrations r JOIN public.events e ON e.id = r.event_id
  WHERE r.event_id = _event_id AND e.published AND NOT e.archived
$$;
REVOKE EXECUTE ON FUNCTION public.event_registration_count(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.event_registration_count(uuid) TO anon, authenticated, service_role;

CREATE TABLE public.partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  image_url text,
  body text NOT NULL DEFAULT '',
  website text CHECK (website IS NULL OR website = '' OR website ~* '^https?://'),
  category text NOT NULL DEFAULT 'institutional' CHECK (category IN ('corporate','institutional','sponsor','community','government','ngo')),
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.partners TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partners TO authenticated;
GRANT ALL ON public.partners TO service_role;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read partners" ON public.partners FOR SELECT TO anon USING (published);
CREATE POLICY "read partners" ON public.partners FOR SELECT TO authenticated USING (published OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "admin insert partners" ON public.partners FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin update partners" ON public.partners FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin delete partners" ON public.partners FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE TRIGGER partners_touch BEFORE UPDATE ON public.partners FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.partnership_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.partnership_sections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partnership_sections TO authenticated;
GRANT ALL ON public.partnership_sections TO service_role;
ALTER TABLE public.partnership_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read sections" ON public.partnership_sections FOR SELECT TO anon USING (published);
CREATE POLICY "read sections" ON public.partnership_sections FOR SELECT TO authenticated USING (published OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "staff insert sections" ON public.partnership_sections FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff update sections" ON public.partnership_sections FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff delete sections" ON public.partnership_sections FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE TRIGGER partnership_sections_touch BEFORE UPDATE ON public.partnership_sections FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
INSERT INTO public.partnership_sections (slug, title, body, sort_order, published) VALUES
('why-partner','Why partner with us','Partnering with Servio Hope Foundation connects your organisation with community-led work in education, healthcare, youth empowerment and community development across Uganda. We work transparently and report on how support is used.',1,true),
('opportunities','Partnership opportunities','We welcome partners who can contribute funding, expertise, equipment, volunteers or networks to our programmes and projects.',2,true),
('csr','Corporate social responsibility','Companies can support specific programmes, sponsor projects or engage their staff in volunteering as part of their social responsibility commitments.',3,true),
('institutional','Institutional partnerships','We seek collaboration with schools, health facilities, universities, government agencies and other non-profit organisations to deliver and strengthen services.',4,true),
('sponsorships','Sponsorships','Sponsor an event, a campaign, a learner or a community initiative. Sponsorship terms are agreed individually with each partner.',5,true),
('collaboration','Collaboration requests','Have an idea for working together? Send us an inquiry using the form below and our team will get back to you.',6,true);

CREATE TABLE public.partnership_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation text NOT NULL,
  contact_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  partnership_type text NOT NULL CHECK (partnership_type IN ('corporate','institutional','sponsorship','collaboration','other')),
  message text NOT NULL,
  consent boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_discussion','approved','declined','closed')),
  internal_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.partnership_inquiries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.partnership_inquiries TO authenticated;
GRANT ALL ON public.partnership_inquiries TO service_role;
ALTER TABLE public.partnership_inquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public submit inquiry" ON public.partnership_inquiries FOR INSERT TO anon WITH CHECK (consent AND status = 'new' AND internal_notes = '');
CREATE POLICY "submit inquiry" ON public.partnership_inquiries FOR INSERT TO authenticated WITH CHECK (consent AND status = 'new' AND internal_notes = '');
CREATE POLICY "staff read inquiries" ON public.partnership_inquiries FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "staff update inquiries" ON public.partnership_inquiries FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid())))) WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "admin delete inquiries" ON public.partnership_inquiries FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX partnership_inquiries_created_idx ON public.partnership_inquiries (created_at desc);
CREATE TRIGGER partnership_inquiries_touch BEFORE UPDATE ON public.partnership_inquiries FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();