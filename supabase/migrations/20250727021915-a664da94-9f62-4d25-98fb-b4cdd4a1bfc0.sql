-- Criar tabela de usuários
CREATE TABLE public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    birthdate DATE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Criar tabela de administradores
CREATE TABLE public.admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Criar tabela de rifas
CREATE TABLE public.raffles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    ticket_price NUMERIC(10,2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    admin_id UUID NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Criar tabela de prêmios
CREATE TABLE public.prizes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    raffle_id UUID NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Criar tabela de promoções
CREATE TABLE public.promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    raffle_id UUID NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
    min_quantity INTEGER NOT NULL,
    discount_percentage NUMERIC(5,2) NOT NULL CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Criar enum para status de pagamento
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed');

-- Criar tabela de tickets
CREATE TABLE public.tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    raffle_id UUID NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_paid NUMERIC(10,2) NOT NULL,
    payment_status payment_status DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Criar tabela de ranking
CREATE TABLE public.ranking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    raffle_id UUID NOT NULL REFERENCES public.raffles(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    total_spent NUMERIC(10,2) DEFAULT 0,
    UNIQUE(raffle_id, user_id)
);

-- Criar tabela de log de emails
CREATE TABLE public.emails_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raffles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ranking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emails_log ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para users
CREATE POLICY "Users can view their own data" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own data" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- Políticas RLS para admins
CREATE POLICY "Admins can view their own data" ON public.admins
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can update their own data" ON public.admins
    FOR UPDATE USING (auth.uid() = id);

-- Políticas RLS para raffles
CREATE POLICY "Anyone can view active raffles" ON public.raffles
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can view their own raffles" ON public.raffles
    FOR SELECT USING (auth.uid() = admin_id);

CREATE POLICY "Admins can create raffles" ON public.raffles
    FOR INSERT WITH CHECK (auth.uid() = admin_id);

CREATE POLICY "Admins can update their own raffles" ON public.raffles
    FOR UPDATE USING (auth.uid() = admin_id);

CREATE POLICY "Admins can delete their own raffles" ON public.raffles
    FOR DELETE USING (auth.uid() = admin_id);

-- Políticas RLS para prizes
CREATE POLICY "Anyone can view prizes for active raffles" ON public.prizes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.raffles 
            WHERE raffles.id = prizes.raffle_id 
            AND raffles.is_active = true
        )
    );

CREATE POLICY "Admins can manage prizes for their raffles" ON public.prizes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.raffles 
            WHERE raffles.id = prizes.raffle_id 
            AND raffles.admin_id = auth.uid()
        )
    );

-- Políticas RLS para promotions
CREATE POLICY "Anyone can view promotions for active raffles" ON public.promotions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.raffles 
            WHERE raffles.id = promotions.raffle_id 
            AND raffles.is_active = true
        )
    );

CREATE POLICY "Admins can manage promotions for their raffles" ON public.promotions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.raffles 
            WHERE raffles.id = promotions.raffle_id 
            AND raffles.admin_id = auth.uid()
        )
    );

-- Políticas RLS para tickets
CREATE POLICY "Users can view their own tickets" ON public.tickets
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own tickets" ON public.tickets
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view tickets for their raffles" ON public.tickets
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.raffles 
            WHERE raffles.id = tickets.raffle_id 
            AND raffles.admin_id = auth.uid()
        )
    );

-- Políticas RLS para ranking
CREATE POLICY "Anyone can view ranking for active raffles" ON public.ranking
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.raffles 
            WHERE raffles.id = ranking.raffle_id 
            AND raffles.is_active = true
        )
    );

CREATE POLICY "System can manage ranking" ON public.ranking
    FOR ALL USING (true);

-- Políticas RLS para emails_log
CREATE POLICY "Only system can manage email logs" ON public.emails_log
    FOR ALL USING (true);

-- Função para atualizar timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_admins_updated_at
    BEFORE UPDATE ON public.admins
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_raffles_updated_at
    BEFORE UPDATE ON public.raffles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Função para atualizar ranking automaticamente
CREATE OR REPLACE FUNCTION public.update_ranking()
RETURNS TRIGGER AS $$
BEGIN
    -- Inserir ou atualizar ranking quando ticket é pago
    IF NEW.payment_status = 'paid' THEN
        INSERT INTO public.ranking (raffle_id, user_id, total_spent)
        VALUES (NEW.raffle_id, NEW.user_id, NEW.total_paid)
        ON CONFLICT (raffle_id, user_id)
        DO UPDATE SET total_spent = ranking.total_spent + NEW.total_paid;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para atualizar ranking
CREATE TRIGGER update_ranking_on_ticket_payment
    AFTER INSERT OR UPDATE ON public.tickets
    FOR EACH ROW EXECUTE FUNCTION public.update_ranking();