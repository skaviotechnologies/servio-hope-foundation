ALTER TABLE public.events ADD CONSTRAINT event_input_lengths CHECK (length(trim(title)) BETWEEN 1 AND 200 AND length(description) <= 20000 AND length(venue) <= 300 AND length(district) <= 120 AND length(country) BETWEEN 1 AND 120 AND length(organizer_name) <= 160 AND length(organizer_phone) <= 40 AND (organizer_email = '' OR organizer_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'));
CREATE OR REPLACE FUNCTION public.validate_event_dates() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
IF NEW.registration_deadline IS NOT NULL AND NEW.registration_deadline > ((NEW.event_date + NEW.end_time) AT TIME ZONE 'Africa/Kampala') THEN RAISE EXCEPTION 'Registration deadline must be before the event ends'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER events_validate_dates BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.validate_event_dates();
ALTER TABLE public.event_registrations ADD CONSTRAINT registration_input_valid CHECK (length(trim(full_name)) BETWEEN 1 AND 120 AND length(email) <= 255 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' AND length(phone) <= 40 AND length(organisation) <= 160 AND length(notes) <= 1000 AND consent);
CREATE OR REPLACE FUNCTION public.validate_event_registration() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ev public.events%ROWTYPE; taken integer;
BEGIN
 SELECT * INTO ev FROM public.events WHERE id = NEW.event_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Event not found'; END IF;
 NEW.email := lower(trim(NEW.email));
 IF public.is_staff(auth.uid()) THEN RETURN NEW; END IF;
 IF NOT ev.published OR ev.archived OR NOT ev.registration_enabled OR ev.status <> 'scheduled' THEN RAISE EXCEPTION 'Registration is closed for this event'; END IF;
 IF now() >= ((ev.event_date + ev.start_time) AT TIME ZONE 'Africa/Kampala') THEN RAISE EXCEPTION 'This event has already started'; END IF;
 IF ev.registration_deadline IS NOT NULL AND now() > ev.registration_deadline THEN RAISE EXCEPTION 'The registration deadline has passed'; END IF;
 IF ev.capacity IS NOT NULL THEN
 SELECT count(*) INTO taken FROM public.event_registrations WHERE event_id = NEW.event_id;
 IF taken >= ev.capacity THEN RAISE EXCEPTION 'This event is fully booked'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_event_registration() FROM public, anon, authenticated;
ALTER TABLE public.partnership_inquiries ADD CONSTRAINT inquiry_input_valid CHECK (length(trim(organisation)) BETWEEN 1 AND 160 AND length(trim(contact_name)) BETWEEN 1 AND 120 AND length(email) <= 255 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' AND length(phone) <= 40 AND length(website) <= 255 AND (website = '' OR website ~* '^https?://[^[:space:]]+$') AND length(trim(message)) BETWEEN 10 AND 3000 AND consent AND length(internal_notes) <= 5000);
ALTER TABLE public.partners ADD CONSTRAINT partner_input_lengths CHECK (length(trim(title)) BETWEEN 1 AND 200 AND length(body) <= 20000 AND length(website) <= 255);
