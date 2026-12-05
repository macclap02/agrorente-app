-- Create Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info', -- 'info', 'success', 'warning', 'error'
    is_read BOOLEAN DEFAULT false,
    link TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own notifications"
    ON public.notifications FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
    ON public.notifications FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id);

-- Function to notify user on verification status change
CREATE OR REPLACE FUNCTION notify_verification_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF (OLD.status IS DISTINCT FROM NEW.status) THEN
        INSERT INTO public.notifications (user_id, title, message, type, link)
        VALUES (
            NEW.user_id,
            CASE 
                WHEN NEW.status = 'verified' THEN 'Compte Vérifié !'
                WHEN NEW.status = 'rejected' THEN 'Vérification Refusée'
                ELSE 'Mise à jour de vérification'
            END,
            CASE 
                WHEN NEW.status = 'verified' THEN 'Félicitations ! Votre compte a été vérifié avec succès.'
                WHEN NEW.status = 'rejected' THEN 'Votre demande de vérification a été refusée: ' || COALESCE(NEW.rejection_reason, 'Consultez votre profil pour plus d''info.')
                ELSE 'Le statut de votre vérification a changé.'
            END,
            CASE 
                WHEN NEW.status = 'verified' THEN 'success'
                WHEN NEW.status = 'rejected' THEN 'error'
                ELSE 'info'
            END,
            '/profile'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger
CREATE OR REPLACE TRIGGER on_verification_status_change
    AFTER UPDATE ON public.user_verifications
    FOR EACH ROW
    EXECUTE FUNCTION notify_verification_status_change();
